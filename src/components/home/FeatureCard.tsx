import * as m from "motion/react-m";

import Card from "../ui/card";
import CardContent from "../ui/CardContent";

import { itemVariants } from "../../consts/homeMotion";

import type { InfoItem } from "../../consts/homeContent";

interface FeatureCardProps {
  feature: InfoItem;
}

export default function FeatureCard({
  feature: { icon: Icon, title, description },
}: FeatureCardProps) {
  return (
    <m.div variants={itemVariants}>
      <Card className="rounded-2xl shadow-xl transform hover:scale-105 transition-transform duration-300 ease-out border border-gray-100 h-full">
        <CardContent>
          <div className="mb-4 w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center border-2 border-orange-200">
            <Icon className="w-8 h-8 text-orange-600" />
          </div>
          <h2 className="text-xl font-semibold mb-2 text-orange-800">
            {title}
          </h2>
          <p className="text-orange-700 leading-relaxed">{description}</p>
        </CardContent>
      </Card>
    </m.div>
  );
}
