import type { ComponentProps } from "react";
import { createPortal } from "react-dom";
import CustomAlert from "./CustomAlert";

// Rendered on <body>: inside a transformed or blurred ancestor, the fixed overlay
// would only cover that ancestor instead of the whole screen.
export default function PortalAlert(props: ComponentProps<typeof CustomAlert>) {
  return createPortal(<CustomAlert {...props} />, document.body);
}
