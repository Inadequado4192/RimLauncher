import "./index.css";
import { Stack } from "@mui/joy";
import { MiddleBlock, ModLists, ModInfo } from "./components";
import { useEffect } from "react";
import { useModList, useModLoader } from "#features/mod-loader/renderer";
import { GamePathField } from "#features/game-info/shared";
import { SteamPathField } from "#features/steam-core/shared";
import { useConfigField } from "#features/user-config/renderer";
import { ipc } from "#features/base/renderer";
import { ModCoreIpc } from "#features/mod-loader/shared";

export function ModManager() {
    const steamPath = useConfigField(SteamPathField);
    const gamePath = useConfigField(GamePathField);

    useEffect(() => {
        let cancelled = false;
        useModList.setState({ mods: undefined });

        ipc.invoke(ModCoreIpc.LoadAll)
            .then((res) => {
                if (!cancelled) useModList.setState({ mods: res.list });
            })
            .catch(() => {
                if (!cancelled) useModList.setState({ mods: [] });
            });

        return () => { cancelled = true; };
    }, [steamPath, gamePath]);

    useModLoader();
    return (
        <Stack
            direction="row"
            gap={2}
            height="100%"
            sx={{
                "& > :nth-of-type(1)": { flex: 2 },
                "& > :nth-of-type(2)": { flex: 1 },
                "& > :nth-of-type(3)": { flex: 2 }
            }}
        >
            <ModLists />
            <MiddleBlock />
            <ModInfo />
        </Stack>
    )
}
