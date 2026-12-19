import { ReactNode } from "react";

import { CONTACT_DETAILS, PARTICIPATION_LINKS } from "../consts/aboutContent";
import { ABOUT_TITLE, PROJECT_OVERVIEW } from "../consts/aboutContent";

export default function AboutPage() {
  return (
    <div className="p-8 max-w-3xl mx-auto">
      <h1 className="text-3xl font-bold mb-6 text-orange-800 text-center">
        {ABOUT_TITLE}
      </h1>
      <div className="space-y-6 text-orange-700 text-lg leading-relaxed text-right">
        <ProjectOverview />
        <div className="grid md:grid-cols-2 gap-6">
          <ParticipationLinks />
          <ContactDetails />
        </div>
      </div>
    </div>
  );
}

const ProjectOverview = () => {
  return (
    <>
      <AboutPanel>
        <p>{PROJECT_OVERVIEW.description}</p>
      </AboutPanel>
      <AboutPanel>
        <p>{PROJECT_OVERVIEW.disclaimer}</p>
      </AboutPanel>
      <AboutPanel>
        <p>{PROJECT_OVERVIEW.participation}</p>
        <p className="mt-4 font-semibold">{PROJECT_OVERVIEW.invitation}</p>
      </AboutPanel>
    </>
  );
};

interface AboutPanelProps {
  children: ReactNode;
}

const AboutPanel = ({ children }: AboutPanelProps) => {
  return (
    <div className="bg-orange-50/50 p-6 rounded-lg border border-orange-100 shadow-sm">
      {children}
    </div>
  );
};

const ContactDetails = () => {
  return (
    <AboutPanel>
      <h2 className="text-xl font-semibold mb-2 text-orange-800">
        {CONTACT_DETAILS.title}
      </h2>
      <div className="space-y-2">
        <p className="font-semibold">{CONTACT_DETAILS.phone}</p>
        <p className="text-sm -mt-2">{CONTACT_DETAILS.channels}</p>
        <p className="font-semibold break-all">{CONTACT_DETAILS.email}</p>
      </div>
    </AboutPanel>
  );
};

const ParticipationLinks = () => {
  return (
    <AboutPanel>
      <ul className="space-y-4">
        {PARTICIPATION_LINKS.map(({ title, href, note }) => (
          <li key={href}>
            <h2 className="text-xl font-semibold mb-2 text-orange-800">
              {title}
            </h2>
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
};
