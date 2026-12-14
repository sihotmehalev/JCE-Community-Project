import type { ComponentPropsWithoutRef } from "react";

export default function Card({ children, ...props }: ComponentPropsWithoutRef<"div">) {
  return (
    <div
      {...props}
      className={`bg-white/95 backdrop-blur-sm rounded-2xl shadow-custom-card border border-orange-100 ${props.className || ""}`}
    >
      {children}
    </div>
  );
}
