import * as m from "motion/react-m";

import StepCard from "./StepCard";

import { HOW_IT_WORKS_STEPS } from "../../consts/homeContent";
import { containerVariants } from "../../consts/homeMotion";

export default function HowItWorksSection() {
  return (
    <m.div
      initial="hidden"
      animate="visible"
      variants={containerVariants}
      className="mt-24 text-center max-w-6xl mx-auto"
    >
      <h2 className="text-3xl font-bold text-orange-800 mb-12">איך זה עובד? פשוט וקל</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
        {HOW_IT_WORKS_STEPS.map((step) => (
          <StepCard key={step.step} step={step} />
        ))}
      </div>
    </m.div>
  );
}
