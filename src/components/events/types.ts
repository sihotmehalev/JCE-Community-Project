export interface TimestampLike {
  toDate(): Date;
}

// Firestore returns a Timestamp; the slider and the events page pass it on as it is.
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
