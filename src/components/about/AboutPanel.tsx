import type { ReactNode } from "react";

interface AboutPanelProps {
  children: ReactNode;
}

export default function AboutPanel({ children }: AboutPanelProps) {
  return (
    <div className="bg-orange-50/50 p-6 rounded-lg border border-orange-100 shadow-sm">
      {children}
    </div>
  );
}
