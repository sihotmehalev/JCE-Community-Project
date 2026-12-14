import { memo } from "react";

const OrDivider = memo(function OrDivider() {
  return (
    <div className="relative flex py-5 items-center">
      <div className="flex-grow border-t border-orange-200"></div>
      <span className="flex-shrink mx-4 text-orange-700 text-sm">או</span>
      <div className="flex-grow border-t border-orange-200"></div>
    </div>
  );
});

export default OrDivider;
