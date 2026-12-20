import {
  // AI disabled: uncomment with the AI card below.
  // Bot,
  CalendarDays,
  CheckCircle,
  ClipboardCheck,
  FileText,
  Heart,
  HelpingHand,
  Hourglass,
  MessageCircle,
  MessagesSquare,
  Presentation,
  Shield,
  Sparkles,
  TrendingUp,
  User,
  Users,
  type LucideIcon,
} from "lucide-react";

export interface InfoItem {
  icon: LucideIcon;
  title: string;
  description: string;
}

export interface HowItWorksStep extends InfoItem {
  step: number;
}

export const FEATURES: readonly InfoItem[] = [
  {
    icon: User,
    title: "מתנדבים אמיתיים",
    description:
      "שיחות עם אנשים אמפתיים ומוכשרים שרוצים לעזור באמת. כל המתנדבים עוברים תהליך אישור קפדני.",
  },
  {
    icon: CalendarDays,
    title: "חינמי וזמין תמיד",
    description:
      "השירות ניתן בחינם לחלוטין וזמין עבורכם בכל זמן שאתם זקוקים לתמיכה. אתם לא לבד בדרך.",
  },
];

export const HOW_IT_WORKS_STEPS: readonly HowItWorksStep[] = [
  {
    step: 1,
    icon: FileText,
    title: "הרשמה קצרה ומאובטחת",
    description:
      "מלאו טופס פשוט כדי שנוכל להבין את הצרכים שלכם או את רצונכם להתנדב. הפרטים שלכם שמורים.",
  },
  {
    step: 2,
    icon: ClipboardCheck,
    title: "התאמה אישית וקפדנית",
    description:
      "המערכת או הצוות המסור שלנו יבחנו את פנייתכם וימצאו את ההתאמה הטובה ביותר עבורכם, בין אם כפונים או כמתנדבים.",
  },
  {
    step: 3,
    icon: MessageCircle,
    title: "יצירת קשר ראשוני",
    description:
      "לאחר ההתאמה, תוכלו ליצור קשר עם השותף/ה שהותאם/הותאמה לכם ולהתחיל את מסע התמיכה והצמיחה המשותף.",
  },
  {
    step: 4,
    icon: Sparkles,
    title: "מפגשים, תמיכה וצמיחה",
    description:
      "קיימו שיחות קבועות, קבעו מפגשים (במידת האפשר והרצון) והיעזרו במשאבים ובקהילה שלנו להמשך הדרך.",
  },
];

export const WHY_CHOOSE_US_ITEMS: readonly InfoItem[] = [
  {
    icon: Heart,
    title: "תמיכה אנושית מהלב",
    description:
      "קשר אישי עם מתנדבים אמפתיים ומנוסים, שמקשיבים באמת ומעניקים תמיכה חמה ומכילה.",
  },
  {
    icon: Shield,
    title: "מרחב בטוח ומוגן",
    description:
      "סביבה דיסקרטית, מכבדת ותומכת, שבה תוכלו להיפתח בחופשיות ולשתף ללא חשש.",
  },
  {
    icon: Hourglass,
    title: "תהליך התאמה וסבלנות",
    description:
      "אנו משקיעים מאמץ למצוא את החיבור הנכון. תהליך ההתאמה עשוי לקחת זמן, אנו מעריכים את סבלנותכם.",
  },
  {
    icon: HelpingHand,
    title: "קהילה מחבקת",
    description:
      "הצטרפו לקהילה שמאמינה בכוחה של תמיכה הדדית, ערבות ואהבת חינם.",
  },
  // AI disabled: restore this card instead of the next one to advertise the AI chat again.
  // {
  //   icon: Bot,
  //   title: "צ'אט AI וכלים לצמיחה",
  //   description:
  //     "קבלו מענה ראשוני ותמיכה מיידית מצ'אט ה-AI שלנו, לצד תובנות וכלים מעשיים להתמודדות עם אתגרי החיים.",
  // },
  {
    icon: MessageCircle,
    title: "שיחות אישיות עם מתנדבים",
    description:
      "לאחר ההתאמה תוכלו לשוחח עם המתנדב או המתנדבת שלכם בצ'אט דרך האזור האישי.",
  },
  {
    icon: TrendingUp,
    title: "התפתחות מתמדת",
    description:
      "אנו שואפים תמיד להשתפר, להרחיב את השירותים ולהעניק את התמיכה הטובה ביותר.",
  },
];

export const COMMUNITY_ITEMS: readonly InfoItem[] = [
  {
    icon: Users,
    title: "קהילה תומכת ומכילה",
    description:
      "מעבר לקשר האישי, 'שיחות מהלב' היא קהילה של אנשים שאכפת להם. אנו מאמינים בכוחו של הביחד.",
  },
  {
    icon: Presentation,
    title: "אירועים וסדנאות",
    description:
      "אנו מארגנים מעת לעת מפגשים, סדנאות והרצאות (חלקם מוצגים למטה) להעשרה, למידה וחיבור קהילתי.",
  },
  {
    icon: MessagesSquare,
    title: "מרחבי שיח נוספים",
    description:
      "בעתיד, אנו שואפים להרחיב את אפשרויות התמיכה והשיח בפלטפורמות נוספות ובקבוצות ייעודיות.",
  },
  {
    icon: CheckCircle,
    title: "התנדבות מגוונת",
    description:
      "מלבד שיחות אישיות, ישנן דרכים נוספות להתנדב ולתרום לפרויקט. כל עזרה מבורכת!",
  },
];

