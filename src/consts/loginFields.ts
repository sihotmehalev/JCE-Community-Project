export const LOGIN_FIELDS = {
  email: "email",
  password: "password",
} as const;

export const INPUT_CLASS_NAME =
  "w-full px-4 py-3 border-2 border-orange-200 rounded-lg focus:border-orange-400 focus:ring-2 focus:ring-orange-400/20 outline-none text-sm transition-all duration-200 bg-white/70 backdrop-blur-sm hover:border-orange-300";

// The inputs are uncontrolled, so values are read from the form only when needed.
export const readFormField = (form: HTMLFormElement, name: string): string => {
  const value = new FormData(form).get(name);
  return typeof value === "string" ? value : "";
};
