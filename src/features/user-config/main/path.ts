import path from "path";
import { app } from "electron";

export function getUserConfigPath() {
    return path.join(app.getPath("userData"), "config.json")
}
