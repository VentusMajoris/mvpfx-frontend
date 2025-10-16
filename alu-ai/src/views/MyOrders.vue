<template>
  <section class="space-y-8">
    <!-- 1) Балансы -->
    <div>
      <div class="mb-3 flex items-center justify-between">
        <h2 class="text-xl font-semibold">Мои счета</h2>
        <button class="px-3 py-1 rounded bg-zinc-100 hover:bg-zinc-200 cursor-pointer"
                @click="fetchAccounts" :disabled="accLoading">Обновить</button>
      </div>

      <div class="bg-white rounded-xl shadow overflow-hidden">
        <table class="min-w-full text-sm">
            <thead class="bg-zinc-50">
            <tr>
                <th class="px-3 py-2 text-left">Account ID</th>
                <th class="px-3 py-2 text-left">IBAN</th>
                <th class="px-3 py-2 text-left">Валюта</th>
                <th class="px-3 py-2 text-right">Баланс</th>
            </tr>
            </thead>
            <tbody>
            <tr v-if="accLoading">
                <td colspan="4" class="px-3 py-6 text-center text-zinc-500">Загрузка…</td>
            </tr>
            <tr v-else-if="myAccounts.length === 0">
                <td colspan="4" class="px-3 py-6 text-center text-zinc-500">Счетов нет</td>
            </tr>
            <tr v-else v-for="a in myAccounts" :key="a.id" class="border-t">
                <td class="px-3 py-2 font-mono">#{{ a.id }}</td>
                <td class="px-3 py-2 font-mono text-xs">{{ a.iban ?? '—' }}</td>
                <td class="px-3 py-2">{{ flag(a.currency) }} {{ a.currency }}</td>
                <td class="px-3 py-2 text-right">
                {{ fmtMoney(a.balance, a.currency) }} {{ a.currency }}
                </td>
            </tr>
            </tbody>
        </table>
      </div>
      <p class="text-xs text-zinc-500 mt-2">
        Балансы и суммы отображаются в основных единицах (с двумя знаками после запятой).
      </p>
    </div>

    <!-- 2) Создание перевода -->
    <div>
      <h2 class="text-xl font-semibold mb-3">Создать перевод</h2>

      <div class="bg-white rounded-xl shadow p-4 space-y-4">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label class="block text-sm text-zinc-600 mb-1">Счет списания</label>
            <select v-model="form.from_account" class="w-full border rounded px-3 py-2 cursor-pointer">
              <option disabled value="">— выберите счет —</option>
              <option v-for="a in myAccounts" :key="a.id" :value="String(a.id)">
                #{{ a.id }} · {{ a.currency }} · {{ a.balance }}
              </option>
            </select>
          </div>

          <div>
            <label class="block text-sm text-zinc-600 mb-1">Счет получателя (ID или IBAN)</label>
            <input v-model.trim="form.to_account" class="w-full border rounded px-3 py-2" placeholder="Напр., 42 или KZ..IBAN" />
          </div>

        <div>
        <label class="block text-sm text-zinc-600 mb-1">Сумма списания (amount_from)</label>
        <input v-model.trim="amountFromMajor" type="text" inputmode="decimal"
                class="w-full border rounded px-3 py-2"
                placeholder="напр., 1234,56"
                @input="onAmountFromMajorInput" />
        </div>

        <div>
        <label class="block text-sm text-zinc-600 mb-1">Сумма зачисления (amount_to)</label>
        <input v-model.trim="amountToMajor" type="text" inputmode="decimal"
                class="w-full border rounded px-3 py-2"
                placeholder="напр., 789,00"
                @input="onAmountToMajorInput" />
        </div>
        </div>

        <!-- Превью курса -->
        <div class="rounded-md border p-3 bg-zinc-50" v-if="preview">
          <div class="text-sm text-zinc-700">
            Курс: 1 {{ preview.currency_from }} → {{ preview.rate }} {{ preview.currency_to }}
            <span class="ml-3 text-zinc-500">Обновлён: {{ fmtDate(preview.rate_last_updated) }}</span>
          </div>
