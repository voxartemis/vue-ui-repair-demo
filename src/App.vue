<script setup lang="ts">
import { computed, ref, watch } from "vue";
import LeadDialog from "./components/LeadDialog.vue";
import {
  freshLeads,
  money,
  statuses,
  storageKey,
  type Lead,
  type Mode,
  type Status,
  type StoragePort,
} from "./domain";
import * as repaired from "./repairs";
import * as legacy from "./legacy";
const queryParams = new URLSearchParams(location.search);
const mode = ref<Mode>(
  queryParams.get("mode") === "before" ? "before" : "after",
);
const view = ref<"inbox" | "repairs">(
  queryParams.get("view") === "repairs" ? "repairs" : "inbox",
);
const storage: StoragePort = {
  getItem: (key) => localStorage.getItem(key),
  setItem: (key, value) => localStorage.setItem(key, value),
  removeItem: (key) => localStorage.removeItem(key),
};
const strategy = computed(() => (mode.value === "after" ? repaired : legacy));
const leads = ref<Lead[]>(strategy.value.loadLeads(storage));
const query = ref("");
const status = ref("");
const selected = ref<Lead | null>(null);
const error = ref("");
const toast = ref("");
const expandedHelp = ref(false);
const visible = computed(() =>
  strategy.value.filterLeads(leads.value, query.value, status.value),
);
const counts = computed(() =>
  statuses.map((s) => leads.value.filter((l) => l.status === s).length),
);
const amount = computed(() =>
  leads.value
    .filter((l) => l.status !== "Закрыта")
    .reduce((n, l) => n + l.amount, 0),
);
const repairs = [
  {
    id: "filter",
    title: "Поиск + фильтр",
    type: "Логика",
    before: "Поиск игнорирует выбранный статус.",
    after: "Условия работают вместе; пустая выдача объясняется.",
    steps:
      "Выберите «Новая», введите «Маяк». До: 3 заявки разных статусов. После: только «Маяк Производство».",
    files: "src/repairs.ts · filterLeads",
    test: "filters intersect instead of replacing each other",
  },
  {
    id: "save",
    title: "Сохранение изменений",
    type: "Состояние",
    before: "После перезагрузки возвращается старый статус.",
    after: "Статус и комментарий восстанавливаются в этом браузере.",
    steps:
      "Откройте VL-1048, выберите «В работе», сохраните и обновите страницу. В режиме «После» статус сохранится.",
    files: "src/repairs.ts · loadLeads / persistLeads",
    test: "restores edits without accepting forged record data",
  },
  {
    id: "validation",
    title: "Закрытие заявки",
    type: "Формы",
    before: "Можно закрыть заявку с пустой причиной.",
    after: "Причина обязательна; ошибка не стирает введённый текст.",
    steps:
      "Откройте заявку, выберите «Закрыта» и сохраните без комментария. После исправления форма объяснит, что заполнить.",
    files: "src/repairs.ts · validateUpdate",
    test: "keeps dialog open for invalid closure and saves valid correction",
  },
  {
    id: "mobile",
    title: "Мобильный кабинет",
    type: "Адаптив",
    before: "Широкая таблица выходит за границы экрана.",
    after: "На узком экране заявки превращаются в читаемые карточки.",
    steps:
      "Сузьте окно до 390 px и переключите версию. После исправления все действия доступны без горизонтального скролла.",
    files: "src/style.css · mobile media query",
    test: "Ручная проверка в браузере на 390 и 320 px",
  },
];
watch([mode, view], () => {
  const url = new URL(location.href);
  url.searchParams.set("mode", mode.value);
  url.searchParams.set("view", view.value);
  history.replaceState(null, "", url);
});
watch(mode, () => {
  leads.value = strategy.value.loadLeads(storage);
  selected.value = null;
  error.value = "";
  toast.value = "";
});
function openLead(lead: Lead) {
  selected.value = lead;
  error.value = "";
  toast.value = "";
}
function saveLead(nextStatus: Status, note: string) {
  if (!selected.value) return;
  error.value = strategy.value.validateUpdate(nextStatus, note);
  if (error.value) return;
  const next = leads.value.map((lead) =>
    lead.id === selected.value!.id
      ? { ...lead, status: nextStatus, note: note.trim() }
      : lead,
  );
  if (!strategy.value.persistLeads(storage, next)) {
    error.value =
      "Браузер не разрешил сохранение. Изменения не применены. Разрешите хранилище и повторите.";
    return;
  }
  leads.value = next;
  selected.value = null;
  toast.value =
    mode.value === "after"
      ? "Изменения сохранены в этом браузере."
      : "Изменения применены. Обновите страницу, чтобы проверить сохранение.";
}
function reset() {
  try {
    storage.removeItem(storageKey);
    leads.value = freshLeads();
    query.value = "";
    status.value = "";
    selected.value = null;
    toast.value = "Исходные демонстрационные заявки восстановлены.";
  } catch {
    toast.value = "Не удалось очистить хранилище браузера.";
  }
}
function tryRepair(id: string) {
  view.value = "inbox";
  expandedHelp.value = true;
  if (id === "filter") {
    query.value = "Маяк";
    status.value = "Новая";
  }
  if (id === "save" || id === "validation") openLead(leads.value[0]!);
}
</script>
<template>
  <div class="app-shell" :class="mode">
    <aside class="sidebar">
      <a class="brand" href="?mode=after"
        ><span class="brand-mark">ϟ</span> ВОЛЬТ<span class="brand-caption"
          >WORKSPACE</span
        ></a
      >
      <div class="workspace-name">
        <span class="workspace-avatar">В</span>
        <div>
          <strong>Отдел продаж</strong><small>Демонстрационный кабинет</small>
        </div>
      </div>
      <p class="nav-label">РАБОЧЕЕ ПРОСТРАНСТВО</p>
      <nav aria-label="Разделы">
        <button :class="{ active: view === 'inbox' }" @click="view = 'inbox'">
          <span aria-hidden="true">▤</span> Заявки
          <span class="nav-count">8</span></button
        ><button
          :class="{ active: view === 'repairs' }"
          @click="view = 'repairs'"
        >
          <span aria-hidden="true">⌘</span> Разбор исправлений
          <span class="nav-count">4</span>
        </button>
      </nav>
      <div class="sidebar-bottom">
        <div class="stack-label">VUE 3 <span>/</span> TYPESCRIPT</div>
        <p>Один интерфейс.<br />Две версии поведения.</p>
        <a
          href="https://github.com/voxartemis/vue-ui-repair-demo"
          target="_blank"
          rel="noreferrer"
          >Исходники на GitHub</a
        >
      </div>
    </aside>
    <div class="main-area">
      <header class="topbar">
        <div class="breadcrumb">
          Портфолио <span>/</span> <strong>Interface Repair</strong>
        </div>
        <span class="demo-tag">DEMO PROJECT</span>
      </header>
      <main>
        <section class="intro">
          <div>
            <p class="eyebrow">FRONTEND REPAIR LAB</p>
            <h1>
              {{ view === "inbox" ? "Заявки под контролем" : "Что изменилось" }}
            </h1>
            <p class="subtitle">
              {{
                view === "inbox"
                  ? "Попробуйте рабочий кабинет — и сравните его с версией до исправлений."
                  : "Четыре дефекта. Воспроизводимые сценарии. Проверяемый результат."
              }}
            </p>
          </div>
          <button class="text-button" @click="reset">Сбросить демо</button>
        </section>
        <section class="version-bar" aria-label="Версия интерфейса">
          <div class="version-switch">
            <button
              :aria-pressed="mode === 'before'"
              :class="{ chosen: mode === 'before' }"
              @click="mode = 'before'"
            >
              До исправлений</button
            ><button
              :aria-pressed="mode === 'after'"
              :class="{ chosen: mode === 'after' }"
              @click="mode = 'after'"
            >
              <span aria-hidden="true">✓ </span>После исправлений
            </button>
          </div>
          <p>
            <span :class="['version-indicator', mode]"></span
            >{{
              mode === "after" ? "Исправленная версия" : "4 намеренных дефекта"
            }}
          </p>
          <button
            class="text-button help-button"
            :aria-expanded="expandedHelp"
            @click="expandedHelp = !expandedHelp"
          >
            Как проверить?
          </button>
        </section>
        <div v-if="expandedHelp" class="test-guide">
          <strong>Быстрый тест</strong>
          <p>
            Выберите статус «Новая» и найдите «Маяк»: после исправлений
            останется одна заявка. Откройте её, попробуйте закрыть без причины.
            Затем сохраните корректные изменения и обновите страницу.
          </p>
          <button class="text-button" @click="view = 'repairs'">
            Все сценарии проверки
          </button>
        </div>
        <p v-if="toast" class="toast" role="status">{{ toast }}</p>
        <template v-if="view === 'inbox'">
          <section class="metrics" aria-label="Сводка заявок">
            <article>
              <span>Новые заявки</span
              ><strong>{{ counts[0] }}<small>Ожидают ответа</small></strong>
              <div class="metric-line green"></div>
            </article>
            <article>
              <span>В работе</span
              ><strong>{{ counts[1] }}<small>На согласовании</small></strong>
              <div class="metric-line blue"></div>
            </article>
            <article>
              <span>Закрытые</span
              ><strong>{{ counts[2] }}<small>Завершены</small></strong>
              <div class="metric-line gray"></div>
            </article>
            <article class="pipeline">
              <span>Сумма открытых заявок</span
              ><strong>{{ money(amount) }}</strong
              ><small>Демонстрационные суммы</small>
            </article>
          </section>
          <section class="inbox-panel">
            <header class="panel-heading">
              <div>
                <h2>
                  Все заявки <span>{{ leads.length }}</span>
                </h2>
                <p>Запросы на оборудование из каталога</p>
              </div>
              <span class="local-label">Локальное демо</span>
            </header>
            <div class="filters">
              <label class="search-label"
                ><span aria-hidden="true">⌕</span
                ><input
                  v-model="query"
                  type="search"
                  aria-label="Поиск заявок"
                  placeholder="Компания, город или модель…" /></label
              ><select v-model="status" aria-label="Фильтр по статусу">
                <option value="">Все статусы</option>
                <option v-for="s in statuses" :key="s">{{ s }}</option></select
              ><button
                v-if="query || status"
                class="text-button"
                @click="
                  query = '';
                  status = '';
                "
              >
                Сбросить фильтры
              </button>
            </div>
            <div class="table-shell">
              <table>
                <thead>
                  <tr>
                    <th>Заявка / клиент</th>
                    <th>Оборудование</th>
                    <th>Сумма</th>
                    <th>Статус</th>
                    <th>Дата</th>
                    <th><span class="sr-only">Действия</span></th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="lead in visible" :key="lead.id">
                    <td data-label="Клиент">
                      <span class="lead-id">{{ lead.id }}</span
                      ><strong>{{ lead.company }}</strong
                      ><small>{{ lead.city }}</small>
                    </td>
                    <td data-label="Оборудование">
                      <strong class="product-name">{{ lead.product }}</strong
                      ><small>{{ lead.power }} кВт · в кожухе</small>
                    </td>
                    <td data-label="Сумма" class="amount">
                      {{ money(lead.amount) }}
                    </td>
                    <td data-label="Статус">
                      <span
                        class="status-pill"
                        :class="{
                          new: lead.status === 'Новая',
                          working: lead.status === 'В работе',
                          closed: lead.status === 'Закрыта',
                        }"
                        >{{ lead.status }}</span
                      >
                    </td>
                    <td data-label="Дата" class="date">{{ lead.date }}</td>
                    <td class="action-cell">
                      <button
                        class="row-button"
                        :aria-label="`Открыть заявку ${lead.id}`"
                        @click="openLead(lead)"
                      >
                        Открыть
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div v-if="visible.length === 0" class="empty-state">
              <span aria-hidden="true">⌕</span>
              <h3>Заявки не найдены</h3>
              <p>Попробуйте другой запрос или снимите фильтр по статусу.</p>
              <button
                class="button secondary"
                @click="
                  query = '';
                  status = '';
                "
              >
                Показать все заявки
              </button>
            </div>
            <footer class="table-footer">
              <span role="status"
                >Показано {{ visible.length }} из {{ leads.length }}</span
              ><span>Данные вымышлены</span>
            </footer>
          </section>
          <section class="repair-strip">
            <div>
              <span class="strip-icon" aria-hidden="true">⌘</span>
              <div>
                <h3>За интерфейсом — конкретные исправления</h3>
                <p>Логика фильтров, сохранение, валидация и адаптив.</p>
              </div>
            </div>
            <button class="button secondary" @click="view = 'repairs'">
              Посмотреть разбор
            </button>
          </section>
        </template>
        <section v-else class="repair-grid">
          <article
            v-for="repair in repairs"
            :key="repair.id"
            class="repair-card"
          >
            <span class="eyebrow">{{ repair.type }}</span>
            <h2>{{ repair.title }}</h2>
            <p class="before-copy"><b>До</b>{{ repair.before }}</p>
            <p class="after-copy"><b>После</b>{{ repair.after }}</p>
            <div class="scenario">
              <strong>Как воспроизвести</strong>
              <p>{{ repair.steps }}</p>
            </div>
            <code>{{ repair.files }}</code
            ><button class="button secondary" @click="tryRepair(repair.id)">
              Проверить в кабинете
            </button>
          </article>
        </section>
        <footer class="page-footer">
          <span
            >Учебный стенд с намеренными дефектами. Не клиентский проект.</span
          ><a
            href="https://volt-equipment-demo.noisy-otter-4759.chatgpt.site"
            target="_blank"
            rel="noreferrer"
            >Демо каталога</a
          >
        </footer>
      </main>
    </div>
    <LeadDialog
      v-if="selected"
      :key="selected.id"
      :lead="selected"
      :error="error"
      @close="selected = null"
      @save="saveLead"
    />
  </div>
</template>
