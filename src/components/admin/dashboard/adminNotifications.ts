import emailjs from "emailjs-com";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "../../../config/firebaseConfig";

export async function createNotification(userId: string, message: string, link: string) {
  try {
    if (!userId) throw new Error("A notification requires a user id");
    await addDoc(collection(db, "notifications"), {
      userId, message, link, createdAt: serverTimestamp(), read: false,
    });
  } catch (error) {
    console.error("Error creating notification:", error);
  }
}

async function sendMatchEmail(templateId: string | undefined, userName: string, matchedUserName: string, userEmail: string) {
  try {
    const serviceId = import.meta.env.REACT_APP_EMAILJS_SERVICE_ID;
    const publicKey = import.meta.env.REACT_APP_EMAILJS_PUBLIC_KEY;
    if (!serviceId || !templateId || !publicKey) throw new Error("EmailJS is not configured");
    await emailjs.send(
      serviceId,
      templateId,
      { userName, matchedUserName, userEmail },
      publicKey,
    );
  } catch (error) {
    console.error("Failed to send match email:", error);
  }
}

export function sendMatchConfirmationEmail(userName: string, matchedUserName: string, userEmail: string) {
  void sendMatchEmail(import.meta.env.REACT_APP_EMAILJS_TEMPLATE_ID_MATCH, userName, matchedUserName, userEmail);
}

export function sendMatchDeclineEmail(userName: string, matchedUserName: string, userEmail: string) {
  void sendMatchEmail(import.meta.env.REACT_APP_EMAILJS_TEMPLATE_ID_DECLINE, userName, matchedUserName, userEmail);
}
