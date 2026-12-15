import AboutPanel from "./AboutPanel";

import { PROJECT_OVERVIEW } from "../../consts/aboutContent";

export default function ProjectOverview() {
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
}
