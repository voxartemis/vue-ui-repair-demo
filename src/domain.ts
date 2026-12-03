export const statuses = ["Новая", "В работе", "Закрыта"] as const;
export type Status = (typeof statuses)[number];
export type Mode = "before" | "after";
export interface Lead {
  id: string;
  company: string;
  person: string;
  city: string;
  product: string;
  power: number;
  amount: number;
  status: Status;
  date: string;
  note: string;
}
export const seed: Lead[] = [
  {
    id: "VL-1048",
    company: "Северный склад",
    person: "Алексей · демо",
    city: "Екатеринбург",
    product: "ВОЛЬТ D100",
    power: 100,
    amount: 1480000,
    status: "Новая",
    date: "03.12.2026",
    note: "",
  },
  {
    id: "VL-1047",
    company: "Маяк Строй",
    person: "Мария · демо",
    city: "Казань",
    product: "ВОЛЬТ D200",
    power: 200,
    amount: 2690000,
    status: "В работе",
    date: "03.12.2026",
    note: "",
  },
  {
    id: "VL-1046",
    company: "Лесная база",
    person: "Дмитрий · демо",
    city: "Пермь",
    product: "ВОЛЬТ D50",
    power: 50,
    amount: 890000,
    status: "Новая",
    date: "02.12.2026",
    note: "",
  },
  {
    id: "VL-1045",
    company: "Контур Логистик",
    person: "Алексей · демо",
    city: "Тюмень",
    product: "ВОЛЬТ D150",
    power: 150,
    amount: 1990000,
    status: "В работе",
    date: "02.12.2026",
    note: "",
  },
  {
    id: "VL-1044",
    company: "Маяк Агро",
    person: "Дмитрий · демо",
    city: "Уфа",
    product: "ВОЛЬТ D100",
    power: 100,
    amount: 1480000,
    status: "Закрыта",
    date: "01.12.2026",
    note: "Демонстрационная поставка согласована.",
  },
  {
    id: "VL-1043",
    company: "Горизонт",
    person: "Мария · демо",
    city: "Пенза",
    product: "ВОЛЬТ D20",
    power: 20,
    amount: 490000,
    status: "Новая",
    date: "01.12.2026",
    note: "",
  },
  {
    id: "VL-1042",
    company: "Маяк Производство",
    person: "Алексей · демо",
    city: "Самара",
    product: "ВОЛЬТ D300",
    power: 300,
    amount: 3790000,
    status: "Новая",
    date: "30.11.2026",
    note: "",
  },
  {
    id: "VL-1041",
    company: "Точка Опоры",
    person: "Мария · демо",
    city: "Челябинск",
    product: "ВОЛЬТ D50",
    power: 50,
    amount: 890000,
    status: "Закрыта",
    date: "30.11.2026",
    note: "Демонстрационная заявка завершена.",
  },
];
export const freshLeads = () => seed.map((lead) => ({ ...lead }));
export const storageKey = "volt-repair:v1:leads";
export interface StoragePort {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}
export const textMatches = (lead: Lead, query: string) =>
  [lead.id, lead.company, lead.city, lead.product]
    .join(" ")
    .toLocaleLowerCase("ru")
    .includes(query.trim().toLocaleLowerCase("ru"));
export const money = (value: number) =>
  new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "RUB",
    maximumFractionDigits: 0,
  }).format(value);
