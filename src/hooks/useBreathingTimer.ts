import { useEffect, useState } from "react";

import type { BreathingPhase } from "../types/BreathingPhase.types";

const NEXT_PHASE: Record<BreathingPhase, BreathingPhase> = {
  inhale: "hold",
  hold: "exhale",
  exhale: "inhale",
};

export function useBreathingTimer() {
  const [phase, setPhase] = useState<BreathingPhase>("inhale");
  const [count, setCount] = useState(4);

  useEffect(() => {
    const timer = setInterval(() => {
      setCount((currentCount) => {
        if (currentCount === 0) {
          setPhase((currentPhase) => NEXT_PHASE[currentPhase]);
          return 4;
        }
        return currentCount - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  return { phase, count };
}
