import { useGameInfo } from "#features/game-info/renderer";
import { useModsConfig } from "#features/mods-config/renderer";
import { PackageIdAny, PackageIdLower } from "#features/app/shared";
import { ModEntry } from "#features/mod-type/shared";
import { samePackageId } from "#features/mod-loader/shared";
import { create } from "zustand";
import { useMemo } from "react";
import { useDerivedMods, useModList } from "#features/mod-loader/renderer";
import { IssueSeverity, ModIssue, ModIssuesMap, ModReference } from "./types";

interface ModIssuesState {
    unknownPackageIds: PackageIdLower[];
    duplicates: Map<PackageIdLower, ModEntry[]>;
    staticIssues: ModIssuesMap;
    activeIssues: ModIssuesMap;
}

export const useModIssues = create<ModIssuesState>()(() => ({
    unknownPackageIds: [],
    duplicates: new Map(),
    staticIssues: {},
    activeIssues: {},
}));

export function useIssuesSeverity(): IssueSeverity | null {
    const staticIssues = useModIssues((s) => s.staticIssues);
    const activeIssues = useModIssues((s) => s.activeIssues);
    const hasUnknown = useModIssues((s) => s.unknownPackageIds.length > 0);

    return useMemo(() => {
        if (hasUnknown) return IssueSeverity.Error;
        let warn = false;
        for (const map of [activeIssues, staticIssues]) {
            for (const issues of Object.values(map)) {
                for (const issue of issues) {
                    if (issue.severity === IssueSeverity.Error) return IssueSeverity.Error;
                    if (issue.severity === IssueSeverity.Warn) warn = true;
                }
            }
        }
        return warn ? IssueSeverity.Warn : null;
    }, [staticIssues, activeIssues, hasUnknown]);
}

const key = (id: PackageIdAny) => id.toLowerCase() as PackageIdLower;
const EMPTY: readonly PackageIdLower[] = [];
const sameArray = <T>(a: readonly T[], b: readonly T[]) => a.length === b.length && a.every((v, i) => v === b[i]);
const sameDuplicates = (a: Map<string, ModEntry[]>, b: Map<string, ModEntry[]>) =>
    a.size === b.size &&
    [...a].every(([k, group]) => {
        const other = b.get(k);
        return !!other && sameArray(group, other);
    });

function addIssue(map: ModIssuesMap, mod: ModEntry, issue: ModIssue) {
    (map[key(mod.about.packageId)] ??= []).push(issue);
}

function findDuplicates(mods: ModEntry[]): Map<PackageIdLower, ModEntry[]> {
    const groups = new Map<PackageIdLower, ModEntry[]>();
    for (const mod of mods) {
        const k = key(mod.about.packageId);
        const group = groups.get(k);
        if (group) group.push(mod);
        else groups.set(k, [mod]);
    }
    for (const [k, group] of groups) if (group.length < 2) groups.delete(k);
    return groups;
}

function computeStaticIssues(
    mods: ModEntry[],
    gameVersion: string | undefined,
    duplicates: Map<PackageIdLower, ModEntry[]>,
): ModIssuesMap {
    const result: ModIssuesMap = {};

    if (gameVersion) {
        for (const mod of mods) {
            const supported = mod.about.supportedVersions;
            if (!supported) {
                if (!samePackageId("ludeon.rimworld" as PackageIdAny, mod))
                    addIssue(result, mod, { severity: IssueSeverity.Warn, message: "mods.issues.missingVersion" });
            } else if (!supported.includes(gameVersion)) {
                addIssue(result, mod, { severity: IssueSeverity.Warn, message: "mods.issues.wrongVersion" });
            }
        }
    }

    for (const group of duplicates.values()) {
        for (const mod of group) {
            addIssue(result, mod, {
                severity: IssueSeverity.Warn,
                message: "mods.issues.duplicate",
                relatedMods: group.filter((other) => other !== mod),
            });
        }
    }

    return result;
}

