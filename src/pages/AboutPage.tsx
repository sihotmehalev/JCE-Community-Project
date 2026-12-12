import ContactDetails from "../components/about/ContactDetails";
import ParticipationLinks from "../components/about/ParticipationLinks";
import ProjectOverview from "../components/about/ProjectOverview";
import { ABOUT_TITLE } from "../components/about/aboutContent";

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
