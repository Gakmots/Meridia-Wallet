export function createExtensionStorage(browser, Mutex) {
  const areas = ["local", "session", "sync", "managed"];

  function locate(key) {
    const separator = key.indexOf(":");
    const areaName = key.substring(0, separator);
    if (!areas.includes(areaName)) {
      throw Error(`Invalid area "${areaName}". Options: ${areas.join(", ")}`);
    }
    return [() => browser.storage[areaName], key.substring(separator + 1)];
  }

  async function read(area, key) {
    return (await area().get(key))[key];
  }

  async function write(area, key, value) {
    if (value == null) await area().remove(key);
    else await area().set({ [key]: value });
  }

  function defineItem(key, options = {}) {
    const [area, name] = locate(key);
    const metadataKey = name + "$";
    const { version = 1, migrations, onMigrationComplete, debug = false } = options;
    if (version < 1) throw Error("Storage item version cannot be less than 1. Initial versions should be set to 1, not 0.");

    const fallback = () => options.fallback ?? options.defaultValue ?? null;
    const mutex = new Mutex();
    let stampFirstWrite = false;

    async function stampVersion() {
      const metadata = await read(area, metadataKey);
      await area().set({ [metadataKey]: { ...metadata, v: version } });
    }

    async function migrate() {
      const stored = await area().get([name, metadataKey]);
      const metadata = stored[metadataKey];
      let value = stored[name];
      stampFirstWrite = value == null && metadata?.v == null && Boolean(version);
      if (value == null) return;
      const previousVersion = metadata?.v ?? 1;
      if (previousVersion > version) {
        throw Error(`Version downgrade detected (v${previousVersion} -> v${version}) for "${key}"`);
      }
      if (previousVersion === version) return;
      if (debug) console.debug(`[@wxt-dev/storage] Running storage migration for ${key}: v${previousVersion} -> v${version}`);

      for (let targetVersion = previousVersion + 1; targetVersion <= version; targetVersion++) {
        try {
          value = (await migrations?.[targetVersion]?.(value)) ?? value;
          if (debug) console.debug(`[@wxt-dev/storage] Storage migration processed for version: v${targetVersion}`);
        } catch (cause) {
          const error = new Error(`v${targetVersion} migration failed for "${key}"`, { cause });
          error.key = key;
          error.version = targetVersion;
          throw error;
        }
      }
      await area().set({ [name]: value, [metadataKey]: { ...metadata, v: version } });
      if (debug) console.debug(`[@wxt-dev/storage] Storage migration completed for ${key} v${version}`, { migratedValue: value });
      onMigrationComplete?.(value, version);
    }

    const ready = migrations == null ? Promise.resolve() : migrate().catch(error => {
      console.error(`[@wxt-dev/storage] Migration failed for ${key}`, error);
    });

    function readOrInitialize() {
      return mutex.runExclusive(async () => {
        const value = await read(area, name);
        if (value != null || options.init == null) return value;
        const initialValue = await options.init();
        await write(area, name, initialValue);
        if (version > 1) await stampVersion();
        return initialValue;
      });
    }

    // Start initialization at definition time, including the first read of items with a fallback.
    void ready.then(readOrInitialize);
    return {
      key,
      get defaultValue() { return fallback(); },
      get fallback() { return fallback(); },
      async getValue() {
        await ready;
        return options.init ? await readOrInitialize() : (await read(area, name)) ?? fallback();
      },
      async setValue(value) {
        await ready;
        if (stampFirstWrite) {
          stampFirstWrite = false;
          await Promise.all([write(area, name, value), stampVersion()]);
        } else {
          await write(area, name, value);
        }
      },
      async removeValue(options) {
        await ready;
        await area().remove(name);
        if (options?.removeMeta) await area().remove(metadataKey);
      },
    };
  }

  return {
    defineItem,
    async setLocalItems(values) {
      await browser.storage.local.set(values);
    },
    async getItem(key, options) {
      const [area, name] = locate(key);
      return (await read(area, name)) ?? options?.fallback ?? options?.defaultValue ?? null;
    },
    async setItem(key, value) {
      const [area, name] = locate(key);
      await write(area, name, value);
    },
    async removeItem(key, options) {
      const [area, name] = locate(key);
      await area().remove(name);
      if (options?.removeMeta) await area().remove(name + "$");
    },
  };
}
