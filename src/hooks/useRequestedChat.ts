import { useEffect, useRef } from "react";
import { useSearchParams } from "react-router";

import { CHAT_PARAM } from "../utils/adminChatNotifications";

/**
 * Opens a chat that a notification link asked for through ?chatWith=<target>.
 * `open` returns whether it handled the target; a handled target is removed
 * from the URL, so closing the chat or reloading does not open it again.
 */
export function useRequestedChat(
  ready: boolean,
  open: (target: string) => boolean,
): void {
  const [searchParams, setSearchParams] = useSearchParams();
  const target = searchParams.get(CHAT_PARAM);
  const handled = useRef<string | null>(null);

  useEffect(() => {
    if (!target) {
      handled.current = null;
      return;
    }
    if (!ready || handled.current === target || !open(target)) return;
    handled.current = target;
    setSearchParams(
      (params) => {
        params.delete(CHAT_PARAM);
        return params;
      },
      { replace: true },
    );
  }, [open, ready, setSearchParams, target]);
}
