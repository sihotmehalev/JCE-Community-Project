import { memo } from "react";

const AGREEMENTS = [
  {
    name: "agree1",
    text: "ידוע לי שבמסגרת הפרויקט לא ניתנים טיפול פסיכולוגי וייעוץ מקצועי ומתנדבים לא נושאים באחריות של אנשי מקצוע",
  },
  {
    name: "agree2",
    text: "ידוע לי שתהליך טיפול בפנייה והתאמת מענה יכול לקחת זמן ויכול להיות שלא יהיה מענה מתאים",
  },
  {
    name: "agree3",
    text: "ידוע לי שפנייה לפרויקט הינה מתוך בחירה, לפי שיקול דעת ובאחריות הפונים בלבד",
  },
  // AI disabled: uncomment to restore the AI consent checkbox (also restore agree4 in requesterFormData.ts and its type).
  // {
  //   name: "agree4",
  //   text: "ידוע לי כי הפלטפורמה מאפשרת שיחה עם בינה מלאכותית (AI), וכי השימוש באפשרות זו נעשה באחריותי בלבד. השיחה עם ה-AI אינה מהווה תחליף לייעוץ מקצועי.",
  // },
] as const;

export const AgreementFields = memo(function AgreementFields() {
  return (
    <fieldset className="space-y-2">
      <legend className="sr-only">אישורים והסכמות</legend>
      {AGREEMENTS.map(({ name, text }) => (
        <label key={name} className="flex items-start gap-2 text-orange-700">
          <input
            type="checkbox"
            name={name}
            className="mt-1 rounded border-orange-300 text-orange-600 focus:ring-orange-400"
          />
          <span className="text-sm">{text}</span>
        </label>
      ))}
    </fieldset>
  );
});

export default AgreementFields;