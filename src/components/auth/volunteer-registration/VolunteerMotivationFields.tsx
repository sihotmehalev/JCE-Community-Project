import { INPUT_CLASS_NAME } from "../requester-registration/requesterFormData";

export default function VolunteerMotivationFields() {
  return (
    <section className="bg-orange-50/50 p-4 rounded-lg border border-orange-100 space-y-4">
      <h3 className="font-semibold text-orange-800 mb-2">
        מוטיבציה וחוזקות
      </h3>
      <div>
        <label
          htmlFor="strengths"
          className="block text-sm font-medium text-orange-700"
        >
          מהם החוזקות שלך כאדם / כמתנדב?
        </label>
        <textarea
          name="strengths"
          id="strengths"
          rows={3}
          className={INPUT_CLASS_NAME}
        />
      </div>
      <div>
        <label
          htmlFor="motivation"
          className="block text-sm font-medium text-orange-700"
        >
          מה מביא אותך להתנדב במסגרת כזו?
        </label>
        <textarea
          name="motivation"
          id="motivation"
          rows={3}
          className={INPUT_CLASS_NAME}
        />
      </div>
    </section>
  );
}
