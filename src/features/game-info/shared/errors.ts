import { LocalKey } from "#features/localization/shared";

export enum GameInfoError {
    NoGamePath = "no-game-path",
}

export const gameInfoErrorMessages: Record<GameInfoError, LocalKey> = {
    [GameInfoError.NoGamePath]: "game-info.errors.noGamePath",
};