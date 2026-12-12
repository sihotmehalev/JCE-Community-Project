import {
  useCallback,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";

export const IDLE_TIMEOUT_MS = 30 * 60 * 1000;
export const IDLE_WARNING_MS = 10 * 1000;

const ACTIVITY_EVENTS = ["mousemove", "keydown", "scroll", "click"] as const;

interface IdleLogoutState {
  showWarning: boolean;
  stayActive: () => void;
}

/**
 * Calls `onTimeout` after `timeoutMs` without user activity and shows a warning
 * during the final `warningMs`. Activity only stores a timestamp, so it causes
 * no render unless it hides a visible warning.
 */
export function useIdleLogout(
  onTimeout: () => void,
  timeoutMs = IDLE_TIMEOUT_MS,
  warningMs = IDLE_WARNING_MS,
): IdleLogoutState {
  const [showWarning, setShowWarning] = useState(false);
  const fireTimeout = useEffectEvent(onTimeout);
  const markActive = useRef<() => void>(() => {});

  useEffect(() => {
    const warnAfter = timeoutMs - warningMs;
    let lastActivity = Date.now();
    let warningVisible = false;
    let timer: ReturnType<typeof setTimeout>;

    const setWarning = (visible: boolean) => {
      if (warningVisible === visible) return;
      warningVisible = visible;
      setShowWarning(visible);
    };

    const check = () => {
      let idleFor = Date.now() - lastActivity;
      if (idleFor >= timeoutMs) {
        fireTimeout();
        // Start a new cycle in case logging out failed.
        lastActivity = Date.now();
        idleFor = 0;
      } else if (idleFor >= warnAfter) {
        setWarning(true);
      }
      const nextCheck = idleFor >= warnAfter ? timeoutMs : warnAfter;
      timer = setTimeout(check, nextCheck - idleFor);
    };

    const onActivity = () => {
      lastActivity = Date.now();
      setWarning(false);
    };
    markActive.current = onActivity;

    timer = setTimeout(check, warnAfter);
    for (const event of ACTIVITY_EVENTS) {
      window.addEventListener(event, onActivity, { passive: true });
    }
    return () => {
      clearTimeout(timer);
      for (const event of ACTIVITY_EVENTS) {
        window.removeEventListener(event, onActivity);
      }
    };
  }, [timeoutMs, warningMs]);

  const stayActive = useCallback(() => markActive.current(), []);

  return { showWarning, stayActive };
}
