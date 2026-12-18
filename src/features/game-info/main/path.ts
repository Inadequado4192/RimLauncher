import path from "path";
import { existsSync } from "fs";
import fs from "fs/promises";
import { LocalKey } from "#features/localization/shared";
import { findSteamPath } from "#features/steam-core/main";


async function getLibraries(steamPath: string): Promise<string[]> {
    const libs = [steamPath];
    try {
        const vdf = await fs.readFile(path.join(steamPath, "steamapps", "libraryfolders.vdf"), "utf8");
        for (const m of vdf.matchAll(/"path"\s+"([^"]+)"/g)) {
            // у VDF зворотні слеші подвоєні: "D:\\SteamLibrary"
            libs.push(path.normalize(m[1]!.replace(/\\\\/g, "\\")));
        }
    } catch { }
    return [...new Set(libs)];
}

async function isRimWorldDir(dir: string) {
    const checks = await Promise.all(
        ["Mods", "Data"].map((n) => fs.access(path.join(dir, n)).then(() => true, () => false))
    );
    return checks.every(Boolean);
}

export function validateRimWorldDir(p: string): LocalKey | null {
    p = p.trim();
    if (!p) return "common.errors.pathEmpty";
    if (!existsSync(p)) return "common.errors.pathNotFound";
    if (
        !existsSync(path.join(p, "RimWorld.exe")) &&
        !existsSync(path.join(p, "RimWorldWin64.exe"))
    ) return "mainWindow.settings.errors.notGameDir";
    return null;
}

export async function findGamePath(steamPath?: string): Promise<string | null> {
    const steam = steamPath ?? await findSteamPath();
    if (!steam) return null;

    for (const lib of await getLibraries(steam)) {
        const target = path.join(lib, "steamapps", "common", "RimWorld");
        if (await isRimWorldDir(target)) return target;
    }

    return null;
}
