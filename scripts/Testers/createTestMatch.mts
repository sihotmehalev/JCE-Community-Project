import { addDoc, collection, doc, serverTimestamp, setDoc } from "firebase/firestore";
import { withSeedFirestore } from "../withSeedFirestore.mts";

const volunteerId = process.argv[2];
if (!volunteerId) throw new Error("Pass the target volunteer UID as the first argument.");

await withSeedFirestore(async (db) => {
  const requesterId = `req_${Math.random().toString(36).substring(2, 10)}`;
  await setDoc(doc(db, "users", requesterId), {
    fullName: "דוד כהן",
    email: "test.requester@example.com",
    phone: "050-1234567",
    gender: "זכר",
    age: 25,
    reason: "חרדה חברתית ולחץ בעבודה",
    role: "requester",
    createdAt: serverTimestamp(),
  });
  console.log("✅ Created test requester:", requesterId);

  const matchRef = await addDoc(collection(db, "matches"), {
    volunteerId,
    requesterId,
    status: "pending",
    createdAt: serverTimestamp(),
    scheduledTime: "יום ראשון, 18:00",
  });
  console.log("✅ Created match:", matchRef.id);
});