function computeActiveIssues(enabled: ModEntry[], disabled: ModEntry[]): ModIssuesMap {
    const result: ModIssuesMap = {};
    const position = new Map<PackageIdLower, number>();
    enabled.forEach((mod, index) => position.set(key(mod.about.packageId), index));
    const enabledById = new Map(enabled.map((mod) => [key(mod.about.packageId), mod]));
    const disabledById = new Map(disabled.map((mod) => [key(mod.about.packageId), mod]));

    enabled.forEach((mod, index) => {
        const self = key(mod.about.packageId);
        const about = mod.about;

        if (about.modDependencies?.length) {
            const inDisabled: ModEntry[] = [];
            const notInstalled: ModReference[] = [];
            for (const dep of about.modDependencies) {
                const id = key(dep.packageId);
                if (id === self || position.has(id)) continue;
                const off = disabledById.get(id);
                if (off) inDisabled.push(off);
                else notInstalled.push(dep);
            }
            if (inDisabled.length || notInstalled.length) {
                addIssue(result, mod, {
                    severity: IssueSeverity.Error,
                    message: "mods.issues.missingDependencies",
                    relatedMods: inDisabled,
                    relatedModsRef: notInstalled,
                });
            }
        }

        if (about.incompatibleWith?.length) {
            const conflicts: ModEntry[] = [];
            for (const pid of about.incompatibleWith) {
                const id = key(pid);
                const other = id === self ? undefined : enabledById.get(id);
                if (other && !conflicts.includes(other)) conflicts.push(other);
            }
            if (conflicts.length) {
                addIssue(result, mod, {
                    severity: IssueSeverity.Error,
                    message: "mods.issues.incompatibleWith",
                    relatedMods: conflicts,
                });
            }
        }

        if (about.loadAfter?.length) {
            const wrong: ModEntry[] = [];
            for (const pid of about.loadAfter) {
                const i = position.get(key(pid));
                if (i !== undefined && i > index) wrong.push(enabled[i]!);
            }
            if (wrong.length) {
                addIssue(result, mod, {
                    severity: IssueSeverity.Error,
                    message: "mods.issues.loadAfter",
                    relatedMods: wrong,
                });
            }
        }

        if (about.loadBefore?.length) {
            const wrong: ModEntry[] = [];
            for (const pid of about.loadBefore) {
                const i = position.get(key(pid));
                if (i !== undefined && i < index) wrong.push(enabled[i]!);
            }
            if (wrong.length) {
                addIssue(result, mod, {
                    severity: IssueSeverity.Error,
                    message: "mods.issues.loadBefore",
                    relatedMods: wrong,
                });
            }
        }
    });

    return result;
}

function recomputeUnknownPackageIds() {
    const mods = useModList.getState().mods;
    if (!mods) return;

    const activeMods = useModsConfig.getState().config?.activeMods ?? EMPTY;
    const knownIds = new Set(mods.map((mod) => key(mod.about.packageId)));
    const unknown = [...new Set(activeMods.map(key).filter((id) => !knownIds.has(id)))];
    const previous = useModIssues.getState().unknownPackageIds;
    if (!sameArray(previous, unknown)) useModIssues.setState({ unknownPackageIds: unknown });
}

function recomputeActiveIssues() {
    const { enabledMods, disabledMods } = useDerivedMods.getState();
    useModIssues.setState({
        activeIssues: computeActiveIssues(enabledMods, disabledMods),
    });
}

function recomputeStaticIssues() {
    const mods = useModList.getState().mods;
    if (!mods) return;

    const duplicates = findDuplicates(mods);
    const previous = useModIssues.getState();
    useModIssues.setState({
        duplicates: sameDuplicates(previous.duplicates, duplicates) ? previous.duplicates : duplicates,
        staticIssues: computeStaticIssues(
            mods,
            useGameInfo.getState().info?.gameVersionShort ?? undefined,
            duplicates,
        ),
    });
}

function recomputeVersionIssues() {
    const mods = useModList.getState().mods;
    if (!mods) return;

    const { duplicates } = useModIssues.getState();
    useModIssues.setState({
        staticIssues: computeStaticIssues(
            mods,
            useGameInfo.getState().info?.gameVersionShort ?? undefined,
            duplicates,
        ),
    });
}

export function initModIssues() {
    recomputeUnknownPackageIds();
    recomputeActiveIssues();
    recomputeStaticIssues();

    useModList.subscribe((state, previous) => {
        if (state.mods === previous.mods) return;
        recomputeUnknownPackageIds();
        recomputeStaticIssues();
    });
    useModsConfig.subscribe((state, previous) => {
        if (state.config?.activeMods === previous.config?.activeMods) return;
        recomputeUnknownPackageIds();
    });
    useGameInfo.subscribe((state, previous) => {
        if (state.info?.gameVersionShort === previous.info?.gameVersionShort) return;
        recomputeVersionIssues();
    });
    useDerivedMods.subscribe((state, previous) => {
        if (state.enabledMods === previous.enabledMods && state.disabledMods === previous.disabledMods) return;
        recomputeActiveIssues();
    });
}