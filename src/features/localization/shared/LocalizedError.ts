import { LocalKey } from "./translate";

export class LocalizedError extends Error {
    public declare message: LocalKey;

    public constructor(
        string: LocalKey,
        public localArgs: unknown[] = [],
    ) {
        super(string);
    }
}