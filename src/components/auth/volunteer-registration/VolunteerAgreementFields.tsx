export default function VolunteerAgreementFields() {
  return (
    <label className="flex items-start gap-2 text-orange-700">
      <input
        type="checkbox"
        name="agree"
        className="mt-1 rounded border-orange-300 text-orange-600 focus:ring-orange-400"
      />
      <span className="text-sm">
        אני מצהיר/ה כי כל הפרטים נכונים ואני מעוניין/ת להתנדב במסגרת
        "שיחות מהלב"
      </span>
    </label>
  );
}
