<template>
  <section>
    <div class="mb-4 flex items-center justify-between">
      <h2 class="text-xl font-semibold">Все операции</h2>

      <div class="flex items-center gap-3">
        <label class="text-sm text-zinc-600">
          По сколько:
          <select v-model.number="limit" @change="resetAndFetch"
                  class="ml-2 border rounded px-2 py-1 text-sm cursor-pointer">
            <option :value="25">25</option>
            <option :value="50">50</option>
            <option :value="100">100</option>
          </select>
        </label>
      </div>
    </div>

    <div class="bg-white rounded-xl shadow overflow-x-auto">
      <table class="min-w-full text-sm">
        <thead class="bg-zinc-50">
          <tr>
            <th class="px-3 py-2 text-left">Время</th>
            <th class="px-3 py-2 text-left">Trace ID</th>
            <th class="px-3 py-2 text-left">Откуда</th>
            <th class="px-3 py-2 text-left">Куда</th>
            <th class="px-3 py-2 text-right">Суммы</th>
            <th class="px-3 py-2 text-left">Пара</th>
            <th class="px-3 py-2 text-left">Курс</th>
            <th class="px-3 py-2 text-left">Статус</th>
          </tr>
        </thead>

        <tbody>
          <tr v-if="loading">
            <td :colspan="8" class="px-3 py-6 text-center text-zinc-500">Загрузка…</td>
          </tr>

          <tr v-else-if="error">
            <td :colspan="8" class="px-3 py-6 text-center text-red-600">{{ error }}</td>
          </tr>

          <tr v-else-if="rows.length === 0">
            <td :colspan="8" class="px-3 py-6 text-center text-zinc-500">Пусто</td>
          </tr>

          <tr v-for="r in rows" :key="r.order_id"
              class="border-t hover:bg-zinc-50 cursor-pointer"
              @click="openDetails(r.order_id)">
            <td class="px-3 py-2 whitespace-nowrap">{{ fmtDate(r.created_at) }}</td>
            <td class="px-3 py-2 font-mono text-xs">{{ r.trace_id ?? '—' }}</td>
            <td class="px-3 py-2">
              <div class="font-mono text-xs">#{{ r.from_account }}</div>
              <div class="text-zinc-500 text-xs">{{ r.from_iban ?? '—' }}</div>
            </td>
            <td class="px-3 py-2">
              <div class="font-mono text-xs">#{{ r.to_account }}</div>
              <div class="text-zinc-500 text-xs">{{ r.to_iban ?? '—' }}</div>
            </td>
            <td class="px-3 py-2 text-right">
              {{ r.amount_from }} → {{ r.amount_to }}
            </td>
            <td class="px-3 py-2">
              {{ r.currency_from }}/{{ r.currency_to }}
            </td>
            <td class="px-3 py-2">{{ r.rate }}</td>
            <td class="px-3 py-2">
              <span class="inline-flex items-center rounded px-2 py-0.5 text-xs"
                    :class="badgeClass(r.status)">{{ r.status }}</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Pagination -->
    <div class="mt-4 flex items-center gap-2">
      <button class="px-3 py-1 rounded bg-zinc-100 hover:bg-zinc-200 disabled:opacity-50 cursor-pointer" 
              :disabled="offset === 0 || loading"
              @click="prev">Назад</button>
      <button class="px-3 py-1 rounded bg-zinc-900 text-white hover:opacity-90 disabled:opacity-50 cursor-pointer"
              :disabled="!hasMore || loading"
              @click="next">Дальше</button>
      <span class="text-xs text-zinc-500 ml-2">offset: {{ offset }}</span>
    </div>

    <!-- Details Modal -->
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
                <div class="font-mono break-all flex items-center gap-2">
                  {{ details.order_id }}
                  <button class="text-xs p-1 bg-zinc-100 rounded hover:bg-zinc-200 cursor-pointer text-zinc-600"
                          @click.stop="copy(details.order_id)">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" class="size-4">
                        <path d="M5.5 3.5A1.5 1.5 0 0 1 7 2h2.879a1.5 1.5 0 0 1 1.06.44l2.122 2.12a1.5 1.5 0 0 1 .439 1.061V9.5A1.5 1.5 0 0 1 12 11V8.621a3 3 0 0 0-.879-2.121L9 4.379A3 3 0 0 0 6.879 3.5H5.5Z" />
                        <path d="M4 5a1.5 1.5 0 0 0-1.5 1.5v6A1.5 1.5 0 0 0 4 14h5a1.5 1.5 0 0 0 1.5-1.5V8.621a1.5 1.5 0 0 0-.44-1.06L7.94 5.439A1.5 1.5 0 0 0 6.878 5H4Z" />
                        </svg>
                </button>
                </div>
              </div>

              <div>
                <div class="text-zinc-500">Создано</div>
                <div>{{ fmtDate(details.created_at) }}</div>
              </div>

              <div>
                <div class="text-zinc-500">Trace ID</div>
                <div class="font-mono break-all flex items-center gap-2">
                  {{ details.trace_id ?? '—' }}
                  <button v-if="details.trace_id"
                          class="text-xs p-1 bg-zinc-100 rounded hover:bg-zinc-200 cursor-pointer text-zinc-600"
                          @click.stop="copy(details.trace_id)">
                                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" class="size-4">
                        <path d="M5.5 3.5A1.5 1.5 0 0 1 7 2h2.879a1.5 1.5 0 0 1 1.06.44l2.122 2.12a1.5 1.5 0 0 1 .439 1.061V9.5A1.5 1.5 0 0 1 12 11V8.621a3 3 0 0 0-.879-2.121L9 4.379A3 3 0 0 0 6.879 3.5H5.5Z" />
                        <path d="M4 5a1.5 1.5 0 0 0-1.5 1.5v6A1.5 1.5 0 0 0 4 14h5a1.5 1.5 0 0 0 1.5-1.5V8.621a1.5 1.5 0 0 0-.44-1.06L7.94 5.439A1.5 1.5 0 0 0 6.878 5H4Z" />
                        </svg>
                    </button>
                </div>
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
                <div>{{ details.amount_from }} {{ details.currency_from }} → {{ details.amount_to }} {{ details.currency_to }}</div>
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
import { ref, onMounted } from 'vue';
import http from '@/plugins/http';

