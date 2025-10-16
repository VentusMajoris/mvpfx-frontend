<template>
  <section>
    <div class="mb-4 flex items-center justify-between">
      <h2 class="text-xl font-semibold">Курсы валют</h2>
      <div class="text-sm text-zinc-500" v-if="lastUpdated">
        Обновлено: {{ fmtDate(lastUpdated) }}
      </div>
    </div>

    <div class="bg-white rounded-xl shadow overflow-x-auto">
      <table class="min-w-full text-sm">
        <thead class="bg-zinc-50">
          <tr>
            <th class="px-3 py-2 text-left">База ↓ / Котировка →</th>
            <th v-for="c in currencies" :key="'h-'+c" class="px-3 py-2 text-right">
              <span class="font-semibold">{{ flag(c) }} {{ c }}</span>
            </th>
          </tr>
        </thead>

        <tbody>
          <tr v-if="loading">
            <td class="px-3 py-6 text-center text-zinc-500" :colspan="currencies.length + 1">
              Загружаем курсы…
            </td>
          </tr>

          <tr v-else-if="error">
            <td class="px-3 py-6 text-center text-red-600" :colspan="currencies.length + 1">
              {{ error }}
            </td>
          </tr>

          <tr v-else v-for="base in currencies" :key="'r-'+base" class="border-t">
            <td class="px-3 py-2 font-medium">
              {{ flag(base) }} {{ base }}
            </td>

            <td v-for="quote in currencies" :key="base+'-'+quote"
                class="px-3 py-2 text-right font-mono">
              <span v-if="has(base, quote)">{{ fmtRate(get(base, quote)) }}</span>
              <span v-else class="text-zinc-400">—</span>
            </td>
          </tr>

          <tr v-if="!loading && !error && rates.length === 0">
            <td class="px-3 py-6 text-center text-zinc-500" :colspan="currencies.length + 1">
              Нет данных
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Легенда -->
    <p class="mt-3 text-xs text-zinc-500">
      Значение в строке <b>BASE</b> и колонке <b>QUOTE</b> — сколько <b>QUOTE</b> за 1 <b>BASE</b>.
    </p>
  </section>
</template>

<script setup>
import { onMounted, ref, computed } from 'vue';
import http from '@/plugins/http';

const currencies = ['USD', 'EUR', 'KZT', 'RUB'];

const flag = (code) => ({
  USD: '🇺🇸',
  EUR: '🇪🇺',
  KZT: '🇰🇿',
  RUB: '🇷🇺',
}[code] || '');

const rates = ref([]);         
const loading = ref(false);
const error = ref('');

const lastUpdated = computed(() => {
  if (!rates.value.length) return '';
  const ts = rates.value
    .map(r => new Date(r.last_updated).getTime())
    .filter(Number.isFinite);
  return ts.length ? new Date(Math.max(...ts)).toISOString() : '';
});

// Быстрые индексы: map[base][quote] = rate
const index = computed(() => {
  const m = {};
  for (const r of rates.value) {
    if (!m[r.base_currency]) m[r.base_currency] = {};
    m[r.base_currency][r.quote_currency] = r.rate;
  }
  return m;
});

function has(base, quote) {
  return !!index.value?.[base]?.[quote];
}
function get(base, quote) {
  return index.value?.[base]?.[quote] ?? null;
}

function fmtRate(v) {
  // 1 на диагонали выводим как 1.0000; большие — меньше знаков
  if (v === 1) return '1.0000';
  if (v >= 100) return v.toFixed(2);
  if (v >= 1) return v.toFixed(4);
  return v.toFixed(6);
}
function fmtDate(iso) {
  try { return new Date(iso).toLocaleString(); } catch { return iso; }
}

async function fetchRates() {
  loading.value = true;
  error.value = '';
  try {
    const { data } = await http.get('/rates'); // можно добавить params { base, quote }
    rates.value = Array.isArray(data) ? data : [];
  } catch (e) {
    error.value = e?.response?.data?.detail || e?.message || 'Не удалось загрузить курсы';
  } finally {
    loading.value = false;
  }
}

onMounted(fetchRates);
</script>