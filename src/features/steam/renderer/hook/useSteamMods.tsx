import { useModList } from "#features/mod-loader/renderer";
import { SteamMod, SteamModType } from "#features/steam-core/shared";
import { useShallow } from "zustand/shallow";

export function useSteamMods(): SteamMod[] {
    return useModList(useShallow((s) => (s.mods ?? []).filter(SteamModType.is)));
}