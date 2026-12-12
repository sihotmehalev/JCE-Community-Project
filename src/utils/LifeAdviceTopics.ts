// Template topics for the life-advice assistant.

export interface LifeAdviceQuestion {
  id: string;
  text: string;
}

export interface LifeAdviceCategory {
  category: string;
  questions: LifeAdviceQuestion[];
}

export const lifeAdviceTopics: LifeAdviceCategory[] = [
  {
    category: "ניהול אישי וצמיחה",
    questions: [
      { id: "time_management", text: "איך אוכל לשפר את ניהול הזמן שלי ולהיות פרודוקטיבי/ת יותר?" },
      { id: "goal_setting", text: "מהן דרכים יעילות להציב ולהשיג מטרות אישיות?" },
      { id: "stress_reduction", text: "אילו טכניקות מומלצות להפחתת לחץ וחרדה בחיי היום-יום?" },
      { id: "self_care_importance", text: "מדוע טיפול עצמי חשוב וכיצד אוכל לשלב אותו בשגרה שלי?" },
      { id: "procrastination_overcome", text: "איך להתגבר על דחיינות ולהתחיל לבצע משימות?" },
      { id: "decision_making", text: "מהם כלים לקבלת החלטות טובות יותר בחיים?" },
      { id: "building_resilience", text: "כיצד אוכל לבנות חוסן נפשי להתמודדות עם אתגרים?" },
    ]
  },
  {
    category: "מערכות יחסים",
    questions: [
      { id: "communication_skills", text: "כיצד אוכל לשפר את כישורי התקשורת שלי במערכות יחסים?" },
      { id: "conflict_resolution", text: "מהן אסטרטגיות טובות לפתרון קונפליקטים עם אנשים קרובים?" },
      { id: "divorce_coping_kids", text: "איך להתמודד עם גירושין כשיש ילדים בתמונה ולתמוך בהם?" },
      { id: "loneliness_after_divorce", text: "כיצד להתמודד עם תחושת בדידות לאחר גירושין?" },
      { id: "setting_boundaries", text: "איך להציב גבולות בריאים במערכות יחסים?" },
      { id: "rebuilding_trust", text: "האם ניתן לשקם אמון שנפגע במערכת יחסים, וכיצד?" },
      { id: "finding_new_partner", text: "מהן דרכים טובות להכיר בן/בת זוג חדש/ה לאחר פרידה?" },
    ]
  },
  {
    category: "פיננסים וקריירה",
    questions: [
      { id: "money_management_divorce", text: "איך לנהל כספים בצורה נכונה לאחר גירושין, במיוחד עם ילדים?" },
      { id: "career_change", text: "מהם הצעדים הראשונים שכדאי לעשות כששוקלים שינוי קריירה?" },
      { id: "budgeting_tips", text: "אילו טיפים מעשיים יש ליצירת תקציב משפחתי יעיל?" },
      { id: "debt_management", text: "מהן אסטרטגיות להתמודדות ויציאה מחובות?" },
      { id: "job_search_strategies", text: "איך לשפר את תהליך חיפוש העבודה שלי?" },
      { id: "work_life_balance", text: "כיצד אוכל להשיג איזון טוב יותר בין עבודה לחיים אישיים?" },
      { id: "starting_business", text: "מהם הדברים החשובים שיש לקחת בחשבון לפני פתיחת עסק עצמאי?" },
    ]
  },
  {
    category: "הורות ומשפחה",
    questions: [
      { id: "parenting_challenges_divorce", text: "מהם האתגרים הנפוצים בהורות לאחר גירושין וכיצד להתמודד איתם?" },
      { id: "supporting_children_stress", text: "כיצד לתמוך בילדים המתמודדים עם לחץ או שינויים משמעותיים?" },
      { id: "co_parenting_strategies", text: "אילו אסטרטגיות קיימות להורות משותפת יעילה לאחר פרידה?" },
      { id: "teenager_communication", text: "איך לשפר את התקשורת עם ילדים מתבגרים?" },
      { id: "blended_family_dynamics", text: "מהם האתגרים והדרכים להתמודד עם משפחה מורכבת (פרק ב')?" },
      { id: "dealing_with_loss_family", text: "כיצד להתמודד עם אובדן של בן משפחה קרוב?" },
    ]
  },
  {
    category: "בריאות ואיכות חיים",
    questions: [
      { id: "healthy_eating_habits", text: "איך לפתח הרגלי אכילה בריאים יותר?" },
      { id: "exercise_motivation", text: "כיצד למצוא מוטיבציה להתחיל ולהתמיד בפעילות גופנית?" },
      { id: "sleep_improvement", text: "מהן דרכים לשפר את איכות השינה שלי?" },
      { id: "mental_wellbeing_activities", text: "אילו פעילויות יכולות לתרום לרווחה הנפשית שלי?" },
      { id: "quitting_bad_habits", text: "מהן אסטרטגיות יעילות להפסקת הרגלים רעים?" },
      { id: "coping_chronic_illness", text: "איך להתמודד עם מחלה כרונית המשפיעה על איכות החיים?" },
    ]
  },
  {
    category: "התפתחות אישית ולמידה",
    questions: [
      { id: "learning_new_skill", text: "מהי הדרך הטובה ביותר ללמוד מיומנות חדשה?" },
      { id: "finding_purpose", text: "כיצד אוכל למצוא משמעות ומטרה בחיי?" },
      { id: "overcoming_fear_failure", text: "איך להתגבר על פחד מכישלון?" },
      { id: "building_self_confidence", text: "מהן דרכים לבנות ולהגביר ביטחון עצמי?" },
      { id: "mindfulness_practice", text: "איך להתחיל לתרגל מיינדפולנס ומהם יתרונותיו?" },
      { id: "dealing_with_criticism", text: "כיצד להתמודד עם ביקורת בצורה בונה?" },
    ]
  },
  {
    category: "אתגרים רגשיים",
    questions: [
      { id: "coping_with_grief", text: "מהן דרכים להתמודד עם אבל ואובדן?" },
      { id: "managing_anger", text: "אילו טכניקות קיימות לניהול כעסים בצורה בריאה?" },
      { id: "dealing_with_loneliness", text: "איך להתמודד עם תחושת בדידות, גם כשאני מוקף/ת באנשים?" },
      { id: "overcoming_social_anxiety", text: "מהן דרכים להתמודד עם חרדה חברתית?" },
      { id: "handling_disappointment", text: "כיצד להתמודד עם אכזבות בחיים?" },
      { id: "forgiveness_self_others", text: "איך ללמוד לסלוח לעצמי ולאחרים?" },
    ]
  },
  {
    category: "שאלות כלליות לחיים",
    questions: [
      { id: "finding_happiness", text: "מהם המרכיבים לחיים מאושרים ומספקים?" },
      { id: "making_big_life_changes", text: "איך להתכונן ולהתמודד עם שינויים גדולים בחיים?" },
      { id: "dealing_with_uncertainty", text: "כיצד להתמודד עם חוסר ודאות לגבי העתיד?" },
      { id: "improving_self_discipline", text: "מהן דרכים לפתח משמעת עצמית חזקה יותר?" },
      { id: "letting_go_past", text: "איך לשחרר את העבר ולהתמקד בהווה ובעתיד?" },
    ]
  }
  // Add more categories and questions here to reach 100+
];

export const getQuestionById = (id: string): LifeAdviceQuestion | null => {
  for (const category of lifeAdviceTopics) {
    const foundQuestion = category.questions.find(q => q.id === id);
    if (foundQuestion) return foundQuestion;
  }
  return null;
};