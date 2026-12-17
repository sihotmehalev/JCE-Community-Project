import type { ButtonHTMLAttributes } from "react";
import { buttonClassName, type ButtonVariant } from "../../utils/buttonStyles";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: "sm";
}

export default function Button({
  children,
  variant = "default",
  ...props
}: ButtonProps) {
  return (
    <button {...props} className={buttonClassName(variant, props.className)}>
      {children}
    </button>
  );
}
