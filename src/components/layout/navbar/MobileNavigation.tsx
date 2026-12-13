import type { User } from "firebase/auth";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faWhatsapp } from "@fortawesome/free-brands-svg-icons";
import { Link } from "react-router";

interface MobileNavigationProps {
  user: User | null;
  dashboardLink: string;
  isOpen: boolean;
  onLogout: () => Promise<void>;
  onClose: () => void;
}

export default function MobileNavigation({
  user,
  dashboardLink,
  isOpen,
  onLogout,
  onClose,
}: MobileNavigationProps) {
  if (!isOpen) return null;

  return (
    <div className="md:hidden" dir="rtl">
      <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3 text-right">
        {!user ? (
          <>
            <Link
              to="/login"
              className="block px-3 py-2 rounded-md text-base font-medium text-orange-700 hover:text-white hover:bg-orange-600"
              onClick={onClose}
            >
              התחברות
            </Link>
            <Link
              to="/register-requester"
              className="block px-3 py-2 rounded-md text-base font-medium text-orange-700 hover:text-white hover:bg-orange-600"
              onClick={onClose}
            >
              הרשמה כפונה
            </Link>
            <Link
              to="/register-volunteer"
              className="block px-3 py-2 rounded-md text-base font-medium text-orange-700 hover:text-white hover:bg-orange-600"
              onClick={onClose}
            >
              הרשמה כמתנדב
            </Link>
          </>
        ) : (
          <>
            <Link
              to={dashboardLink}
              className="block px-3 py-2 rounded-md text-base font-medium text-orange-700 hover:text-white hover:bg-orange-600"
              onClick={onClose}
            >
              לוח בקרה
            </Link>
            <button
              onClick={() => {
                void onLogout();
                onClose();
              }}
              className="block w-full text-right px-3 py-2 rounded-md text-base font-medium text-orange-700 hover:text-white hover:bg-orange-600"
            >
              התנתקות
            </button>
          </>
        )}
        <Link
          to="/about"
          className="block px-3 py-2 rounded-md text-base font-medium text-orange-700 hover:text-white hover:bg-orange-600"
          onClick={onClose}
        >
          אודות
        </Link>
        <Link
          to="/events"
          className="block px-3 py-2 rounded-md text-base font-medium text-orange-700 hover:text-white hover:bg-orange-600"
          onClick={onClose}
        >
          אירועים
        </Link>
        <a
          href="https://chat.whatsapp.com/L5kE8M2lzSj0Spr7gJKcV6"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-end gap-2 px-3 py-2 rounded-md text-base font-medium text-green-700 hover:text-white hover:bg-green-600"
          onClick={onClose}
        >
          <span>קהילת וואטסאפ</span>
          <FontAwesomeIcon icon={faWhatsapp} size="lg" />
        </a>
      </div>
    </div>
  );
}
