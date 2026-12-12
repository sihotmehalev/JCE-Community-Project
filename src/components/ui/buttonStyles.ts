export type ButtonVariant = "default" | "outline" | "ghost" | "destructive" | "link" | "unstyled";

const BASE_CLASSES = "rounded px-4 py-2 transition-all duration-200";

const VARIANT_CLASSES: Partial<Record<ButtonVariant, string>> = {
  outline:
    "border-2 border-orange-600 text-orange-700 hover:bg-orange-600 hover:text-white",
  ghost: "text-orange-700 hover:bg-orange-100 border-2 border-transparent",
};

const DEFAULT_VARIANT_CLASSES =
  "bg-orange-600 text-white hover:bg-orange-700 border-2 border-transparent";

// Shared by Button and ButtonLink so a link can look exactly like a button.
export function buttonClassName(variant: ButtonVariant, className = ""): string {
  if (variant === "unstyled") return className;
  const variantClasses = VARIANT_CLASSES[variant] ?? DEFAULT_VARIANT_CLASSES;
  return `${BASE_CLASSES} ${variantClasses} ${className}`;
}
