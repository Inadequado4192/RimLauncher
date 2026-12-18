import { disableMod, enableMod, openModDir, openMudSource, registerModAction, simpleAction } from "#features/mod-type/renderer";
import FolderIcon from "@mui/icons-material/Folder";
import PowerSettingsNewIcon from "@mui/icons-material/PowerSettingsNew";
import LinkIcon from "@mui/icons-material/Link";
import { useCallback } from "react";
import { IconButton } from "@mui/joy";
import { useDerivedMods } from "./store";


export function initModLoader() {
    registerModAction({
        id: "toggle",
        order: 0,
        when: () => true,
        Component: ({ mod }) => {
            const isActive = useDerivedMods((s) => s.enabledMods.includes(mod));
            const handleToggle = useCallback(() => {
                if (isActive) disableMod(mod);
                else enableMod(mod);
            }, [isActive, mod])

            return (
                <IconButton color={isActive ? "success" : "neutral"} onClick={handleToggle}>
                    <PowerSettingsNewIcon />
                </IconButton>
            );
        }
    });


    registerModAction(simpleAction({
        id: "open-dir",
        order: 25,
        when: () => true,
        icon: FolderIcon,
        label: "mods.actions.openDirectory",
        run: (m) => openModDir(m),
    }));

    registerModAction(simpleAction({
        id: "open-source",
        order: 50,
        when: () => true,
        icon: LinkIcon,
        label: "mods.actions.openSource",
        run: (m) => openMudSource(m),
    }));

}