import InfoSection from "./InfoSection";

import { WHY_CHOOSE_US_ITEMS } from "../../consts/homeContent";

export default function WhyChooseUsSection() {
  return (
    <InfoSection
      title='קצת עלינו ב"שיחות מהלב"'
      // AI disabled: restore this description to advertise the AI chat again.
      // description="אנו מציעים יותר מסתם שיחה. אנו יוצרים חיבורים אנושיים משמעותיים, ובנוסף, מספקים גישה לצ'אט AI פנימי לתמיכה ראשונית ומידע. כל זאת במטרה להעניק תמיכה אמיתית, כלים לצמיחה ותחושת שייכות."
      description="אנו יוצרים חיבורים אנושיים משמעותיים בין פונים למתנדבים, כדי להעניק תמיכה אמיתית, כלים לצמיחה ותחושת שייכות."
      items={WHY_CHOOSE_US_ITEMS}
      gridClassName="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8"
      iconClassName="w-8 h-8 text-orange-600"
    />
  );
}
