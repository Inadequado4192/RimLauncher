import path from "path";
import fs from "fs/promises";
import { existsSync } from "fs";
import { handle, Initializable } from "#features/base/main";
import { injectable } from "tsyringe";
import { GameFileStructure, GameInfo, GameInfoError, GameInfoIpc, GamePathField, LocalModType, OfficialModType } from "../shared";
import { UserConfigService } from "#features/user-config/main";
import { Result, fail } from "#features/base/shared";
import { fullVersionSchema, shortVersionFromFullSchema, SteamGameId } from "#features/app/shared";
import { PublicPathsRegistry } from "#features/public-paths/main";
import { findGamePath, validateRimWorldDir } from "./path";
import { SteamPathField } from "#features/steam-core/shared";
import { ModFileProtocolService } from "#features/mod-file/main";
import { ModLoaderService } from "#features/mod-loader/main";
import { ModTypeRegistry } from "#features/mod-type/main";
import { ok } from "#features/base/shared";

@injectable()
export class GameInfoService implements Initializable {
    public constructor(
        private _userConfigService: UserConfigService,
        private _publicPathsRegistry: PublicPathsRegistry,
        private _modFileProtocolService: ModFileProtocolService,
        private _modManagerService: ModLoaderService,
        private _modTypeRegistry: ModTypeRegistry,
    ) { }
    public async initialize() {
        await this._userConfigService.registerField(GamePathField, async () => {
            const steamPath = await this._userConfigService.getField(SteamPathField);
            return await findGamePath(steamPath ?? undefined);
        });


        this._modTypeRegistry.register(OfficialModType, {
            priority: 0,
            detect: ({ parentDir }) => parentDir === GameFileStructure.Data ? {} : null,
        });


        this._modTypeRegistry.register(LocalModType, {
            priority: 100,
            detect: ({ parentDir }) => parentDir === GameFileStructure.Mods ? {} : null,
        });


        handle(GameInfoIpc.Read, () => this.get());

        handle(GameInfoIpc.ValidateSteamPath, async (_) => {
            const gamePath = await this._userConfigService.getField(GamePathField);
            return (gamePath && validateRimWorldDir(gamePath)) || undefined;
        });


        const paths = await this.getModsPaths();

        const roots = Object.values(paths).filter(s => s != null);

        this._modFileProtocolService.setAllowedPaths(roots);
        this._modManagerService.setSource(roots);

        if (paths.local) this._publicPathsRegistry.registry({ path: paths.local, label: "user-config.paths.local-mods" });
        if (paths.official) this._publicPathsRegistry.registry({ path: paths.official, label: "user-config.paths.official-mods" });
        if (paths.workshop) this._publicPathsRegistry.registry({ path: paths.workshop, label: "user-config.paths.workshop-mods" });
    }

    public async getModsPaths() {
        const steamPath = await this._userConfigService.getField(SteamPathField);
        const gamePath = await this._userConfigService.getField(GamePathField);
        return {
            workshop: this.getWorkshopPath(steamPath, gamePath),
            local: gamePath ? path.join(gamePath, "Mods") : null,
            official: gamePath ? path.join(gamePath, "Data") : null,
        };
    }

    public async get(): Promise<Result<GameInfo, GameInfoError>> {

        const gamePath = (await this._userConfigService.getField(GamePathField));


        if (!gamePath) {
            return fail(GameInfoError.NoGamePath);
        }

        try {
            const vText = (await fs.readFile(path.join(gamePath, "Version.txt"))).toString();
            const gameVersionFull = fullVersionSchema.parse(vText);
            const gameVersionShort = shortVersionFromFullSchema.parse(gameVersionFull);

            return ok({
                gamePath,
                gameVersionFull,
                gameVersionShort,
            });
        } catch (error) {
            // if ((error as NodeJS.ErrnoException).code === "ENOENT") {
            //     return { success: false, }
            // }
            throw error;
        }
    }


    private getWorkshopPath(steamPath: string | null, gamePath: string | null): string | null {
        const candidates = [
            gamePath && path.resolve(gamePath, "..", "..", "workshop", "content", SteamGameId),
            steamPath && path.join(steamPath, "steamapps", "workshop", "content", SteamGameId),
        ];
        return candidates.find((p): p is string => !!p && existsSync(p)) ?? null;
    }
}

