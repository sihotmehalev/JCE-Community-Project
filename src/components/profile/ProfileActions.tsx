import { Edit3, Save, X } from "lucide-react";
import     Button  from "../ui/Button";

interface ProfileActionsProps {
  isEditing: boolean;
  saving: boolean;
  onEdit: () => void;
  onCancel: () => void;
}

const ACTION_CLASS_NAME =
  "px-6 py-3 rounded-xl font-semibold transition-all duration-200 flex items-center gap-2";

// Distinct keys make React create new buttons, so the edit click cannot turn
// into a submit when the same element would otherwise become "Save".
export default function ProfileActions({
  isEditing,
  saving,
  onEdit,
  onCancel,
}: ProfileActionsProps) {
  if (!isEditing) {
    return (
      <Button
        key="edit"
        type="button"
        onClick={onEdit}
        className={`bg-orange-500 hover:bg-orange-600 text-white shadow-lg hover:shadow-xl ${ACTION_CLASS_NAME}`}
      >
        <Edit3 className="w-4 h-4" /> ערוך פרופיל
      </Button>
    );
  }

  return (
    <>
      <Button
        key="save"
        type="submit"
        disabled={saving}
        className={`bg-green-600 hover:bg-green-700 text-white shadow-lg hover:shadow-xl ${ACTION_CLASS_NAME}`}
      >
        <Save className="w-4 h-4" /> {saving ? "שומר..." : "שמור שינויים"}
      </Button>
      <Button
        key="cancel"
        type="button"
        variant="outline"
        onClick={onCancel}
        disabled={saving}
        className={`border-2 border-gray-300 hover:border-gray-400 hover:bg-gray-50 ${ACTION_CLASS_NAME}`}
      >
        <X className="w-4 h-4" /> בטל
      </Button>
    </>
  );
}
