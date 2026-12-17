import { memo, useMemo } from "react";
import Card from "../../ui/card";
import CardContent from "../../ui/CardContent";
import Button from "../../ui/Button";
import PortalAlert from "../../ui/PortalAlert";
import AISuggestionModal from "../../modals/AISuggestionModal";
import MatchingCandidateList from "./MatchingCandidateList";
import MatchingPersonDetails from "./MatchingPersonDetails";
import { useManualMatching } from "../../../hooks/useManualMatching";
import type { AdminSources } from "../../../types/admin.types";

type ManualMatchingTabProps = Pick<AdminSources, "requesters" | "volunteers" | "requesterFormConfig" | "volunteerFormConfig">;

function ManualMatchingTab({ requesters, volunteers, requesterFormConfig, volunteerFormConfig }: ManualMatchingTabProps) {
  const matching = useManualMatching(requesters, volunteers);
  const professions = useMemo(() =>
    [...new Set(volunteers.filter(person => !person.personal).map(person => person.profession).filter(Boolean))].sort(),
  [volunteers]);
  const maritalStatuses = useMemo(() =>
    [...new Set([...requesters, ...volunteers].map(person => person.maritalStatus).filter(Boolean))].sort(),
  [requesters, volunteers]);

  return (
    <Card className="mt-[-2rem]">
      <CardContent>
        <h3 className="font-semibold mb-4 text-orange-700 text-center md:text-right">שיוך פונים למתנדבים</h3>
        <div className="flex flex-col lg:flex-row flex-grow gap-4">
          <MatchingPersonDetails role="requester" person={matching.requester} config={requesterFormConfig} />
          <MatchingCandidateList role="requester" people={requesters} selectedId={matching.requester?.id ?? null} onSelect={matching.selectRequester} disabled={matching.saving} maritalStatuses={maritalStatuses} />
          <MatchingCandidateList role="volunteer" people={volunteers} selectedId={matching.volunteer?.id ?? null} onSelect={matching.selectVolunteer} disabled={!matching.requester || matching.saving} maritalStatuses={maritalStatuses} professions={professions} />
          <MatchingPersonDetails role="volunteer" person={matching.volunteer} config={volunteerFormConfig} />
        </div>
        <div className="mt-4 flex flex-col sm:flex-row justify-center gap-2 w-full">
          <Button onClick={matching.createMatch} disabled={!matching.requester || !matching.volunteer || matching.saving} className="py-2 px-4 text-base sm:py-3 sm:px-6 sm:text-lg">
            {matching.saving ? "יוצר התאמה..." : "צור התאמה"}
          </Button>
          <Button variant="outline" disabled={!matching.requester || matching.saving} onClick={matching.openAI} className="py-2 px-4 text-base sm:py-3 sm:px-6 sm:text-lg">הצעות AI</Button>
        </div>
      </CardContent>
      <AISuggestionModal isOpen={matching.showAI} onClose={matching.closeAI} request={matching.aiRequest} volunteers={volunteers} onSelectVolunteer={matching.selectAIVolunteer} />
      {matching.alert && <PortalAlert {...matching.alert} onClose={matching.dismissAlert} />}
    </Card>
  );
}

export default memo(ManualMatchingTab);
