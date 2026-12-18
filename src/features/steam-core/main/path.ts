import path from "path";
import { promisify } from "util";
import { execFile } from "child_process";
import { byPlatform } from "#features/base/main";
import { app } from "electron";
import { existsSync } from "fs";
import { LocalKey } from "#features/localization/shared";


const run = promisify(execFile);


export const isSteamDir = (p: string) => existsSync(path.join(p, "steamapps"));

export async function findSteamPath() {
    const home = app.getPath("home");
    const candidates = await byPlatform({
        async win32() {
            const out: string[] = [];
            for (const [key, value] of [
                ["HKCU\\Software\\Valve\\Steam", "SteamPath"],
                ["HKLM\\SOFTWARE\\WOW6432Node\\Valve\\Steam", "InstallPath"],
            ] satisfies [string, string][]) {
                try {
                    const { stdout } = await run("reg", ["query", key, "/v", value]);
                    const m = stdout.match(/REG_SZ\s+(.+)/);
                    if (m) out.push(path.normalize(m[1]!.trim()));
                } catch { /* ключа немає */ }
            }
            out.push("C:\\Program Files (x86)\\Steam");
            return out;
        },
        linux: async () => [
            path.join(home, ".steam", "steam"),
            path.join(home, ".local", "share", "Steam"),
            path.join(home, ".var", "app", "com.valvesoftware.Steam", ".steam", "steam"),
        ],
        darwin: async () => [path.join(home, "Library", "Application Support", "Steam")],
    })


    for await (const candidate of candidates) {
        if (await isSteamDir(candidate)) return candidate;
    }

    return null;
}
export function validateSteamDir(p: string): LocalKey | null {
    p = p.trim();
    if (!p) return "common.errors.pathEmpty";
    if (!existsSync(p)) return "common.errors.pathNotFound";
    if (!existsSync(path.join(p, "steamapps"))) return "mainWindow.settings.errors.notSteamDir";
    return null;
}
