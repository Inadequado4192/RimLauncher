import { RawConfig } from "./defineConfigField";

export enum UserConfigIpc {
    Read = "user-config:read",
    SetField = "user-config:set-field",
    Changed = "user-config:changed",
};

declare module "#features/base/shared" {
    interface IpcInvokeMap {
        [UserConfigIpc.Read]: () => RawConfig,
        [UserConfigIpc.SetField]: (key: string, value: unknown) => void,
    }
    interface IpcEventMap {
        [UserConfigIpc.Changed]: (raw: RawConfig) => void,
    }
}