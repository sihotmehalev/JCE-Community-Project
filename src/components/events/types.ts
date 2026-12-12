export interface TimestampLike {
  toDate(): Date;
}

// Firestore returns a Timestamp; EventsPage converts it to a Date before rendering.
export type EventTime = TimestampLike | Date | string | number | null | undefined;

// Fields as written by the admin event forms (AdminAddEvent / AdminEventList).
export interface CommunityEvent {
  id: string;
  name?: string;
  description?: string;
  image?: string;
  location?: string;
  mail?: string;
  Contact_info?: string;
  phoneNumber?: string;
  phone?: string;
  status?: string;
  scheduled_time?: EventTime;
  interestedUsers?: string[];
}
