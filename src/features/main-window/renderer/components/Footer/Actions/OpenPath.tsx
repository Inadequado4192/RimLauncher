import { useEffect, useState } from "react";
import { Button, ButtonGroup, Tooltip } from "@mui/joy";
import FolderIcon from "@mui/icons-material/Folder";
import { useLocalize } from "#features/localization/renderer";
import { PublicPath, PublicPathsIpc } from "#features/public-paths/shared";
import { ipc } from "#features/base/renderer";
import { SystemIpc } from "#features/system/shared";
import { LocalKey } from "#features/localization/shared";


export function OpenPath() {
    const t = useLocalize();
    const [isOpen, setOpen] = useState(false);

    const [pathes, setPathes] = useState<PublicPath[]>([]);

    useEffect(() => {
        ipc.invoke(PublicPathsIpc.Get).then(setPathes);
    }, []);


    return (
        <Tooltip
            variant="plain"
            title={
                <ButtonGroup orientation="vertical">
                    {pathes.map(p =>
                        <Button
                            key={p.path}
                            onClick={() => ipc.invoke(SystemIpc.OpenPath, p.path)}
                            // startDecorator={p.icon}
                        >{t(p.label as LocalKey)}</Button>
                    )}
                </ButtonGroup>
            }
            placement="top"
            arrow
            open={isOpen}
            onClose={(e) => {
                if (e.type !== "blur") setOpen(false);
            }}
            describeChild
        >
            <Button
                startDecorator={<FolderIcon />}
                onClick={() => setOpen(o => !o)}
            >{t("mainWindow.directories.openMenu")}</Button>
        </Tooltip>
    )
}