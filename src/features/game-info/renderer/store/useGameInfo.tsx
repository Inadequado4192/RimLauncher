
import { create } from "zustand";
import { GameInfo } from "../../shared";
import { subscribeWithSelector } from "zustand/middleware";

interface ModsConfigState {
    info: GameInfo | null;
}
export const useGameInfo = create<ModsConfigState>()(subscribeWithSelector((): ModsConfigState => ({ info: null })));