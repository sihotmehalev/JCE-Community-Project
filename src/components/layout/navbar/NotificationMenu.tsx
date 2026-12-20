import type { RefObject } from "react";
import type { NavbarNotification } from "../../../types/navbarNotification.types";
import { Bell } from "lucide-react";

interface NotificationMenuProps {
  notifications: NavbarNotification[];
  unreadCount: number;
  isOpen: boolean;
  containerRef: RefObject<HTMLDivElement | null>;
  onToggle: () => void;
  onNotificationClick: (link: string | undefined) => void;
  onClear: () => Promise<void>;
}

export default function NotificationMenu({
  notifications,
  unreadCount,
  isOpen,
  containerRef,
  onToggle,
  onNotificationClick,
  onClear,
}: NotificationMenuProps) {
  return (
    <div className="relative" ref={containerRef}>
      <button
        onClick={onToggle}
        aria-label="התראות"
        aria-expanded={isOpen}
        className="text-orange-600 hover:text-orange-700 focus:outline-none"
      >
        <Bell className="h-6 w-6" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full text-xs w-4 h-4 flex items-center justify-center">
            {unreadCount}
          </span>
        )}
      </button>
      {isOpen && (
        <div className="absolute left-0 mt-2 bg-white shadow-lg rounded-md p-2 z-[9999] w-60 max-h-80 overflow-y-auto flex flex-col">
          {notifications.length === 0 ? (
            <div className="text-center text-gray-500 py-4">אין התראות</div>
          ) : (
            <>
              <div className="flex-grow overflow-y-auto">
                {notifications.map((notification) => (
                  <div
                    key={notification.id}
                    onClick={() =>
                      onNotificationClick(notification.link)
                    }
                    className="block py-2 px-3 hover:bg-gray-100 rounded-md cursor-pointer"
                  >
                    <p className="text-sm">{notification.message}</p>
                    <p className="text-xs text-gray-400">
                      {notification.createdAt?.toDate()
                        ? new Date(
                            notification.createdAt.toDate(),
                          ).toLocaleString("he-IL")
                        : ""}
                    </p>
                  </div>
                ))}
              </div>
              <div className="border-t border-gray-200 mt-2 pt-2">
                <div
                  onClick={() => void onClear()}
                  className="text-center text-red-500 hover:bg-red-50 rounded-md py-1 text-sm cursor-pointer"
                >
                  נקה הכל
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
