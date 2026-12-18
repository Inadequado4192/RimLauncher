import { LocalKey } from "#features/localization/shared";

export enum SteamIpc {
    ValidateSteamPath = "steam:validate-steam-path",

}

declare module "#features/base/shared" {
    interface IpcInvokeMap {
        [SteamIpc.ValidateSteamPath]: () => LocalKey | undefined,
    }
}