<div class="text-sm text-zinc-700">
  Комиссия: {{ fmtMoney(preview.fee_in_from, preview.currency_from) }} {{ preview.currency_from }}
</div>
        </div>
        <p v-if="previewError" class="text-sm text-red-600">{{ previewError }}</p>

        <div class="flex items-center gap-2">
          <button class="px-4 py-2 rounded bg-zinc-900 text-white hover:opacity-90 disabled:opacity-50 cursor-pointer"
                  :disabled="!canSubmit || sending"
                  @click="submitOrder">
            {{ sending ? 'Отправляем…' : 'Отправить' }}
          </button>
          <button class="px-3 py-2 rounded bg-zinc-100 hover:bg-zinc-200 cursor-pointer"
                  @click="refreshPreview" :disabled="!canPreview || previewLoading">
            {{ previewLoading ? 'Обновляем…' : 'Обновить превью' }}
          </button>
          <span v-if="rateChanged" class="text-sm text-amber-700">
            Курс изменился — обновите превью и отправьте снова.
          </span>
        </div>
        <p v-if="sendError" class="text-sm text-red-600">{{ sendError }}</p>
        <p v-if="sendOk" class="text-sm text-green-700">Заявка создана. Trace: {{ sendOk.trace_id || '—' }}</p>
      </div>
    </div>

    <!-- 3) История переводов -->
    <div>
        <div class="mb-3 flex items-center justify-between">
        <h2 class="text-xl font-semibold">Мои переводы</h2>
        <div class="flex items-center gap-3">
            <label class="text-sm text-zinc-600">
            По сколько:
            <select v-model.number="histLimit" @change="resetAndFetchHistory"
                    class="ml-2 border rounded px-2 py-1 text-sm cursor-pointer">
                <option :value="25">25</option>
                <option :value="50">50</option>
                <option :value="100">100</option>
            </select>
            </label>
            <button class="px-3 py-1 rounded bg-zinc-100 hover:bg-zinc-200 cursor-pointer"
                    :disabled="histLoading"
                    @click="resetAndFetchHistory">
            Обновить
            </button>
        </div>
        </div>

      <div class="bg-white rounded-xl shadow overflow-x-auto">
        <table class="min-w-full text-sm">
          <thead class="bg-zinc-50">
            <tr>
              <th class="px-3 py-2 text-left">Время</th>
              <th class="px-3 py-2 text-left">Откуда</th>
              <th class="px-3 py-2 text-left">Куда</th>
              <th class="px-3 py-2 text-right">Суммы</th>
              <th class="px-3 py-2 text-left">Статус</th>
              <th class="px-3 py-2 text-left">Trace</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="histLoading">
              <td colspan="6" class="px-3 py-6 text-center text-zinc-500">Загрузка…</td>
            </tr>
            <tr v-else-if="history.length === 0">
              <td colspan="6" class="px-3 py-6 text-center text-zinc-500">Пусто</td>
            </tr>
            <tr v-else v-for="r in history" :key="r.order_id"
                class="border-t hover:bg-zinc-50 cursor-pointer"
                @click="openDetails(r.order_id)">
              <td class="px-3 py-2 whitespace-nowrap">{{ fmtDate(r.created_at) }}</td>
              <td class="px-3 py-2">
                <div class="font-mono text-xs">#{{ r.from_account }}</div>
                <div class="text-zinc-500 text-xs">{{ r.from_iban ?? '—' }}</div>
              </td>
              <td class="px-3 py-2">
                <div class="font-mono text-xs">#{{ r.to_account }}</div>
                <div class="text-zinc-500 text-xs">{{ r.to_iban ?? '—' }}</div>
              </td>
              <td class="px-3 py-2 text-right">
                  {{ fmtMoney(r.amount_from, r.currency_from) }} {{ r.currency_from }}
                    →
                    {{ fmtMoney(r.amount_to, r.currency_to) }} {{ r.currency_to }}
              </td>
              <td class="px-3 py-2">
                <span class="inline-flex items-center rounded px-2 py-0.5 text-xs"
                      :class="badgeClass(r.status)">{{ r.status }}</span>
              </td>
              <td class="px-3 py-2 font-mono text-xs">{{ r.trace_id ?? '—' }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="mt-4 flex items-center gap-2">
        <button class="px-3 py-1 rounded bg-zinc-100 hover:bg-zinc-200 disabled:opacity-50 cursor-pointer"
                :disabled="histOffset === 0 || histLoading" @click="histPrev">Назад</button>
        <button class="px-3 py-1 rounded bg-zinc-900 text-white hover:opacity-90 disabled:opacity-50 cursor-pointer"
                :disabled="!histHasMore || histLoading" @click="histNext">Дальше</button>
        <span class="text-xs text-zinc-500 ml-2">offset: {{ histOffset }}</span>
      </div>
    </div>

    <!-- Детали (общая модалка) -->
    <div v-if="detailsOpen" class="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div class="bg-white w-[720px] max-w-[95vw] rounded-xl shadow-lg">
        <div class="px-5 py-3 border-b flex items-center justify-between">
          <h3 class="font-semibold">Детали операции</h3>
          <button class="text-zinc-500 hover:text-zinc-800 cursor-pointer" @click="closeDetails">✕</button>
        </div>
        <div class="p-5">
          <div v-if="detailsLoading" class="text-zinc-500">Загрузка…</div>
          <div v-else-if="detailsError" class="text-red-600">{{ detailsError }}</div>

          <template v-else-if="details">
            <div class="grid grid-cols-2 gap-4 text-sm">
              <div>
                <div class="text-zinc-500">Order ID</div>
                <div class="font-mono break-all">{{ details.order_id }}</div>
              </div>
              <div>
                <div class="text-zinc-500">Создано</div>
                <div>{{ fmtDate(details.created_at) }}</div>
              </div>
              <div>
                <div class="text-zinc-500">Trace ID</div>
                <div class="font-mono break-all">{{ details.trace_id ?? '—' }}</div>
              </div>
              <div>
                <div class="text-zinc-500">Статус</div>
                <span class="inline-flex items-center rounded px-2 py-0.5 text-xs"
                      :class="badgeClass(details.status)">{{ details.status }}</span>
              </div>
              <div>
                <div class="text-zinc-500">Откуда</div>
                <div class="font-mono text-xs">#{{ details.from_account }}</div>
                <div class="text-zinc-500 text-xs">{{ details.from_iban ?? '—' }}</div>
              </div>
              <div>
                <div class="text-zinc-500">Куда</div>
                <div class="font-mono text-xs">#{{ details.to_account }}</div>
                <div class="text-zinc-500 text-xs">{{ details.to_iban ?? '—' }}</div>
              </div>
              <div>
                <div class="text-zinc-500">Суммы</div>
                  <div>
    {{ fmtMoney(details.amount_from, details.currency_from) }} {{ details.currency_from }}
    →
    {{ fmtMoney(details.amount_to, details.currency_to) }} {{ details.currency_to }}
  </div>
              </div>
              <div>
                <div class="text-zinc-500">Курс</div>
                <div>{{ details.rate }}</div>
              </div>
              <div class="col-span-2" v-if="details.error">
                <div class="text-zinc-500">Ошибка</div>
                <div class="text-red-600 break-words">{{ details.error }}</div>
              </div>
            </div>
          </template>
        </div>
        <div class="px-5 py-3 border-t flex justify-end">
          <button class="px-3 py-1 rounded bg-zinc-900 text-white hover:opacity-90 cursor-pointer"
                  @click="closeDetails">Закрыть</button>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useStore } from 'vuex';
