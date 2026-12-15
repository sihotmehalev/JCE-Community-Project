import * as m from "motion/react-m";

import ButtonLink from "../ui/ButtonLink";

import { ROUTES_STORE } from "../../consts/routes.const";
import { heroAnimation } from "../../consts/homeMotion";

const SECONDARY_LINK_CLASSES = "text-lg px-8 py-3 sm:py-4 rounded-xl w-full sm:w-auto";

export default function HeroSection() {
  return (
    <m.div
      {...heroAnimation}
      className="text-center max-w-4xl mx-auto mb-16 border-b border-gray-200 pb-12"
    >
      <div className="flex items-center justify-center gap-4 sm:gap-6 mb-8">
        <h1 className="text-4xl sm:text-6xl font-bold text-orange-800">
          שיחות מהלב
        </h1>
      </div>
      <p className="text-lg sm:text-xl text-orange-700 mb-6 leading-relaxed">
        ברוכים הבאים ל"שיחות מהלב" – מיזם חברתי המציע מרחב בטוח, אנונימי וללא עלות, להתחבר, להחלים ולצמוח.
      </p>
      <p className="text-lg sm:text-xl text-orange-700 mb-10 leading-relaxed">
        בין אם אתם זקוקים לאוזן קשבת, תמיכה רגשית, או רוצים להעניק מעצמכם ולעזור לאחרים - אנחנו כאן בשבילכם, באהבה ובדאגה.
      </p>
      <div className="flex flex-col sm:flex-row gap-4 sm:gap-6 justify-center items-center">
        <ButtonLink
          to={ROUTES_STORE.REGISTER_REQUESTER_ROUTE}
          className="text-lg px-10 py-4 rounded-xl shadow-lg hover:shadow-xl transition-shadow duration-200 w-full sm:w-auto"
        >
          אני צריך עזרה
        </ButtonLink>
        <ButtonLink
          to={ROUTES_STORE.REGISTER_VOLUNTEER_ROUTE}
          variant="outline"
          className={SECONDARY_LINK_CLASSES}
        >
          אני רוצה להתנדב
        </ButtonLink>
        <ButtonLink
          to={ROUTES_STORE.LOGIN_ROUTE}
          variant="outline"
          className={SECONDARY_LINK_CLASSES}
        >
          התחברות
        </ButtonLink>
      </div>
    </m.div>
  );
}
