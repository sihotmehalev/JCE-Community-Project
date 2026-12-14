import { stdin, stdout } from "node:process";
import { createInterface } from "node:readline/promises";
import { deleteApp, initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { connectFirestoreEmulator, getFirestore, terminate, type Firestore } from "firebase/firestore";

function askHidden(question: string): Promise<string> {
  stdout.write(question);
  stdin.setRawMode(true);
  stdin.setEncoding("utf8");
  stdin.resume();
  let value = "";
  return new Promise((resolve, reject) => {
    const finish = (result: () => void) => {
      stdin.off("data", onData);
      stdin.setRawMode(false);
      stdin.pause();
      stdout.write("\n");
      result();
    };
    const onData = (chunk: string) => {
      for (const char of chunk) {
        if (char === "\r" || char === "\n") return finish(() => resolve(value));
        if (char === "\u0003") return finish(() => reject(new Error("Cancelled.")));
        value = char === "\u007f" || char === "\b" ? value.slice(0, -1) : value + char;
      }
    };
    stdin.on("data", onData);
  });
}

async function askCredentials(): Promise<{ email: string; password: string }> {
  const { SEED_EMAIL, SEED_PASSWORD } = process.env;
  if (SEED_EMAIL && SEED_PASSWORD) return { email: SEED_EMAIL, password: SEED_PASSWORD };
  if (!stdin.isTTY) throw new Error("Set SEED_EMAIL and SEED_PASSWORD, or run this in a terminal.");

  const prompt = createInterface({ input: stdin, output: stdout });
  const email = SEED_EMAIL ?? (await prompt.question("Email: "));
  prompt.close();
  return { email: email.trim(), password: SEED_PASSWORD ?? (await askHidden("Password: ")) };
}

export async function withSeedFirestore(write: (db: Firestore) => Promise<void>) {
  const projectId = process.env.REACT_APP_FIREBASE_PROJECT_ID;
  const useEmulators = process.env.REACT_APP_USE_FIREBASE_EMULATORS === "true";
  if (!projectId || (!projectId.endsWith("-dev") && !useEmulators)) {
    throw new Error(`Refusing to write to "${projectId ?? ""}": select a "-dev" project or the emulators.`);
  }
  const app = initializeApp({
    apiKey: process.env.REACT_APP_FIREBASE_API_KEY,
    authDomain: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN,
    projectId,
    appId: process.env.REACT_APP_FIREBASE_APP_ID,
  });
  const auth = getAuth(app);
  const db = getFirestore(app);
  try {
    if (useEmulators) {
      connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
      connectFirestoreEmulator(db, "127.0.0.1", 8080);
    }
    console.log(`Project: ${projectId}${useEmulators ? " (emulators)" : ""}`);
    const { email, password } = await askCredentials();
    await signInWithEmailAndPassword(auth, email, password);
    await write(db);
    await signOut(auth);
  } finally {
    await terminate(db);
    await deleteApp(app);
  }
}