import http from '@/plugins/http';

const store = useStore();

/* ---------- helpers ---------- */
const flag = (code) => ({ USD:'🇺🇸', EUR:'🇪🇺', KZT:'🇰🇿', RUB:'🇷🇺' }[code] || '🏳️');
const fmtDate = (iso) => { try { return new Date(iso).toLocaleString(); } catch { return iso; } };
const badgeClass = (s) => ({ PENDING:'bg-yellow-100 text-yellow-800', COMPLETED:'bg-green-100 text-green-800', FAILED:'bg-red-100 text-red-800' }[s] || 'bg-zinc-100 text-zinc-800');

// minor↔major (2 знака у всех поддерживаемых валют)
const CURRENCY_SCALE = { USD: 100, EUR: 100, RUB: 100, KZT: 100 };

function parseMajorToMinor(str, curr) {
  // "1 234,56" | "1234.56" | "1234" -> int minor
  if (!str) return null;
  const scale = (curr && CURRENCY_SCALE[curr]) || 100; // если валюта неизвестна — считаем 100
  const norm = String(str).replace(/\s+/g, '').replace(',', '.');
  const val = Number(norm);
  if (!isFinite(val)) return null;
  return Math.round(val * scale);
}
function minorToMajorStr(minor, curr) {
  if (minor == null) return '';
  const scale = (curr && CURRENCY_SCALE[curr]) || 100;
  const val = minor / scale;
  try {
    return new Intl.NumberFormat(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(val);
  } catch {
    return val.toFixed(2);
  }
}
function fmtMoney(minor, curr) { return minorToMajorStr(minor, curr); }

/* ---------- 1) Accounts ---------- */
const accLoading = ref(false);
const accounts = ref([]);
const myAccounts = computed(() => {
  const uid = store.state.user?.id;
  if (!uid) return [];
  return accounts.value.filter(a => String(a.user_id) === String(uid));
});
async function fetchAccounts() {
  accLoading.value = true;
  try {
    // если бек оставили как "mine=true" — раскомментируй следующую строку и закомить текущую
    // const { data } = await http.get('/accounts', { params: { mine: true } });
    const { data } = await http.get('/accounts');
    accounts.value = Array.isArray(data) ? data : [];
  } finally {
    accLoading.value = false;
  }
}

/* ---------- 2) Create order + preview ---------- */
const form = ref({
  from_account: '',
  to_account: '',
});

// строки ввода в МАЖОРНЫХ единицах
const amountFromMajor = ref('');
const amountToMajor   = ref('');

const preview = ref(null);
const previewLoading = ref(false);
const previewError = ref('');
const sending = ref(false);
const sendError = ref('');
const sendOk = ref(null);
const rateChanged = ref(false);

// чтобы не зациклить авто-заполнение
let fillingByPreview = false;

const canPreview = computed(() =>
  !!form.value.from_account && !!form.value.to_account &&
  ((amountFromMajor.value && !amountToMajor.value) || (!amountFromMajor.value && amountToMajor.value))
);
const canSubmit = computed(() =>
  !!preview.value && !!form.value.from_account && !!form.value.to_account
);

function onAmountFromMajorInput() {
  if (fillingByPreview) return;
  amountToMajor.value = '';
  debouncedPreview();
}
function onAmountToMajorInput() {
  if (fillingByPreview) return;
  amountFromMajor.value = '';
  debouncedPreview();
}

async function fetchPreview() {
  if (!canPreview.value) return;
  previewLoading.value = true;
  previewError.value = '';
  try {
    // валюту списания узнаём локально по from_account
    const fromAcc = myAccounts.value.find(a => String(a.id) === String(form.value.from_account));
    const currencyFrom = fromAcc?.currency; // может быть undefined, но для amount_to это не критично

    // формируем payload для превью: либо amount_from, либо amount_to (minor!)
    const payload = {
      from_account: String(form.value.from_account),
      to_account: String(form.value.to_account),
      amount_from: null,
      amount_to: null,
    };

    if (amountFromMajor.value && !amountToMajor.value) {
      const minor = parseMajorToMinor(amountFromMajor.value, currencyFrom);
      if (minor == null) throw new Error('Некорректная сумма списания');
      payload.amount_from = minor;
    } else if (amountToMajor.value && !amountFromMajor.value) {
      // валюту зачисления пока не знаем, но масштаб 100 для всех — можно не передавать curr
      const minor = parseMajorToMinor(amountToMajor.value, undefined);
      if (minor == null) throw new Error('Некорректная сумма зачисления');
      payload.amount_to = minor;
    }

    const { data } = await http.post('/orders/preview', payload);

    // авто-заполнение второго поля (в МАЖОРНЫХ)
    fillingByPreview = true;
    if (payload.amount_from != null && !amountToMajor.value) {
      amountToMajor.value = minorToMajorStr(data.amount_to, data.currency_to);
    } else if (payload.amount_to != null && !amountFromMajor.value) {
      amountFromMajor.value = minorToMajorStr(data.amount_from, data.currency_from);
    }
    fillingByPreview = false;

    preview.value = data;
    rateChanged.value = false;
  } catch (e) {
    previewError.value = e?.response?.data?.detail || e?.message || 'Не удалось получить превью';
    preview.value = null;
  } finally {
    previewLoading.value = false;
  }
}

const debouncedPreview = debounce(fetchPreview, 300);
function refreshPreview() { fetchPreview(); }

async function submitOrder() {
  if (!preview.value) return;
  sending.value = true;
  sendError.value = '';
  sendOk.value = null;
  rateChanged.value = false;

  try {
    const fromAcc = myAccounts.value.find(a => String(a.id) === String(form.value.from_account));
    const currencyFrom = fromAcc?.currency;

    const payload = {
      from_account: form.value.from_account,
      to_account: form.value.to_account,
      amount_from: null,
      amount_to: null,
      idempotency_key: crypto?.randomUUID ? crypto.randomUUID() : String(Date.now()),
      client_rate_ts: preview.value.rate_last_updated,
    };

    if (amountFromMajor.value && !amountToMajor.value) {
      payload.amount_from = parseMajorToMinor(amountFromMajor.value, currencyFrom);
    } else if (amountToMajor.value && !amountFromMajor.value) {
      // валюту зачисления берём из превью
      payload.amount_to = parseMajorToMinor(amountToMajor.value, preview.value.currency_to);
    } else if (amountFromMajor.value && amountToMajor.value) {
      // на всякий: отдаём amount_from как источник истины
      payload.amount_from = parseMajorToMinor(amountFromMajor.value, currencyFrom);
    }

    const { data } = await http.post('/orders', payload);
    sendOk.value = data;

    // сброс формы
    amountFromMajor.value = '';
    amountToMajor.value = '';
    preview.value = null;

    await Promise.all([fetchAccounts(), fetchHistory()]);
  } catch (e) {
    const d = e?.response?.data?.detail;
    if (d === 'rate_changed' || e?.response?.status === 409) {
      rateChanged.value = true;
      sendError.value = 'Курс изменился. Обновите превью и отправьте снова.';
    } else {
      sendError.value = d || e?.message || 'Не удалось создать перевод';
    }
  } finally {
    sending.value = false;
  }
}

/* ---------- 3) History ---------- */
const history = ref([]);
const histLoading = ref(false);
const histLimit = ref(50);
const histOffset = ref(0);
const histHasMore = ref(false);

async function fetchHistory() {
  histLoading.value = true;
  try {
    const { data } = await http.get('/orders', { params: { limit: histLimit.value, offset: histOffset.value } });
    history.value = Array.isArray(data) ? data : [];
    histHasMore.value = history.value.length === histLimit.value;
  } finally {
    histLoading.value = false;
  }
}
function resetAndFetchHistory() { histOffset.value = 0; fetchHistory(); }
function histNext() { histOffset.value += histLimit.value; fetchHistory(); }
function histPrev() { histOffset.value = Math.max(0, histOffset.value - histLimit.value); fetchHistory(); }

/* ---------- Details (общая модалка) ---------- */
const detailsOpen = ref(false);
const detailsLoading = ref(false);
const detailsError = ref('');
const details = ref(null);

function closeDetails() { detailsOpen.value = false; details.value = null; detailsError.value = ''; }
async function openDetails(orderId) {
  detailsOpen.value = true; detailsLoading.value = true; detailsError.value = ''; details.value = null;
  try {
    const { data } = await http.get(`/orders/${orderId}`);
    details.value = data;
  } catch (e) {
    detailsError.value = e?.response?.data?.detail || e?.message || 'Не удалось загрузить детали';
  } finally {
    detailsLoading.value = false;
  }
}

/* ---------- lifecycle ---------- */
onMounted(async () => {
  await Promise.all([fetchAccounts(), fetchHistory()]);
});

/* ---------- tiny utils ---------- */
function debounce(fn, ms) {
  let t = null;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
}
</script>