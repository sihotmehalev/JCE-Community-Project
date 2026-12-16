import { INPUT_CLASS_NAME } from "../../../utils/requesterFormData";

export default function SupportFields() {
  return (
    <section className="bg-orange-50/50 p-4 rounded-lg border border-orange-100 space-y-4">
      <h3 className="font-semibold text-orange-800 mb-2">פרטי הפנייה</h3>
      <div>
        <label
          htmlFor="reason"
          className="block text-sm font-medium text-orange-700"
        >
          סיבת הפנייה
        </label>
        <textarea
          name="reason"
          id="reason"
          rows={3}
          className={INPUT_CLASS_NAME}
        />
      </div>
      <div>
        <label
          htmlFor="needs"
          className="block text-sm font-medium text-orange-700"
        >
          מה הצורך שלך בתמיכה?
        </label>
        <textarea
          name="needs"
          id="needs"
          rows={3}
          className={INPUT_CLASS_NAME}
        />
      </div>
    </section>
  );
}
