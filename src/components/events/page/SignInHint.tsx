import { Link } from "react-router";

import { ROUTES_STORE } from "../../../consts/routes.const";
import { INTEREST_TEXT } from "../../../consts/eventsPageContent";

interface SignInHintProps {
  id: string;
}

export default function SignInHint({ id }: SignInHintProps) {
  return (
    <p id={id} className="px-3 pb-3 text-sm text-center">
      <Link
        to={ROUTES_STORE.LOGIN_ROUTE}
        className="text-orange-700 underline hover:text-orange-800"
      >
        {INTEREST_TEXT.signInHint}
      </Link>
    </p>
  );
}
