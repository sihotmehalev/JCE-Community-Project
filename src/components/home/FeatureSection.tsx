import * as m from "motion/react-m";
import FeatureCard from "./FeatureCard";
import { FEATURES } from "../../consts/homeContent";
import { containerVariants } from "../../consts/homeMotion";

const VIEWPORT = { once: true, amount: 0.3 };

export default function FeatureSection() {
  return (
    <m.div
      initial="hidden"
      whileInView="visible"
      viewport={VIEWPORT}
      variants={containerVariants}
      className="mt-16 grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12 w-full max-w-5xl mx-auto"
    >
      {FEATURES.map((feature) => (
        <FeatureCard key={feature.title} feature={feature} />
      ))}
    </m.div>
  );
}
