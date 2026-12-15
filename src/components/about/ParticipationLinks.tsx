import AboutPanel from "./AboutPanel";

import { PARTICIPATION_LINKS } from "../../consts/aboutContent";

export default function ParticipationLinks() {
  return (
    <AboutPanel>
      <ul className="space-y-4">
        {PARTICIPATION_LINKS.map(({ title, href, note }) => (
          <li key={href}>
            <h2 className="text-xl font-semibold mb-2 text-orange-800">{title}</h2>
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:underline font-bold break-all"
            >
              {href}
            </a>
            {note && <p className="text-sm mt-2">{note}</p>}
          </li>
        ))}
      </ul>
    </AboutPanel>
  );
}
