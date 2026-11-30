const SETTINGS_KEY = "user_settings";

export function createJupiterTelemetry(storage, onDisabled) {
  let consent;
  let revision = 0;

  function setConsent(enabled) {
    if (enabled) {
      consent ??= new AbortController();
    } else {
      consent?.abort();
      consent = undefined;
      onDisabled();
    }
  }

  storage.onChanged.addListener((changes, area) => {
    if (area !== "local" || !Object.hasOwn(changes, SETTINGS_KEY)) return;
    revision++;
    setConsent(changes[SETTINGS_KEY].newValue?.jupiterTelemetry === true);
  });

  const initialRevision = revision;
  const ready = Promise.resolve().then(() => storage.local.get(SETTINGS_KEY)).then(settings => {
    if (revision === initialRevision) setConsent(settings[SETTINGS_KEY]?.jupiterTelemetry === true);
  }).catch(() => {
    if (revision === initialRevision) setConsent(false);
  });

  return {
    ready,
    get enabled() {
      return !!consent;
    },
    get signal() {
      return consent?.signal;
    },
    async send(url, options) {
      if (!consent) return;
      const { signal } = consent;
      try {
        const settings = await storage.local.get(SETTINGS_KEY);
        if (settings[SETTINGS_KEY]?.jupiterTelemetry !== true || signal.aborted) return;
        const response = await fetch(url, { ...options, signal });
        await response.body?.cancel();
      } catch {
        // Analytics are best effort and independent of wallet operations.
      }
    },
  };
}

export function createTelemetryReporter(consent, sdk, config, getIdentity, errorEvent) {
  let identity;
  let identified = false;

  async function submit(deliver) {
    try {
      await consent.ready;
      const signal = consent.signal;
      if (!signal) return;
      if (!identified) {
        identity ??= Promise.resolve().then(getIdentity).catch(() => {
          identity = undefined;
        });
        const user = await identity;
        if (signal.aborted) return;
        sdk.init(config);
        if (user) sdk.identify(user);
        identified = !!user;
      }
      await deliver();
      if (!signal.aborted) sdk.flush();
    } catch {
      // Analytics must not affect the operation that emitted the event.
    }
  }

  return {
    sendEvent: (name, data) => void submit(() => sdk.event(name, data)),
    recordError: (error, data) => void submit(() => sdk.error(errorEvent, error, data)),
  };
}
