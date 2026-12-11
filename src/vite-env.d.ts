/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly REACT_APP_FIREBASE_API_KEY: string | undefined;
  readonly REACT_APP_FIREBASE_AUTH_DOMAIN: string | undefined;
  readonly REACT_APP_FIREBASE_PROJECT_ID: string | undefined;
  readonly REACT_APP_FIREBASE_STORAGE_BUCKET: string | undefined;
  readonly REACT_APP_FIREBASE_MESSAGING_SENDER_ID: string | undefined;
  readonly REACT_APP_FIREBASE_APP_ID: string | undefined;
  readonly REACT_APP_FIREBASE_MEASUREMENT_ID: string | undefined;
  readonly REACT_APP_GROQ_API_KEY: string | undefined;
  readonly REACT_APP_EMAILJS_PUBLIC_KEY: string | undefined;
  readonly REACT_APP_EMAILJS_SERVICE_ID: string | undefined;
  readonly REACT_APP_EMAILJS_TEMPLATE_ID_MATCH: string | undefined;
  readonly REACT_APP_EMAILJS_TEMPLATE_ID_DECLINE: string | undefined;
  readonly REACT_APP_USE_FIREBASE_EMULATORS: string | undefined;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
