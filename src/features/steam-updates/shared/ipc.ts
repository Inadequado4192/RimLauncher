import { Result } from "#features/base/shared";
import { LocalizedString } from "#features/localization/shared";
import { PublishedFileOk } from "./api-example";

export interface SteamChangelogNote {
    time: string;
    text: string;
}

export enum SteamIpc {
    GetDitails = "steam:get-details",
    GetChangeLog = "steam:change-log",
}

declare module "#features/base/shared" {
    interface IpcInvokeMap {
        [SteamIpc.GetDitails]: (steamIds: string[]) => PublishedFileOk[],
        [SteamIpc.GetChangeLog]: (workshopId: string) => Promise<Result<SteamChangelogNote[], LocalizedString>>,
    }
}