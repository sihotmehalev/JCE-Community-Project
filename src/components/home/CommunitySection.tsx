import InfoSection from "./InfoSection";
import ButtonLink from "../ui/ButtonLink";

import { ROUTES_STORE } from "../../consts/routes.const";
import { COMMUNITY_ITEMS } from "../../consts/homeContent";

export default function CommunitySection() {
  return (
    <InfoSection
      title="הצטרפו לקהילה שלנו"
      description='"שיחות מהלב" היא יותר מפלטפורמה – היא קהילה חמה ותומכת. גלו כיצד תוכלו להיות חלק, לתרום ולהיתרם.'
      items={COMMUNITY_ITEMS}
      gridClassName="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8"
      iconClassName="w-10 h-10 text-orange-600"
    >
      <ButtonLink
        to={ROUTES_STORE.ABOUT_ROUTE}
        variant="link"
        className="mt-12 text-lg text-orange-600 hover:text-orange-800"
      >
        למדו עוד על הפרויקט והקהילה שלנו
      </ButtonLink>
    </InfoSection>
  );
}
