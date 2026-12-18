import { Result } from "#features/base/shared";
import { FullVersion, ShortVersion } from "#features/app/shared";
import { LocalKey } from "#features/localization/shared";
import { GameInfoError } from "./errors";

export enum GameInfoIpc {
    Read = "game-info:read",
    ValidateSteamPath = "game-info:validate-game-path",
}

declare module "#features/base/shared" {
    interface IpcInvokeMap {
        [GameInfoIpc.Read]: () => Result<GameInfo, GameInfoError>,
        [GameInfoIpc.ValidateSteamPath]: () => LocalKey | undefined,
    }
}

export interface GameInfo {
    gameVersionShort: ShortVersion,
    gameVersionFull: FullVersion,
    gamePath: string,
}