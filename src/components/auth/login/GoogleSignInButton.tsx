
import { memo } from "react";

import { GoogleIcon } from "../../ui/GoogleIcon";

interface GoogleSignInButtonProps {
  disabled: boolean;
  onSignIn: () => void;
}

const GoogleSignInButton = memo(function GoogleSignInButton({
  disabled,
  onSignIn,
}: GoogleSignInButtonProps) {
  return (
    <div className="max-w-[300px] mx-auto">
      <button
        type="button"
        onClick={() => onSignIn()}
        disabled={disabled}
        className="w-full flex items-center justify-center px-4 py-3 rounded-lg font-medium text-gray-700 bg-white border-2 border-gray-300 hover:bg-gray-100 focus:ring-2 focus:ring-gray-400/50 focus:ring-offset-2 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <GoogleIcon className="w-5 h-5 ml-1" />
        התחבר עם גוגל
      </button>
    </div>
  );
});
export default GoogleSignInButton;
