import AboutPanel from "./AboutPanel";

import { CONTACT_DETAILS } from "../../consts/aboutContent";

export default function ContactDetails() {
  return (
    <AboutPanel>
      <h2 className="text-xl font-semibold mb-2 text-orange-800">{CONTACT_DETAILS.title}</h2>
      <div className="space-y-2">
        <p className="font-semibold">{CONTACT_DETAILS.phone}</p>
        <p className="text-sm -mt-2">{CONTACT_DETAILS.channels}</p>
        <p className="font-semibold break-all">{CONTACT_DETAILS.email}</p>
      </div>
    </AboutPanel>
  );
}
