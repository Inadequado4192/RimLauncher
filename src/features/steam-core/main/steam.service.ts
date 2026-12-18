import path from "path";
import fs from "fs/promises";
import { injectable } from "tsyringe";
import { SteamIpc, SteamModType, SteamPathField } from "../shared";
import { handle, Initializable } from "#features/base/main";
import { ModTypeRegistry } from "#features/mod-type/main";
import { SteamGameId } from "#features/app/shared";
import { UserConfigService } from "#features/user-config/main";
import { findSteamPath, validateSteamDir } from "./path";

@injectable()
export class SteamService implements Initializable {
    public constructor(
        private _modTypeRegistry: ModTypeRegistry,
        private _userConfigService: UserConfigService,
    ) { }

    public async initialize() {
        await this._userConfigService.registerField(SteamPathField, () => findSteamPath());

        this._modTypeRegistry.register(SteamModType, {
            priority: 50,
            async detect({ dirPath, aboutDirPath, parentDir: parentDir }) {
                if (parentDir !== SteamGameId) return null;
                const file = path.join(aboutDirPath, "PublishedFileId.txt");
                let steamId: string | null;
                try {
                    steamId = (await fs.readFile(file, "utf8")).trim();
                } catch {
                    steamId = path.basename(dirPath).match(/^(\d+)$/)?.[0] ?? null;
                }
                return {
                    steamId,
                    // warnings: steamId ? [] : ["mods.errors.missingSteamId"]
                };
            },
        });

        handle(SteamIpc.ValidateSteamPath, async (_) => {
            const steamPath = await this._userConfigService.getField(SteamPathField);
            return (steamPath && validateSteamDir(steamPath)) || undefined;
        });
    }


}