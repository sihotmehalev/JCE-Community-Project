import { buttonClassName } from "../../utils/buttonStyles";

import type { ButtonVariant } from "../../types/ButtonVariant.type";
import type { ButtonHTMLAttributes } from "react";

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