const rows = ref([]);
const loading = ref(false);
const error = ref('');

const limit = ref(100);
const offset = ref(0);
const hasMore = ref(false);

async function fetchOrders() {
  loading.value = true;
  error.value = '';
  try {
    const { data } = await http.get('/admin/orders', {
      params: { limit: limit.value, offset: offset.value },
    });
    rows.value = Array.isArray(data) ? data : [];
    hasMore.value = rows.value.length === limit.value; // простая эвристика
  } catch (e) {
    error.value = e?.response?.data?.detail || e?.message || 'Не удалось загрузить операции';
  } finally {
    loading.value = false;
  }
}
function resetAndFetch() {
  offset.value = 0;
  fetchOrders();
}
function next() {
  offset.value += limit.value;
  fetchOrders();
}
function prev() {
  offset.value = Math.max(0, offset.value - limit.value);
  fetchOrders();
}

function fmtDate(iso) {
  try { return new Date(iso).toLocaleString(); } catch { return iso; }
}
function badgeClass(status) {
  const base = 'bg-zinc-100 text-zinc-800';
  const map = {
    PENDING: 'bg-yellow-100 text-yellow-800',
    COMPLETED: 'bg-green-100 text-green-800',
    FAILED: 'bg-red-100 text-red-800',
  };
  return map[status] || base;
}

/* -------- Details modal -------- */
const detailsOpen = ref(false);
const detailsLoading = ref(false);
const detailsError = ref('');
const details = ref(null);

function closeDetails() {
  detailsOpen.value = false;
  details.value = null;
  detailsError.value = '';
}
async function openDetails(orderId) {
  detailsOpen.value = true;
  detailsLoading.value = true;
  detailsError.value = '';
  details.value = null;

  try {
    const { data } = await http.get(`/orders/${orderId}`);
    details.value = data;
  } catch (e) {
    detailsError.value = e?.response?.data?.detail || e?.message || 'Не удалось загрузить детали';
  } finally {
    detailsLoading.value = false;
  }
}

async function copy(text) {
  try {
    await navigator.clipboard.writeText(String(text));
  } catch {}
}

onMounted(fetchOrders);
</script>