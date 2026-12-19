import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { ReactNode } from "react";
interface HoverCardUser extends Record<string, unknown> {
  role?: string;
  fullName?: string;
  email?: string;
}

interface HoverCardConfig {
  customFields?: readonly { name: string; label: string }[];
}

interface HoverCardProps {
  user: HoverCardUser;
  children: ReactNode;
  adminConfig?: HoverCardConfig;
}

const formatDisplayValue = (value: unknown): string => {
  if (Array.isArray(value)) return value.join(", ");
  if (typeof value === "boolean") return value ? "כן" : "לא";
  if (value === null || value === undefined || value === "") return "—";
  return String(value);
};

const displayName = (user: HoverCardUser): string => {
  const fullName = typeof user.fullName === "string" ? user.fullName : "";
  if (user.role !== "requester") return fullName;

  const extraDetails = [user.behalfName, user.behalfDetails].filter(
    (value): value is string =>
      typeof value === "string" && value.trim() !== "",
  );
  return extraDetails.length > 0
    ? `${fullName} (עבור: ${extraDetails.join(", ")})`
    : fullName;
};

export default function HoverCard({
  user,
  children,
  adminConfig,
}: HoverCardProps) {
  const [show, setShow] = useState(false);
  const targetRef = useRef<HTMLSpanElement>(null);
  const [position, setPosition] = useState({ top: 0, left: 0 });

  const updatePosition = () => {
    const target = targetRef.current;
    if (!target) return;

    const rect = target.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const cardWidth = 220;
    let left = rect.right + window.scrollX + 10;
    const top = rect.top + window.scrollY + rect.height / 2;

    if (left + cardWidth > viewportWidth + window.scrollX) {
      left = rect.left + window.scrollX - cardWidth - 10;
    }

    setPosition({ top, left });
  };

  useEffect(() => {
    if (show) {
      updatePosition();
      window.addEventListener("resize", updatePosition);
      window.addEventListener("scroll", updatePosition);
    }

    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition);
    };
  }, [show]);

  const customFields =
    adminConfig?.customFields?.filter((field) =>
      Object.prototype.hasOwnProperty.call(user, field.name),
    ) ?? [];

  const hoverCardContent = (
    <div
      className="absolute z-[9999] w-64 bg-white border border-orange-200 rounded shadow-lg p-4 text-sm text-orange-900"
      style={{
        top: position.top,
        left: position.left,
        transform: "translateY(-50%)",
        minWidth: 220,
      }}
    >
      <div className="font-bold text-orange-700 mb-1">{displayName(user)}</div>
      <div>
        <span className="font-semibold">אימייל:</span>{" "}
        {formatDisplayValue(user.email)}
      </div>
      <DisplayField user={user} field="phone" label="טלפון" />
      {user.role && (
        <div>
          <span className="font-semibold">תפקיד:</span> {user.role}
        </div>
      )}
      <DisplayField user={user} field="age" label="גיל" />
      <DisplayField user={user} field="gender" label="מין" />
      <DisplayField user={user} field="location" label="מיקום" />
      <DisplayField user={user} field="experience" label="ניסיון" />
      <DisplayField user={user} field="profession" label="מקצוע" />
      <DisplayField user={user} field="maritalStatus" label="מצב משפחתי" />
      <DisplayField user={user} field="motivation" label="מוטיבציה" />
      <DisplayField user={user} field="strengths" label="חוזקות" />
      <DisplayListField user={user} field="chatPref" label="העדפות שיחה" />
      <DisplayListField user={user} field="frequency" label="תדירות" />
      <DisplayField user={user} field="needs" label="צרכים" />
      <DisplayField user={user} field="onBehalfOf" label="פונה עבור" />
      <DisplayField user={user} field="preferredTimes" label="זמנים מועדפים" />
      <DisplayField user={user} field="reason" label="סיבת הפנייה" />
      <DisplayField user={user} field="volunteerPrefs" label="העדפות למתנדב" />
      <DisplayListField user={user} field="availableDays" label="ימים פנויים" />
      <DisplayListField
        user={user}
        field="availableHours"
        label="שעות פנויות"
      />
      {customFields.length > 0 && (
        <>
          <div className="mt-2 pt-2 border-t border-orange-100">
            <div className="font-bold text-orange-700 mb-1">מידע נוסף:</div>
          </div>
          {customFields.map((field) => (
            <div key={field.name} className="text-sm">
              <span className="font-semibold">{field.label}:</span>{" "}
              {formatDisplayValue(user[field.name])}
            </div>
          ))}
        </>
      )}
    </div>
  );

  return (
    <span
      ref={targetRef}
      className="relative inline-block"
      onMouseEnter={() => setShow(true)}
      onMouseLeave={() => setShow(false)}
      tabIndex={0}
      onFocus={() => setShow(true)}
      onBlur={() => setShow(false)}
      style={{ outline: "none" }}
    >
      <span className="cursor-pointer underline decoration-dotted">
        {children}
      </span>
      {show && createPortal(hoverCardContent, document.body)}
    </span>
  );
}

const DisplayField = ({
  user,
  field,
  label,
}: {
  user: HoverCardUser;
  field: string;
  label: string;
}) => {
  const value = user[field];
  if (!value) return null;

  return (
    <div>
      <span className="font-semibold">{label}:</span>{" "}
      {formatDisplayValue(value)}
    </div>
  );
};

const DisplayListField = ({
  user,
  field,
  label,
}: {
  user: HoverCardUser;
  field: string;
  label: string;
}) => {
  const value = user[field];
  if (!Array.isArray(value) || value.length === 0) return null;

  return (
    <div>
      <span className="font-semibold">{label}:</span> {value.join(", ")}
    </div>
  );
};
