import type { ReactNode } from "react";

import { LazyMotion, MotionConfig } from "motion/react";

const loadFeatures = () => import("../../utils/motionFeatures").then((mod) => mod.default);

// Children must use the lightweight `m.*` components; `strict` makes `motion.*` throw here.
// reducedMotion="user" drops movement for users who ask their OS to reduce motion.
export default function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={loadFeatures} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}
