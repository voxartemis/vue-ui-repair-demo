import { describe, it, expect, beforeEach, vi } from "vitest";
import { freshLeads, storageKey, type StoragePort } from "../src/domain";
import * as fixed from "../src/repairs";
import * as legacy from "../src/legacy";

describe("repair regression cases", () => {
  beforeEach(() => localStorage.clear());
  it("filters intersect instead of replacing each other", () => {
    expect(legacy.filterLeads(freshLeads(), "Маяк", "Новая")).toHaveLength(3);
    expect(
      fixed.filterLeads(freshLeads(), "Маяк", "Новая").map((l) => l.id),
    ).toEqual(["VL-1042"]);
  });
  it("normalizes whitespace and case and returns a real empty result", () => {
    expect(
      fixed.filterLeads(freshLeads(), "  мАяК ", "Закрыта").map((l) => l.id),
    ).toEqual(["VL-1044"]);
    expect(fixed.filterLeads(freshLeads(), "not-present", "")).toEqual([]);
    expect(fixed.filterLeads(freshLeads(), " ", "")).toHaveLength(8);
  });
  it("rejects closure without a meaningful reason but permits work in progress", () => {
    expect(legacy.validateUpdate("Закрыта", "")).toBe("");
    for (const note of ["", "          ", "коротко"])
      expect(fixed.validateUpdate("Закрыта", note)).not.toBe("");
    expect(fixed.validateUpdate("В работе", "")).toBe("");
    expect(fixed.validateUpdate("Закрыта", "Клиент согласовал поставку")).toBe(
      "",
    );
    expect(fixed.validateUpdate("Новая", "x".repeat(301))).not.toBe("");
  });
  it("restores edits without accepting forged record data", () => {
    const leads = freshLeads();
    leads[0]!.status = "В работе";
    leads[0]!.note = "Согласование";
    leads[0]!.amount = 1;
    expect(fixed.persistLeads(localStorage, leads)).toBe(true);
    const restored = fixed.loadLeads(localStorage);
    expect(restored[0]!.status).toBe("В работе");
    expect(restored[0]!.note).toBe("Согласование");
    expect(restored[0]!.amount).toBe(1480000);
    expect(legacy.loadLeads(localStorage)[0]!.status).toBe("Новая");
  });
  it("recovers from malformed storage and ignores invalid statuses and reasons", () => {
    for (const payload of [
      "{broken",
      "null",
      "{}",
      JSON.stringify([{ id: "VL-1048", status: "invalid", note: "" }]),
      JSON.stringify([{ id: "VL-1048", status: "Закрыта", note: "" }]),
    ]) {
      localStorage.setItem(storageKey, payload);
      expect(fixed.loadLeads(localStorage)).toEqual(freshLeads());
    }
  });
  it("reports blocked storage without throwing", () => {
    const blocked: StoragePort = {
      getItem: vi.fn(() => {
        throw new Error("Denied");
      }),
      setItem: vi.fn(() => {
        throw new Error("Quota");
      }),
      removeItem: vi.fn(),
    };
    expect(fixed.loadLeads(blocked)).toEqual(freshLeads());
    expect(fixed.persistLeads(blocked, freshLeads())).toBe(false);
  });
});
