import * as m from "motion/react-m";

import InfoCard from "./InfoCard";

import { containerVariants } from "../../consts/homeMotion";

import type { InfoItem } from "../../consts/homeContent";
import type { ReactNode } from "react";

const VIEWPORT = { once: true, amount: 0.2 };

interface InfoSectionProps {
  title: string;
  description: string;
  items: readonly InfoItem[];
  gridClassName: string;
  iconClassName: string;
  children?: ReactNode;
}

export default function InfoSection({
  title,
  description,
  items,
  gridClassName,
  iconClassName,
  children,
}: InfoSectionProps) {
  return (
    <m.div
      initial="hidden"
      whileInView="visible"
      viewport={VIEWPORT}
      variants={containerVariants}
      className="mt-24 text-center max-w-6xl mx-auto"
    >
      <h2 className="text-3xl font-bold text-orange-800 mb-4">{title}</h2>
      <p className="text-lg text-orange-700 mb-12 max-w-3xl mx-auto leading-relaxed">
        {description}
      </p>
      <div className={gridClassName}>
        {items.map((item) => (
          <InfoCard key={item.title} item={item} iconClassName={iconClassName} />
        ))}
      </div>
      {children}
    </m.div>
  );
}
