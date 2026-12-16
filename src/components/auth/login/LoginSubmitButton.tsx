interface LoginSubmitButtonProps {
  loading: boolean;
}

export default function LoginSubmitButton({ loading }: LoginSubmitButtonProps) {
  return (
    <div className="max-w-[300px] mx-auto pt-2">
      <button
        type="submit"
        disabled={loading}
        className="w-full px-4 py-3 rounded-lg font-medium text-white shadow-lg bg-gradient-to-r from-orange-400 via-orange-500 to-orange-600 hover:from-orange-500 hover:via-orange-600 hover:to-orange-700 focus:ring-2 focus:ring-orange-400/50 focus:ring-offset-2 transform hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {loading ? "מתחבר..." : "התחבר"}
      </button>
    </div>
  );
}
