import * as m from "motion/react-m";

import { itemVariants } from "../../consts/homeMotion";

import type { HowItWorksStep } from "../../consts/homeContent";

interface StepCardProps {
  step: HowItWorksStep;
}

export default function StepCard({
  step: { step, icon: Icon, title, description },
}: StepCardProps) {
  return (
    <m.div
      variants={itemVariants}
      className="flex flex-col items-center text-center p-4 bg-orange-50/30 rounded-lg border border-orange-100 shadow-sm hover:shadow-md transition-shadow duration-300"
    >
      <div className="relative mb-6">
        <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center border-4 border-orange-200 shadow-md">
          <Icon className="w-10 h-10 text-orange-600" />
        </div>
        <span className="absolute -top-2 -right-2 w-8 h-8 bg-orange-500 text-white rounded-full flex items-center justify-center text-lg font-bold border-2 border-white shadow-sm">
          {step}
        </span>
      </div>
      <h3 className="text-xl font-semibold mb-3 text-orange-800">{title}</h3>
      <p className="text-gray-700 leading-relaxed text-sm">{description}</p>
    </m.div>
  );
}
