import type { ButtonHTMLAttributes } from "react";

type ButtonVariant = "default" | "outline" | "ghost" | "destructive" | "link";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: "sm";
}

export function Button({
  children,
  variant = "default",
  ...props
}: ButtonProps) {
  const baseClasses = "rounded px-4 py-2 transition-all duration-200";
  const getVariantClasses = (variant: ButtonVariant) => {
    if (variant === "outline")
      return "border-2 border-orange-600 text-orange-700 hover:bg-orange-600 hover:text-white";

    if (variant === "ghost")
      return "text-orange-700 hover:bg-orange-100 border-2 border-transparent";
    // default
    return "bg-orange-600 text-white hover:bg-orange-700 border-2 border-transparent";
  };
  const variantClasses = getVariantClasses(variant);

  return (
    <button
      {...props}
      className={`${baseClasses} ${variantClasses} ${props.className || ""}`}
    >
      {children}
    </button>
  );
}
