export const EVENTS_PAGE_TEXT = {
  title: "אירועים קהילתיים",
  loadError: "שגיאה בטעינת האירועים. אנא נסה/י שוב מאוחר יותר.",
  missingEvent: "האירוע המבוקש אינו זמין יותר.",
} as const;

export const EVENT_SECTIONS = {
  upcoming: {
    title: "אירועים קרובים",
    emptyMessage: "אין אירועים קרובים. בדקו שוב מאוחר יותר!",
    headingBorderClassName: "border-orange-500",
  },
  past: {
    title: "אירועי עבר",
    emptyMessage: "אין אירועי עבר להצגה.",
    headingBorderClassName: "border-gray-300",
  },
} as const;

export const INTEREST_TEXT = {
  mark: "מעוניין להגיע",
  unmark: "הסר התעניינות",
  pending: "מעדכן...",
  saveError: "שגיאה בעדכון ההתעניינות. נסה/י שוב.",
  signInHint: "התחברו כדי לסמן התעניינות",
  countOne: "מתעניין",
  countMany: "מתעניינים",
} as const;
