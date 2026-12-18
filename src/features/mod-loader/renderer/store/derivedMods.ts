import { create } from "zustand";
import { useModsConfig } from "#features/mods-config/renderer";
import { ModEntry } from "#features/mod-type/shared";
import { useModList } from "./modListStore";
import { PackageIdLower } from "#features/app/shared";

interface DerivedModsState {
    enabledMods: ModEntry[];
    disabledMods: ModEntry[];
}

export const useDerivedMods = create<DerivedModsState>()(() => ({
    enabledMods: [],
    disabledMods: [],
}));

const key = (id: string) => id.toLowerCase() as PackageIdLower;
const sameArray = <T>(a: readonly T[], b: readonly T[]) => a.length === b.length && a.every((v, i) => v === b[i]);

function deriveModLists(mods: ModEntry[], activeMods: readonly PackageIdLower[]) {
    const byId = new Map<PackageIdLower, ModEntry>();
    for (const mod of mods) {
        const id = key(mod.about.packageId);
        if (!byId.has(id)) byId.set(id, mod);
    }

    const activeSet = new Set(activeMods.map(key));
    const enabled = [...activeSet].flatMap((id) => {
        const mod = byId.get(id);
        return mod ? [mod] : [];
    });
    const disabled = [...byId.values()].filter((mod) => !activeSet.has(key(mod.about.packageId)));

    return { enabled, disabled };
}

function recomputeLists() {
    const mods = useModList.getState().mods;
    if (!mods) return;

    const activeMods = useModsConfig.getState().config?.activeMods ?? [];
    const { enabled, disabled } = deriveModLists(mods, activeMods);
    const previous = useDerivedMods.getState();
    const patch: Partial<DerivedModsState> = {};

    if (!sameArray(previous.enabledMods, enabled)) patch.enabledMods = enabled;
    if (!sameArray(previous.disabledMods, disabled)) patch.disabledMods = disabled;
    if (Object.keys(patch).length) useDerivedMods.setState(patch);
}

export function initDerivedMods() {
    recomputeLists();
    const unsubscribers = [
        useModList.subscribe((state) => state.mods, recomputeLists),
        useModsConfig.subscribe((state) => state.config?.activeMods, recomputeLists),
    ];

    return () => unsubscribers.forEach((unsubscribe) => unsubscribe());
}
