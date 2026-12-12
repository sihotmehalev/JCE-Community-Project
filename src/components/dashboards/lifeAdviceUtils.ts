import type { AdminFormConfig } from "../admin/dashboard/types";

type LifeAdviceFormConfig = Pick<AdminFormConfig, "customFields">;

const RELEVANT_FIELDS = [
  { key: "age", label: "גיל" },
  { key: "gender", label: "מגדר" },
  { key: "maritalStatus", label: "מצב משפחתי" },
  { key: "reason", label: "סיבת פנייה עיקרית" },
  { key: "needs", label: "צרכים בתמיכה" },
] as const;

const EXCLUDED_FIELDS = new Set([
  "fullName",
  "name",
  "firstName",
  "lastName",
  "email",
  "phone",
  "uid",
  "id",
  "userType",
  "approved",
  "createdAt",
  "lastLogin",
  "profileComplete",
  "requesterId",
  "volunteerId",
  "matchId",
  "status",
  "updatedAt",
]);

function getFieldLabel(
  key: string,
  fallback: string,
  config: LifeAdviceFormConfig | null | undefined,
): string {
  return config?.customFields.find(field => field.name === key)?.label || fallback;
}

function escapePromptValue(value: unknown): string {
  return String(value).replace(/`/g, "\\`");
}

export function createTailoredPrompt(
  questionText: string,
  userData: Record<string, unknown>,
  requesterFormConfig?: LifeAdviceFormConfig | null,
): string {
  let prompt = `המשתמש/ת מבקש/ת עצה בנושא: "${questionText}".\n\n`;
  prompt += "להלן פרטי הפרופיל של המשתמש/ת הרלוונטיים למתן עצה מותאמת אישית:\n";

  for (const field of RELEVANT_FIELDS) {
    const value = userData[field.key];
    if (!value) continue;
    const label = getFieldLabel(field.key, field.label, requesterFormConfig);
    prompt += `- ${label}: ${escapePromptValue(value)}\n`;
  }

  prompt += "\nפרטים נוספים מהפרופיל (כולל שדות מותאמים אישית):\n";
  for (const [key, value] of Object.entries(userData)) {
    const isRelevant = RELEVANT_FIELDS.some(field => field.key === key);
    if (
      isRelevant
      || EXCLUDED_FIELDS.has(key)
      || typeof value === "object"
      || value === null
      || value === ""
    ) {
      continue;
    }

    const label = getFieldLabel(key, key, requesterFormConfig);
    prompt += `- ${label}: ${escapePromptValue(value)}\n`;
  }

  prompt += `
בהתבסס על כל המידע הנ"ל והשאלה שלי, אנא ספק/י עצה מקיפה, מעמיקה ומעשית.
התייחס/י באופן ספציפי לפרטי הפרופיל של המשתמש/ת בעצתך.
הצע/י צעדים ברורים שהמשתמש/ת יכול/ה לנקוט, ושקול/י היבטים שונים של הנושא.
התשובה צריכה להיות בעברית, מנוסחת היטב, מאורגנת ומפורטת מאוד.
חשוב מאוד שהתשובה תהיה ארוכה ומעמיקה ככל האפשר, כאילו אתה כותב מאמר שלם בנושא. אנא פרט והרחב ככל שניתן, ושאף לתשובה שתתפרס על פני מספר רב של פסקאות, אפילו 15-20 פסקאות או יותר אם הנושא מאפשר זאת, כדי לכסות את הנושא ביסודיות מכל היבטיו.
**הנחיה קריטית לשמירה על פרטיות**: לעולם אל תפנה למשתמש בשמו הפרטי, גם אם נדמה לך שאתה מזהה אותו בפרטים שנמסרו. השתמש בפניות כלליות כמו "שלום לך" או "פונה יקר/ה". שמירה על אנונימיות המשתמש היא בעלת חשיבות עליונה.
בסיום התשובה המפורטת, אנא הצע 2-3 שאלות המשך רלוונטיות או נושאים נוספים שאוכל לחקור או לשאול אותך כדי להמשיך את השיחה ולהעמיק בהבנת הנושא ופתרונות אפשריים.`;

  return prompt;
}

export function getLifeAdviceErrorMessage(error: unknown): string {
  return error instanceof Error && error.message
    ? error.message
    : "שגיאה לא ידועה בקבלת עצה מה-AI. נסה שוב מאוחר יותר.";
}
