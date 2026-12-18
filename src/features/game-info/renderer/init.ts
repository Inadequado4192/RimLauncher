import { GameInfoError, gameInfoErrorMessages, GameInfoIpc, LocalModType, OfficialModType } from "../shared";
import { registerModType } from "#features/mod-type/renderer";
import StarRoundedIcon from "@mui/icons-material/StarRounded";
import FolderIcon from "@mui/icons-material/Folder";
import { ipc } from "#features/base/renderer";
import { useGameInfo } from "./store";
import { createBackgroundTask } from "#features/overlays/renderer";
import { localize } from "#features/localization/renderer";




export async function initGameInfo() {
    try {
        const info = await ipc.invoke(GameInfoIpc.Read);
        useGameInfo.setState({ info });
    } catch (e) {
        if (e === GameInfoError.NoGamePath) {
            setTimeout(() => createBackgroundTask.error(
                localize("common.status.error"),
                localize(gameInfoErrorMessages[e])),
                1000
            );
        } else throw e;
    }

    registerModType({
        id: OfficialModType.id,
        icon: StarRoundedIcon
    });

    registerModType({
        id: LocalModType.id,
        icon: FolderIcon
    });
}
