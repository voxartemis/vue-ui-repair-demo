import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { mount, type VueWrapper } from "@vue/test-utils";
import { nextTick } from "vue";
import App from "../src/App.vue";
let wrapper: VueWrapper;
const button = (text: string) =>
  wrapper.findAll("button").find((b) => b.text().includes(text))!;
beforeEach(() => {
  localStorage.clear();
  history.replaceState(null, "", "/?mode=after");
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
  wrapper = mount(App, { attachTo: document.body });
});
afterEach(() => {
  wrapper.unmount();
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});
describe("actual Vue component flows", () => {
  it("combines controls, explains empty results, and restores the list", async () => {
    await wrapper
      .get('select[aria-label="Фильтр по статусу"]')
      .setValue("Новая");
    await wrapper.get('input[type="search"]').setValue("Маяк");
    expect(wrapper.findAll("tbody tr")).toHaveLength(1);
    expect(wrapper.get("tbody").text()).toContain("Маяк Производство");
    await wrapper.get('input[type="search"]').setValue("No such client");
    expect(wrapper.find(".empty-state").exists()).toBe(true);
    await button("Показать все заявки").trigger("click");
    expect(wrapper.findAll("tbody tr")).toHaveLength(8);
  });
  it("keeps dialog open for invalid closure and saves valid correction", async () => {
    await wrapper.get('[aria-label="Открыть заявку VL-1048"]').trigger("click");
    await wrapper.get("#lead-status").setValue("Закрыта");
    await wrapper.get("form").trigger("submit");
    expect(wrapper.get('[role="alert"]').text()).toContain("10 символов");
    await wrapper
      .get("#lead-note")
      .setValue("Демонстрационная поставка согласована");
    await wrapper.get("form").trigger("submit");
    expect(wrapper.find("dialog").exists()).toBe(false);
    expect(wrapper.get("tbody tr").text()).toContain("Закрыта");
    wrapper.unmount();
    wrapper = mount(App, { attachTo: document.body });
    expect(wrapper.get("tbody tr").text()).toContain("Закрыта");
  });
  it("does not claim success or lose draft if persistence fails", async () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceeded");
    });
    await wrapper.get('[aria-label="Открыть заявку VL-1048"]').trigger("click");
    await wrapper.get("#lead-status").setValue("В работе");
    await wrapper.get("#lead-note").setValue("Мой черновик");
    await wrapper.get("form").trigger("submit");
    expect(wrapper.get('[role="alert"]').text()).toContain(
      "Изменения не применены",
    );
    expect(
      (wrapper.get("#lead-note").element as HTMLTextAreaElement).value,
    ).toBe("Мой черновик");
    expect(wrapper.get("tbody tr").text()).toContain("Новая");
  });
  it("isolates the broken sandbox and restores the repaired state on return", async () => {
    await wrapper.get('[aria-label="Открыть заявку VL-1048"]').trigger("click");
    await wrapper.get("#lead-status").setValue("В работе");
    await wrapper.get("form").trigger("submit");
    await button("До исправлений").trigger("click");
    await nextTick();
    expect(wrapper.get("tbody tr").text()).toContain("Новая");
    await wrapper
      .get('select[aria-label="Фильтр по статусу"]')
      .setValue("Новая");
    await wrapper.get('input[type="search"]').setValue("Маяк");
    expect(wrapper.findAll("tbody tr")).toHaveLength(3);
    await button("После исправлений").trigger("click");
    expect(wrapper.findAll("tbody tr")).toHaveLength(1);
    await button("Сбросить фильтры").trigger("click");
    expect(wrapper.get("tbody tr").text()).toContain("В работе");
  });
  it("resets saved changes and dismisses dialog without mutation", async () => {
    await wrapper.get('[aria-label="Открыть заявку VL-1048"]').trigger("click");
    await wrapper.get("#lead-status").setValue("Закрыта");
    await button("Отмена").trigger("click");
    expect(wrapper.find("dialog").exists()).toBe(false);
    expect(wrapper.get("tbody tr").text()).toContain("Новая");
    await button("Сбросить демо").trigger("click");
    expect(localStorage.length).toBe(0);
    expect(wrapper.findAll("tbody tr")).toHaveLength(8);
  });
});
