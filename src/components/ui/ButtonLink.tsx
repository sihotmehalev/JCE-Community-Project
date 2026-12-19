import { Link, type LinkProps } from "react-router";
import { buttonClassName } from "../../utils/buttonStyles";
import type { ButtonVariant } from "../../types/ButtonVariant.type";

interface ButtonLinkProps extends LinkProps {
  variant?: ButtonVariant;
}

// Looks like Button, but is a real link (middle-click, open in a new tab).
export default function ButtonLink({
  variant = "default",
  className,
  ...props
}: ButtonLinkProps) {
  return (
    <Link
      {...props}
      className={`inline-block text-center ${buttonClassName(variant, className)}`}
    />
  );
}
