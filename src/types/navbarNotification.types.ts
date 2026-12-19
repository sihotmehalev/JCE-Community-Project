import { Timestamp } from "firebase/firestore";

export interface NavbarNotification {
  id: string;
  read?: boolean;
  link?: string;
  message?: string;
  createdAt?: Timestamp;
}