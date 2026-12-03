import {
  freshLeads,
  storageKey,
  statuses,
  textMatches,
  type Lead,
  type Status,
  type StoragePort,
} from "./domain";
export function filterLeads(
  leads: Lead[],
  query: string,
  status: string,
): Lead[] {
  return leads.filter(
    (lead) => textMatches(lead, query) && (!status || lead.status === status),
  );
}
export function validateUpdate(status: Status, note: string): string {
  if (!statuses.includes(status)) return "Выберите допустимый статус.";
  if (status === "Закрыта" && note.trim().length < 10)
    return "Укажите причину закрытия: минимум 10 символов.";
  if (note.length > 300) return "Сократите комментарий до 300 символов.";
  return "";
}
export function loadLeads(storage: StoragePort): Lead[] {
  const defaults = freshLeads();
  try {
    const parsed: unknown = JSON.parse(storage.getItem(storageKey) || "null");
    if (!Array.isArray(parsed)) return defaults;
    // Restore only editable properties of known records. Never trust stored objects.
    return defaults.map((lead) => {
      const saved = parsed.find(
        (item) => item && typeof item === "object" && item.id === lead.id,
      );
      if (
        !saved ||
        typeof saved.note !== "string" ||
        !statuses.includes(saved.status) ||
        validateUpdate(saved.status, saved.note)
      )
        return lead;
      return { ...lead, status: saved.status, note: saved.note };
    });
  } catch {
    return defaults;
  }
}
export function persistLeads(storage: StoragePort, leads: Lead[]): boolean {
  try {
    storage.setItem(
      storageKey,
      JSON.stringify(
        leads.map(({ id, status, note }) => ({ id, status, note })),
      ),
    );
    return true;
  } catch {
    return false;
  }
}
