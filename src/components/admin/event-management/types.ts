export interface AdminEventFormValues {
  name: string;
  description: string;
  location: string;
  Contact_info: string;
  mail: string;
  scheduled_time: string;
  image: string;
}

export type AdminEventField = keyof AdminEventFormValues;
export type AdminEventValidationErrors = Partial<Record<AdminEventField, string>>;

export interface AdminEventAlert {
  message: string;
  type: "success" | "error";
}
