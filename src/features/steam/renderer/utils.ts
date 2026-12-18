import { openUrl } from "#features/system/renderer";
import { steamWorkShopProtocol } from "../../steam-core/shared";

export const openInSteam = (steamId: string) => openUrl(steamWorkShopProtocol(steamId));