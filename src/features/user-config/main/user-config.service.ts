import chokidar from "chokidar";
import path from "path";
import fs from "fs/promises";
import { injectable } from "tsyringe";
import { handle, emitAll, Initializable } from "#features/base/main";
import { PublicPathsRegistry } from "#features/public-paths/main";
import { ConfigField, RawConfig, UserConfigIpc } from "../shared";
import { getUserConfigPath } from "./path";

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

@injectable()
export class UserConfigService implements Initializable {
    private fields = new Map<string, ConfigField<any>>();
    private cache: RawConfig | null = null;
    private loading: Promise<RawConfig> | null = null;
    private queue: Promise<unknown> = Promise.resolve();
    private normalized: Promise<void> | null = null;

    public constructor(
        private _publicPathsRegistry: PublicPathsRegistry,
    ) { }

    // ---------- реєстрація полів ----------

    public async registerField<T>(f: ConfigField<T>, createDefault?: () => T | Promise<T>): Promise<void> {
        if (this.fields.has(f.key)) throw new Error(`Config field "${f.key}" already registered`);
        this.fields.set(f.key, f);

        if (createDefault) {
            const raw = await this.getRaw();

            if (Object.prototype.hasOwnProperty.call(raw, f.key)) return;
            const value = await createDefault();
            await this.setField(f, value);
        }
    }

    // ---------- життєвий цикл ----------

    public async initialize() {
        handle(UserConfigIpc.Read, async () => {
            await (this.normalized ??= this.normalize());
            return this.getRaw();
        });

        handle(UserConfigIpc.SetField, async (_, key, value) => {
            const field = this.fields.get(key);
            if (!field) throw new Error(`Unknown config field "${key}"`);
            await this.setField(field, value);
        });

        chokidar.watch(getUserConfigPath(), { ignoreInitial: true })
            .on("add", () => void this.reloadFromDisk())
            .on("change", () => void this.reloadFromDisk());

        this._publicPathsRegistry.registry({ path: getUserConfigPath(), label: "user-config.title" });
    }

    // ---------- читання ----------

    /** Чистий: лише читає файл. null = файлу немає або він зіпсований */
    private async read(): Promise<RawConfig | null> {
        try {
            const parsed = JSON.parse(await fs.readFile(getUserConfigPath(), "utf8"));
            return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
        } catch {
            return null;
        }
    }

    public getRaw(): Promise<RawConfig> {
        if (this.cache) return Promise.resolve(this.cache);
        return this.loading ??= this.loadOrCreate().finally(() => (this.loading = null));
    }

    private async loadOrCreate(): Promise<RawConfig> {
        const existing = await this.read();
        if (existing) return (this.cache = existing);

        const created: RawConfig = {};
        await this.write(created);
        return created;
    }

    /** Зміна файлу ззовні (гра, користувач) */
    private async reloadFromDisk() {
        const next = await this.read();
        if (!next) return;                                   // зіпсований: чекаємо наступної зміни
        if (this.cache && same(next, this.cache)) return;    // власний запис або без змін
        this.cache = next;
        emitAll(UserConfigIpc.Changed, next);
    }

    // ---------- публічне API ----------

    public async getField<T>(f: ConfigField<T>): Promise<T> {
        const r = f.schema.safeParse((await this.getRaw())[f.key]);
        return r.success ? r.data : f.defaultValue;
    }

    public setField<T>(f: ConfigField<T>, value: T): Promise<void> {
        return this.updateField(f, () => value);
    }

    /** Зміна за старим значенням. Читання, зміна й запис відбуваються в одній черзі */
    public updateField<T>(f: ConfigField<T>, fn: (current: T) => T): Promise<void> {
        return this.enqueue(async () => {
            const raw = await this.getRaw();
            const parsed = f.schema.safeParse(raw[f.key]);
            const next = f.schema.parse(fn(parsed.success ? parsed.data : f.defaultValue));
            if (same(raw[f.key], next)) return;

            const updated = { ...raw, [f.key]: next };
            await this.write(updated);
            emitAll(UserConfigIpc.Changed, updated);
        });
    }

    /** Прогнати кожне зареєстроване поле через схему й зберегти результат (defaults, id тощо) */
    public normalize(): Promise<void> {
        return this.enqueue(async () => {
            const raw = await this.getRaw();
            const next: RawConfig = { ...raw };

            for (const f of this.fields.values()) {
                if (!Object.prototype.hasOwnProperty.call(raw, f.key)) {
                    next[f.key] = f.defaultValue;
                    continue;
                }

                const r = f.schema.safeParse(raw[f.key]);
                next[f.key] = r.success ? r.data : f.defaultValue;
            }

            if (same(raw, next)) return;
            await this.write(next);
            emitAll(UserConfigIpc.Changed, next);
        });
    }

    // ---------- внутрішнє ----------

    private enqueue<T>(fn: () => Promise<T>): Promise<T> {
        const task = this.queue.then(fn);
        this.queue = task.catch(() => { });
        return task;
    }

    private async write(raw: RawConfig) {
        this.cache = raw;
        await fs.mkdir(path.dirname(getUserConfigPath()), { recursive: true });
        await fs.writeFile(getUserConfigPath(), JSON.stringify(raw, null, 4));
    }
}