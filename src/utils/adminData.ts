import { Timestamp, type QueryDocumentSnapshot } from "firebase/firestore";
import type { AdminCustomField, AdminFormConfig, AdminPerson, AdminRecord, PersonRole } from "../types/admin.types";

const text = (value: unknown): string => typeof value === "string" ? value : "";
const timestamp = (value: unknown): Timestamp | undefined =>
  value instanceof Timestamp ? value : undefined;
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export function readPerson(snapshot: QueryDocumentSnapshot, role: PersonRole): AdminPerson {
  const data: Record<string, unknown> = snapshot.data();
  const lastActivity = timestamp(data.lastActivity || data.lastLogin || data.createdAt);
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const recentlyActive = !!lastActivity && lastActivity.toDate() >= thirtyDaysAgo;
  let derivedDisplayStatus = "לא פעיל";
  if (role === "requester") {
    if (data.agree1 && data.agree2 && data.agree3 && recentlyActive) derivedDisplayStatus = "פעיל";
  } else if (data.approved === "true") {
    if (recentlyActive) derivedDisplayStatus = "פעיל";
  } else if (data.approved === "pending") {
    derivedDisplayStatus = "ממתין לאישור";
  } else if (data.approved === "declined") {
    derivedDisplayStatus = "נדחה";
  }

  return {
    ...data,
    id: snapshot.id,
    role,
    fullName: text(data.fullName),
    email: text(data.email),
    age: typeof data.age === "number" || typeof data.age === "string" ? data.age : undefined,
    gender: text(data.gender),
    profession: text(data.profession),
    maritalStatus: text(data.maritalStatus),
    personal: !!data.personal,
    approved: text(data.approved),
    activeMatchId: text(data.activeMatchId) || undefined,
    activeMatchIds: Array.isArray(data.activeMatchIds)
      ? data.activeMatchIds.filter((id): id is string => typeof id === "string")
      : [],
    conversationsWithAdminId: text(data.conversationsWithAdminId) || undefined,
    createdAt: timestamp(data.createdAt),
    lastActivity,
    derivedDisplayStatus,
  };
}

export function readAdminRecord(snapshot: QueryDocumentSnapshot): AdminRecord {
  const data: Record<string, unknown> = snapshot.data();
  return {
    ...data,
    id: snapshot.id,
    requesterId: text(data.requesterId) || undefined,
    volunteerId: text(data.volunteerId) || undefined,
  };
}

export function readFormConfig(data: Record<string, unknown> = {}): AdminFormConfig {
  const customFields: AdminCustomField[] = [];
  if (Array.isArray(data.customFields)) {
    for (const field of data.customFields) {
      if (
        !isRecord(field) ||
        typeof field.name !== "string" || typeof field.label !== "string" ||
        typeof field.type !== "string"
      ) {
        throw new Error("Invalid admin custom field configuration");
      }
      customFields.push({
        ...field,
        name: field.name,
        label: field.label,
        type: field.type,
        required: !!field.required,
        shareWithPartner: !!field.shareWithPartner,
      });
    }
  }
  // Keep editor-specific properties and raw option strings intact when saving a config.
  return { ...data, hideNoteField: !!data.hideNoteField, customFields };
}
