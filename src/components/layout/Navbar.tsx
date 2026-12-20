import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { Menu, X } from "lucide-react";
import DesktopNavigation from "./navbar/DesktopNavigation";
import MobileNavigation from "./navbar/MobileNavigation";
import NotificationMenu from "./navbar/NotificationMenu";
import { useNavbarAuth } from "../../hooks/useNavbarAuth";
import { useNavbarNotifications } from "../../hooks/useNavbarNotifications";
import { DASHBOARD_PATHS } from "../../utils/userRole";

export default function Navbar() {
  const [isRegisterMenuOpen, setIsRegisterMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const registerMenuRef = useRef<HTMLDivElement | null>(null);
  const notificationRef = useRef<HTMLDivElement | null>(null);
  const navigate = useNavigate();
  const { user, role, logout } = useNavbarAuth();
  const {
    notifications,
    unreadCount,
    isOpen: isNotificationMenuOpen,
    toggleOpen: toggleNotificationMenu,
    close: closeNotificationMenu,
    clearAll: clearAllNotifications,
  } = useNavbarNotifications(user, role);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      if (
        registerMenuRef.current &&
        !registerMenuRef.current.contains(event.target)
      ) {
        setIsRegisterMenuOpen(false);
      }
      if (
        notificationRef.current &&
        !notificationRef.current.contains(event.target)
      ) {
        closeNotificationMenu();
      }
      if (isMobileMenuOpen && !event.target.closest("nav")) {
        setIsMobileMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [closeNotificationMenu, isMobileMenuOpen]);

  const dashboardLink = role ? DASHBOARD_PATHS[role] : "/";

  const handleNotificationClick = (link: string | undefined) => {
    closeNotificationMenu();
    setTimeout(() => {
      if (link) navigate(link);
    }, 50);
  };

  return (
    <nav className="bg-white/20 backdrop-blur-sm shadow-lg sticky top-0 z-50" dir="rtl">
      <div className="w-full flex justify-between items-center py-2 px-4">
        <div className="flex items-center gap-4">
          <div className="md:hidden">
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label={isMobileMenuOpen ? "סגור תפריט" : "פתח תפריט"}
              aria-expanded={isMobileMenuOpen}
              className="text-orange-600 hover:text-orange-700 focus:outline-none"
            >
              {isMobileMenuOpen ? (
                <X className="h-6 w-6" />
              ) : (
                <Menu className="h-6 w-6" />
              )}
            </button>
          </div>
          <DesktopNavigation
            user={user}
            dashboardLink={dashboardLink}
            isRegisterMenuOpen={isRegisterMenuOpen}
            registerMenuRef={registerMenuRef}
            onLogout={logout}
            onToggleRegisterMenu={() =>
              setIsRegisterMenuOpen(!isRegisterMenuOpen)
            }
            onCloseRegisterMenu={() => setIsRegisterMenuOpen(false)}
          />
        </div>

        <div className="flex items-center gap-4" dir="ltr">
          <Link to="/" className="flex-shrink-0">
            <img src="/images/logo.png" alt="שיחות מהלב Logo" className="h-16" />
          </Link>
          {user && (
            <NotificationMenu
              notifications={notifications}
              unreadCount={unreadCount}
              isOpen={isNotificationMenuOpen}
              containerRef={notificationRef}
              onToggle={toggleNotificationMenu}
              onNotificationClick={handleNotificationClick}
              onClear={clearAllNotifications}
            />
          )}
        </div>
      </div>

      <MobileNavigation
        user={user}
        dashboardLink={dashboardLink}
        isOpen={isMobileMenuOpen}
        onLogout={logout}
        onClose={() => setIsMobileMenuOpen(false)}
      />
    </nav>
  );
}
