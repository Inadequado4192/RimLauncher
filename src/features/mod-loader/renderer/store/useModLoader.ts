import { useEffect } from "react";
import { ipc } from "#features/base/renderer";
import { ModCoreIpc } from "../../shared";
import { useModList } from "./modListStore";
import { initDerivedMods } from "./derivedMods";

export function useModLoader() {
    useEffect(() => initDerivedMods(), []);

    useEffect(() => {
        const unsubs = [
            ipc.on(ModCoreIpc.OnModAdded, (data) => {
                useModList.setState((s) => {
                    if (!s.mods || s.mods.some((m) => m.dirPath === data.dirPath)) return {};

                    return { mods: [...s.mods, data] }
                });
            }),

            ipc.on(ModCoreIpc.OnModRemoved, (dirPath) => {
                useModList.setState((s) => {
                    if (!s.mods) return {};
                    const mods = s.mods.filter((m) => m.dirPath !== dirPath);
                    return mods.length === s.mods.length ? {} : { mods };
                });
            }),
        ];
        return () => {
            unsubs.forEach((u) => u());
            ipc.invoke(ModCoreIpc.StopWatching);
        }
    }, []);
}