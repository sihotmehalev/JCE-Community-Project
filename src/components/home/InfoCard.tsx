import * as m from "motion/react-m";
import Card from "../ui/card";
import CardContent from "../ui/CardContent";

import { itemVariants } from "../../consts/homeMotion";

import type { InfoItem } from "../../consts/homeContent";

interface InfoCardProps {
  item: InfoItem;
  iconClassName: string;
}

export default function InfoCard({
  item: { icon: Icon, title, description },
  iconClassName,
}: InfoCardProps) {
  return (
    <m.div variants={itemVariants}>
      <Card className="rounded-xl shadow-lg border border-gray-100 h-full hover:shadow-xl transition-shadow duration-300">
        <CardContent>
          <div className="mb-4 w-14 h-14 bg-orange-50 rounded-full flex items-center justify-center border-2 border-orange-100">
            <Icon className={iconClassName} />
          </div>
          <h3 className="text-lg font-semibold mb-2 text-orange-800">{title}</h3>
          <p className="text-sm text-gray-700 leading-relaxed">{description}</p>
        </CardContent>
      </Card>
    </m.div>
  );
}
