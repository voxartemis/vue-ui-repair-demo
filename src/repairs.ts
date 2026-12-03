// Intentionally defective baseline, retained only for an explicitly labelled demo.
import {
  freshLeads,
  textMatches,
  type Lead,
  type Status,
  type StoragePort,
} from "./domain";
export function filterLeads(leads: Lead[], query: string, status: string) {
  // BUG: entering a query silently discards the status filter.
  return leads.filter((lead) =>
    query.trim() ? textMatches(lead, query) : !status || lead.status === status,
  );
}
export function validateUpdate(_status: Status, _note: string): string {
  return "";
}
export function loadLeads(_storage: StoragePort): Lead[] {
  return freshLeads();
}
export function persistLeads(_storage: StoragePort, _leads: Lead[]): boolean {
  return true;
}
