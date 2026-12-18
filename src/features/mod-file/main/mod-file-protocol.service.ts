import path from "path";
import { pathToFileURL } from "url";
import { app, net, protocol } from "electron";
import { injectable } from "tsyringe";
import { Initializable } from "#features/base/main";
import { MOD_FILE_SCHEME } from "../shared";

protocol.registerSchemesAsPrivileged([
    { scheme: MOD_FILE_SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);

const IMAGE_EXT = new Set([".png", ".jpg", ".jpeg", ".gif", ".webp"]);

@injectable()
export class ModFileProtocolService implements Initializable {
    private allowed = new Set<string>();

    public async initialize() {
        await app.whenReady();

        protocol.handle(MOD_FILE_SCHEME, async (req) => {
            const filePath = path.resolve(decodeURIComponent(new URL(req.url).pathname.slice(1)));

            if (!IMAGE_EXT.has(path.extname(filePath).toLowerCase()) || !this.isAllowed(filePath)) {
                return new Response("Forbidden", { status: 403 });
            }
            return net.fetch(pathToFileURL(filePath).toString());
        });
    }

    public addAllowedPath(allowedPath: string) {
        this.allowed.add(path.resolve(allowedPath));
    }

    public setAllowedPaths(allowedPaths: readonly string[]) {
        this.allowed.clear();
        for (const allowedPath of allowedPaths) {
            this.addAllowedPath(allowedPath);
        }
    }

    private isAllowed(filePath: string) {
        const resolvedFilePath = path.resolve(filePath);
        return [...this.allowed].some((root) => {
            const relativePath = path.relative(root, resolvedFilePath);
            return relativePath !== "" &&
                relativePath !== ".." &&
                !relativePath.startsWith(`..${path.sep}`) &&
                !path.isAbsolute(relativePath);
        });
    }
}