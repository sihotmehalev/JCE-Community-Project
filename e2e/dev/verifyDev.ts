import { loadEnv } from "vite";

export const env = loadEnv("development", process.cwd(), ["REACT_APP_", "DEV_E2E_"]);
const projectId = "sihotmehalev-dev";
export const authDomain = `${projectId}.firebaseapp.com`;
export const firebaseOptions = {
  projectId,
  authDomain,
  apiKey: env.REACT_APP_FIREBASE_API_KEY,
  appId: env.REACT_APP_FIREBASE_APP_ID,
};

export default async function verifyDev(): Promise<void> {
  if (
    env.REACT_APP_FIREBASE_PROJECT_ID !== projectId ||
    env.REACT_APP_USE_FIREBASE_EMULATORS === "true" ||
    process.env.FIREBASE_AUTH_EMULATOR_HOST ||
    process.env.FIRESTORE_EMULATOR_HOST
  ) {
    throw new Error(`Dev E2E requires ${projectId} with both emulators off.`);
  }
  if (!firebaseOptions.apiKey || !firebaseOptions.appId) {
    throw new Error("Missing Firebase Dev web app settings.");
  }
  if (env.REACT_APP_FIREBASE_AUTH_DOMAIN === "your_project.firebaseapp.com") {
    console.warn(`Dev test server uses ${authDomain}. Replace the placeholder before testing Google.`);
  } else if (env.REACT_APP_FIREBASE_AUTH_DOMAIN !== authDomain) {
    throw new Error(`Unexpected Firebase auth domain. Expected ${authDomain}.`);
  }

  // Firebase Auth chooses its project by API key, independently of Firestore's projectId.
  const url = new URL("https://identitytoolkit.googleapis.com/v1/projects");
  url.searchParams.set("key", firebaseOptions.apiKey);
  const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw new Error(`Firebase Auth project check failed: HTTP ${response.status}`);
  const config: { projectId?: string; authorizedDomains?: string[] } = await response.json();
  const sender = env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID;
  if (!sender || config.projectId !== sender || firebaseOptions.appId.split(":")[1] !== sender ||
      !config.authorizedDomains?.includes(authDomain) || !config.authorizedDomains.includes("localhost")) {
    throw new Error(`Firebase Auth does not match ${projectId} or localhost is not authorized.`);
  }
}
