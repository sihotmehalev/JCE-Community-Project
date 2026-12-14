import { memo } from "react";
import { Link } from "react-router";

const LINK_CLASS_NAME =
  "text-orange-600 hover:text-orange-700 underline font-medium";

const RegisterLinks = memo(function RegisterLinks() {
  return (
    <p className="mt-6 text-center text-sm text-orange-700">
      אין לך חשבון עדיין? <br />
      <Link to="/register-requester" className={LINK_CLASS_NAME}>
        הרשמה כפונה
      </Link>
      <br />
      <Link to="/register-volunteer" className={LINK_CLASS_NAME}>
        הרשמה כמתנדב
      </Link>
    </p>
  );
});

export default RegisterLinks;
