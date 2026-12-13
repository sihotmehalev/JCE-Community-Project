import type { RefObject } from "react";
import type { User } from "firebase/auth";
import { Link } from "react-router";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faWhatsapp } from "@fortawesome/free-brands-svg-icons";

interface DesktopNavigationProps {
  user: User | null;
  dashboardLink: string;
  isRegisterMenuOpen: boolean;
  registerMenuRef: RefObject<HTMLDivElement | null>;
  onLogout: () => Promise<void>;
  onToggleRegisterMenu: () => void;
  onCloseRegisterMenu: () => void;
}

export default function DesktopNavigation({
  user,
  dashboardLink,
  isRegisterMenuOpen,
  registerMenuRef,
  onLogout,
  onToggleRegisterMenu,
  onCloseRegisterMenu,
}: DesktopNavigationProps) {
  return (
    <div className="hidden md:flex items-center space-x-4 rtl:space-x-reverse">
      {!user ? (
        <>
          <Link
            to="/login"
            className="mr-5 px-4 py-2 rounded-md border-2 border-orange-600 text-orange-700 hover:bg-orange-600 hover:text-white transition-all duration-200"
          >
            התחברות
          </Link>
          <div
            className="relative inline-block"
            ref={registerMenuRef}
          >
            <button
              onClick={onToggleRegisterMenu}
              className="px-4 py-2 rounded-md border-2 border-orange-600 text-orange-700 hover:bg-orange-600 hover:text-white transition-all duration-200"
            >
              הרשמה
            </button>
            {isRegisterMenuOpen && (
              <div
                className="absolute right-0 mt-2 bg-white shadow-lg rounded-md p-2 z-[9999] min-w-[150px]"
                dir="rtl"
              >
                <Link
                  to="/register-requester"
                  className="block px-4 py-2 text-orange-700 hover:bg-orange-600 hover:text-white transition-all duration-200 rounded-md whitespace-nowrap"
                  onClick={onCloseRegisterMenu}
                >
                  הרשמה כפונה
                </Link>
                <div className="my-1 border-t border-orange-200/60" />
                <Link
                  to="/register-volunteer"
                  className="block px-4 py-2 text-orange-700 hover:bg-orange-600 hover:text-white transition-all duration-200 rounded-md whitespace-nowrap"
                  onClick={onCloseRegisterMenu}
                >
                  הרשמה כמתנדב
                </Link>
              </div>
            )}
          </div>
        </>
      ) : (
        <>
          <Link
            to={dashboardLink}
            className="px-4 py-2 rounded-md border-2 border-orange-600 text-orange-700 hover:bg-orange-600 hover:text-white transition-all duration-200"
          >
            לוח בקרה
          </Link>
          <button
            onClick={onLogout}
            className="px-4 py-2 rounded-md border-2 border-orange-600 text-orange-700 hover:bg-orange-600 hover:text-white transition-all duration-200"
          >
            התנתקות
          </button>
        </>
      )}
      <Link
        to="/about"
        className="px-4 py-2 rounded-md border-2 border-orange-600 text-orange-700 hover:bg-orange-600 hover:text-white transition-all duration-200"
      >
        אודות
      </Link>
      <Link
        to="/events"
        className="px-4 py-2 rounded-md border-2 border-orange-600 text-orange-700 hover:bg-orange-600 hover:text-white transition-all duration-200"
      >
        אירועים
      </Link>
      <a
        href="https://chat.whatsapp.com/L5kE8M2lzSj0Spr7gJKcV6"
        target="_blank"
        rel="noopener noreferrer"
        className="px-4 py-2 rounded-md border-2 border-green-600 text-green-700 hover:bg-green-600 hover:text-white transition-all duration-200"
      >
        <FontAwesomeIcon icon={faWhatsapp} size="lg" />
      </a>
    </div>
  );
}
