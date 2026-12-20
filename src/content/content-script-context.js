export function createContentScriptContext(browser, logger) {
  const eventName = type => `${browser?.runtime?.id}:content:${type}`;

  class LocationChangeEvent extends Event {
    static EVENT_NAME = eventName("wxt:locationchange");

    constructor(newUrl, oldUrl) {
      super(LocationChangeEvent.EVENT_NAME, {});
      this.newUrl = newUrl;
      this.oldUrl = oldUrl;
    }
  }

  function createLocationWatcher(context) {
    let timer;
    let previousUrl;

    return {
      run() {
        if (timer != null) return;
        previousUrl = new URL(location.href);
        timer = context.setInterval(() => {
          const nextUrl = new URL(location.href);
          if (nextUrl.href === previousUrl.href) return;
          window.dispatchEvent(new LocationChangeEvent(nextUrl, previousUrl));
          previousUrl = nextUrl;
        }, 1_000);
      },
    };
  }

  return class ContentScriptContext {
    static SCRIPT_STARTED_MESSAGE_TYPE = eventName("wxt:content-script-started");

    isTopFrame = window.self === window.top;
    abortController;
    locationWatcher = createLocationWatcher(this);
    receivedMessageIds = new Set();

    constructor(contentScriptName, options) {
      this.contentScriptName = contentScriptName;
      this.options = options;
      this.abortController = new AbortController();
      if (this.isTopFrame) {
        this.listenForNewerScripts({ ignoreFirstEvent: true });
        this.stopOldScripts();
      } else {
        this.listenForNewerScripts();
      }
    }

    get signal() {
      return this.abortController.signal;
    }

    abort(reason) {
      return this.abortController.abort(reason);
    }

    get isInvalid() {
      if (browser.runtime.id == null) this.notifyInvalidated();
      return this.signal.aborted;
    }

    get isValid() {
      return !this.isInvalid;
    }

    onInvalidated(listener) {
      this.signal.addEventListener("abort", listener);
      return () => this.signal.removeEventListener("abort", listener);
    }

    block() {
      return new Promise(() => {});
    }

    setInterval(callback, delay) {
      const timer = setInterval(() => {
        if (this.isValid) callback();
      }, delay);
      this.onInvalidated(() => clearInterval(timer));
      return timer;
    }

    setTimeout(callback, delay) {
      const timer = setTimeout(() => {
        if (this.isValid) callback();
      }, delay);
      this.onInvalidated(() => clearTimeout(timer));
      return timer;
    }

    requestAnimationFrame(callback) {
      const frame = requestAnimationFrame((...args) => {
        if (this.isValid) callback(...args);
      });
      this.onInvalidated(() => cancelAnimationFrame(frame));
      return frame;
    }

    requestIdleCallback(callback, options) {
      const idle = requestIdleCallback((...args) => {
        if (!this.signal.aborted) callback(...args);
      }, options);
      this.onInvalidated(() => cancelIdleCallback(idle));
      return idle;
    }

    addEventListener(target, type, listener, options) {
      if (type === "wxt:locationchange" && this.isValid) this.locationWatcher.run();
      target.addEventListener?.(type.startsWith("wxt:") ? eventName(type) : type, listener, {
        ...options,
        signal: this.signal,
      });
    }

    notifyInvalidated() {
      this.abort("Content script context invalidated");
      logger.debug(`Content script "${this.contentScriptName}" context invalidated`);
    }

    stopOldScripts() {
      window.postMessage({
        type: ContentScriptContext.SCRIPT_STARTED_MESSAGE_TYPE,
        contentScriptName: this.contentScriptName,
        messageId: Math.random().toString(36).slice(2),
      }, "*");
    }

    verifyScriptStartedEvent(event) {
      const isStartup = event.data?.type === ContentScriptContext.SCRIPT_STARTED_MESSAGE_TYPE;
      const isSameScript = event.data?.contentScriptName === this.contentScriptName;
      const unseen = !this.receivedMessageIds.has(event.data?.messageId);
      return isStartup && isSameScript && unseen;
    }

    listenForNewerScripts(options) {
      let firstEvent = true;
      const listener = event => {
        if (!this.verifyScriptStartedEvent(event)) return;
        this.receivedMessageIds.add(event.data.messageId);
        const ignoreEvent = firstEvent && options?.ignoreFirstEvent;
        firstEvent = false;
        if (!ignoreEvent) this.notifyInvalidated();
      };
      addEventListener("message", listener);
      this.onInvalidated(() => removeEventListener("message", listener));
    }
  };
}
