<script setup lang="ts">
import { ref, watch, onMounted } from "vue";
import { statuses, money, type Lead, type Status } from "../domain";
const props = defineProps<{ lead: Lead; error: string }>();
const emit = defineEmits<{ close: []; save: [status: Status, note: string] }>();
const dialog = ref<HTMLDialogElement>();
const status = ref<Status>(props.lead.status);
const note = ref(props.lead.note);
watch(
  () => props.lead.id,
  () => {
    status.value = props.lead.status;
    note.value = props.lead.note;
  },
);
onMounted(() => dialog.value?.showModal());
</script>
<template>
  <dialog
    ref="dialog"
    class="lead-dialog"
    aria-labelledby="dialog-title"
    @close="emit('close')"
    @click="
      (event) => {
        if (event.target === dialog) dialog?.close();
      }
    "
  >
    <header class="dialog-header">
      <span class="eyebrow">{{ lead.id }} / ЗАЯВКА</span
      ><button
        class="icon-button"
        aria-label="Закрыть карточку"
        @click="dialog?.close()"
      >
        ×
      </button>
    </header>
    <h2 id="dialog-title">{{ lead.company }}</h2>
    <p class="muted">{{ lead.city }} · {{ lead.person }}</p>
    <div class="product-summary">
      <div>
        <span class="eyebrow">ОБОРУДОВАНИЕ</span>
        <h3>{{ lead.product }}</h3>
        <span>{{ lead.power }} кВт · в кожухе</span>
      </div>
      <strong>{{ money(lead.amount) }}</strong>
    </div>
    <form novalidate @submit.prevent="emit('save', status, note)">
      <label for="lead-status">Статус заявки</label
      ><select id="lead-status" v-model="status">
        <option v-for="s in statuses" :key="s">{{ s }}</option>
      </select>
      <label for="lead-note"
        >Комментарий менеджера
        <span class="muted">{{
          status === "Закрыта" ? "· обязателен" : "· необязательно"
        }}</span></label
      >
      <textarea
        id="lead-note"
        v-model="note"
        rows="4"
        maxlength="300"
        placeholder="Например: согласовали комплектацию и срок поставки"
        :aria-invalid="!!error"
        :aria-describedby="error ? 'form-error note-help' : 'note-help'"
      ></textarea>
      <p id="note-help" class="field-help">
        При закрытии — причина от 10 символов. Только вымышленные данные.
      </p>
      <p v-if="error" id="form-error" role="alert" class="error">{{ error }}</p>
      <footer class="dialog-footer">
        <button type="button" class="button secondary" @click="dialog?.close()">
          Отмена</button
        ><button class="button primary" type="submit">
          Сохранить изменения
        </button>
      </footer>
    </form>
  </dialog>
</template>
