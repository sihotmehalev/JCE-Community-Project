import { getFirestore } from "firebase-admin/firestore";
import { maintenanceApp } from "./maintenanceApp.mts";

const db = getFirestore(maintenanceApp);

async function migrateRequesterApprovedStatus() {
  console.log('Starting migration for requester approved status...');

  try {
    const requestersRef = db.collection('Users').doc('Info').collection('Requesters');
    const snapshot = await requestersRef.get();

    if (snapshot.empty) {
      console.log('No requester documents found to update.');
      return;
    }

    const batch = db.batch();
    let updateCount = 0;

    snapshot.forEach(doc => {
      const data = doc.data();
      // Only update if 'approved' field is not already "true" or is missing
      if (data.approved !== "true") {
        batch.update(doc.ref, { approved: "true" });
        updateCount++;
      }
    });

    if (updateCount > 0) {
      await batch.commit();
      console.log(`Successfully updated ${updateCount} requester(s) to approved: "true".`);
    } else {
      console.log('No requesters needed an update.');
    }

  } catch (error) {
    throw new Error("Error migrating requester approval status", { cause: error });
  } finally {
    console.log('Migration script finished.');
  }
}

await migrateRequesterApprovedStatus();