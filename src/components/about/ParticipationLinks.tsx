import AboutPanel from "./AboutPanel";
import { PARTICIPATION_LINKS } from "./aboutContent";

export default function ParticipationLinks() {
  return (
    <AboutPanel>
      <div className="space-y-4">
        {PARTICIPATION_LINKS.map(({ title, href, note }) => (
          <div key={href}>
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
          </div>
        ))}
      </div>
    </AboutPanel>
  );
}
