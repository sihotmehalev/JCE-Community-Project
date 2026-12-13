import type { ReactNode } from "react";

interface DialogProps {
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
}

export function Dialog({ isOpen, onClose, children }: DialogProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[999999] overflow-y-auto"
      style={{ isolation: "isolate" }}
    >
      <div
        className="fixed inset-0 bg-black/50 transition-opacity"
        onClick={onClose}
        style={{ position: "fixed", zIndex: -1 }}
      />

      <div className="relative min-h-screen flex items-center justify-center p-4 sm:p-6 md:p-10 lg:p-20">
        <div
          className="relative rounded-lg shadow-xl max-w-2xl w-full backdrop-blur-sm bg-orange-100/30"
          style={{
            position: "relative",
            zIndex: 999999,
          }}
        >
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 left-4 text-orange-600 hover:text-orange-800"
            aria-label="סגור"
          >
            ✕
          </button>

          {children}
        </div>
      </div>
    </div>
  );
}
