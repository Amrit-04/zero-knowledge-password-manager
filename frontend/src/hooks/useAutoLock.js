import { useEffect } from "react";

const EVENTS = ["mousemove", "mousedown", "keydown", "touchstart", "scroll"];

export function useAutoLock(onLock, timeoutMs = 5 * 60 * 1000, enabled = true) {
  useEffect(() => {
    if (!enabled) {
      return undefined;
    }

    let timer = window.setTimeout(onLock, timeoutMs);

    const resetTimer = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(onLock, timeoutMs);
    };

    EVENTS.forEach((event) => window.addEventListener(event, resetTimer, { passive: true }));

    return () => {
      window.clearTimeout(timer);
      EVENTS.forEach((event) => window.removeEventListener(event, resetTimer));
    };
  }, [enabled, onLock, timeoutMs]);
}
