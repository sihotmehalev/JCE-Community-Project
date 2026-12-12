import { Card } from "../../ui/card";
import { CardContent } from "../../ui/CardContent";
import { Button } from "../../ui/Button";

interface SessionSummaryModalProps {
  summary: string | null;
  onClose: () => void;
}

export default function SessionSummaryModal({ summary, onClose }: SessionSummaryModalProps) {
  if (summary === null) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-lg bg-white p-6">
        <CardContent>
          <h2 className="text-2xl font-bold mb-4 text-orange-800">סיכום פגישה</h2>
          <p className="text-gray-700 whitespace-pre-wrap">{summary}</p>
          <div className="flex justify-end mt-6">
            <Button onClick={onClose}>סגור</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
