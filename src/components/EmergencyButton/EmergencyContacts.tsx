import type { DashboardMatch } from "../dashboards/requesterDashboardTypes";

const EMERGENCY_CONTACTS = [
  {
    name: 'ער"ן - עזרה ראשונה נפשית',
    phone: "1201",
    description: "קו חירום 24/7",
  },
  {
    name: 'סה"ר - סיוע והקשבה ברשת',
    website: "https://sahar.org.il/",
    description: "תמיכה מקוונת",
  },
] as const;

interface EmergencyContactsProps {
  activeMatch: DashboardMatch | null;
}

export function EmergencyContacts({ activeMatch }: EmergencyContactsProps) {
  const volunteer = activeMatch?.volunteer;

  return (
    <div className="space-y-4">
      <h3 className="text font-bold text-orange-800">אנשי קשר לשעת חירום</h3>

      {volunteer?.phone && (
        <div className="bg-white p-4 rounded-lg shadow border-2 border-orange-200">
          <h4 className="font-semibold text-orange-700 mb-3">המתנדב/ת שלך</h4>
          <div className="p-3 border border-orange-100 rounded-lg bg-orange-50">
            <div className="font-medium">
              {volunteer.fullName || "מתנדב/ת"}
            </div>
            <a
              href={`tel:${volunteer.phone}`}
              className="text-orange-600 hover:underline block font-medium"
            >
              📞 {volunteer.phone}
            </a>
          </div>
        </div>
      )}

      <div className="bg-white p-4 rounded-lg shadow">
        <h4 className="font-semibold text-orange-700 mb-3">עזרה מקצועית</h4>
        <ul className="space-y-3">
          {EMERGENCY_CONTACTS.map(contact => (
            <li
              key={contact.name}
              className="p-3 border border-orange-100 rounded-lg hover:bg-orange-50"
            >
              <div className="font-medium">{contact.name}</div>
              {"phone" in contact && (
                <a
                  href={`tel:${contact.phone}`}
                  className="text-orange-600 hover:underline block"
                >
                  📞 {contact.phone}
                </a>
              )}
              {"website" in contact && (
                <a
                  href={contact.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-orange-600 hover:underline block"
                >
                  🌐 לאתר
                </a>
              )}
              <div className="text-sm text-gray-600">{contact.description}</div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
