import { BreathingTimer } from "./BreathingTimer";

const POSITIVE_MESSAGES = [
  "אתה לא לבד",
  "זה יעבור",
  "אתה חזק יותר ממה שאתה חושב",
];

export function SafeSpace() {
  return (
    <div className="space-y-6">
      <BreathingTimer />

      <div className="bg-white p-4 rounded-lg shadow">
        <h3 className="text-lg font-bold text-orange-800 mb-3">משפטי חיזוק</h3>
        <ul className="space-y-2">
          {POSITIVE_MESSAGES.map(message => (
            <li
              key={message}
              className="text-orange-700 p-2 border border-orange-100 rounded"
            >
              {message}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
