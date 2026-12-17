import { isLocalKey, LocalizedString, LocalKey } from "#features/localization/shared";

export interface ErrorView {
    text: LocalizedString;
    details?: string;
    unexpected?: boolean
}

const IPC_PREFIX = /^Error invoking remote method '[^']+':\s*(?:\w*Error:\s*)?/;

export function describeError(e: unknown): ErrorView {
    if (typeof e === "string") return { text: e as LocalizedString };

    if (e && typeof e === "object") {
        if ("key" in e) return { text: e as LocalizedString };

        if ("message" in e && typeof e.message !== "string") {
            const path = "path" in e ? String(e.path) : undefined;
            return { text: e.message as LocalizedString, details: path };
        }
    }

    const raw = e instanceof Error ? e.message : String(e);
    const message = raw.replace(IPC_PREFIX, "").trim();

    if (/^[a-zA-Z][\w]*(\.[\w]+)+$/.test(message) && isLocalKey(message)) {
        return { text: message as LocalKey, details: raw };
    }
    return { text: "common.errors.unexpected", details: message || raw, unexpected: true };
}