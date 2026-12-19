import { memo, useId } from "react";

import Card from "../ui/card";
import CardContent from "../ui/CardContent";
import ProfileField from "./ProfileField";

import type {
  ProfileData,
  ProfileSectionView,
} from "../../types/profile.types";

interface ProfileSectionProps {
  view: ProfileSectionView;
  profile: ProfileData;
  isEditing: boolean;
}

function ProfileSection({ view, profile, isEditing }: ProfileSectionProps) {
  const headingId = useId();
  const { section, fields } = view;
  const Icon = section.icon;

  return (
    <Card
      role="region"
      aria-labelledby={headingId}
      className={`border-0 bg-white/70 backdrop-blur-sm hover:shadow-2xl transition-all duration-300 ${section.className ?? ""}`}
    >
      <CardContent>
        <div className="flex items-center gap-3 mb-6">
          <div
            className={`w-8 h-8 ${section.iconBoxClassName} rounded-lg flex items-center justify-center`}
          >
            <Icon
              aria-hidden="true"
              className={`w-5 h-5 ${section.iconClassName}`}
            />
          </div>
          <h2 id={headingId} className="text-2xl font-bold text-gray-800">
            {section.title}
          </h2>
        </div>
        <dl className="space-y-4">
          {fields.map((field) => (
            <ProfileField
              key={field.name}
              field={field}
              value={profile[field.name]}
              isEditing={isEditing}
            />
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}

export default memo(ProfileSection);
