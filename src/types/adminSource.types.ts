import type { AdminSources } from "./admin.types";

export type SourceKey = keyof AdminSources;

export interface AdminSourceHandlers {
  onSource: <K extends SourceKey>(key: K, value: AdminSources[K]) => void;
  onReady: () => void;
  onError: (error: unknown) => void;
}
