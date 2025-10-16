<template>
  <div class="flex justify-center bg-zinc-100 mt-18">
    <form @submit.prevent="onSubmit" class="bg-white p-8 rounded-xl shadow-md w-[28rem]">
      <div class="w-full flex justify-center">
        <div class="flex items-center space-x-2 mb-8">
          <h1 class="text-2xl font-semibold text-zinc-800">Мультивалютные переводы</h1>
        </div>
      </div>

      <!-- Toggle -->
      <div class="flex mb-6 font-semibold">
        <button type="button"
                class="flex-1 py-2 rounded-l-md border border-zinc-300 cursor-pointer"
                :class="isRegister ? 'bg-white text-zinc-500' : 'bg-zinc-400 text-white'"
                @click="isRegister = false">
          Вход
        </button>
        <button type="button"
                class="flex-1 py-2 rounded-r-md border border-zinc-300 -ml-px border-l-0 cursor-pointer"
                :class="isRegister ? 'bg-zinc-400 text-white' : 'bg-white text-zinc-500'"
                @click="isRegister = true">
          Регистрация
        </button>
      </div>

      <!-- Registration fields -->
      <transition name="fade" mode="out-in">
        <div v-if="isRegister" key="register">
          <input v-model.trim="full_name" type="text" placeholder="ФИО"
                 class="w-full mb-3 p-2 border border-zinc-400 rounded-md focus:outline-1" />
          <input v-model.trim="email" type="email" placeholder="Адрес эл. почты"
                 class="w-full mb-3 p-2 border border-zinc-400 rounded-md focus:outline-1" />
          <input v-model="password" type="password" placeholder="Пароль"
                 class="w-full mb-3 p-2 border border-zinc-400 rounded-md focus:outline-1" />
          <label class="inline-flex items-center gap-2 mb-6 select-none">
            <input type="checkbox" v-model="is_admin" class="border border-zinc-400 rounded" />
            <span class="text-sm text-zinc-700">Я админ (для теста)</span>
          </label>

          <button :disabled="loading || !canSubmit"
                  class="w-full p-2 font-semibold text-zinc-800 rounded-md bg-zinc-200 hover:bg-zinc-300 transition duration-100 ease-in-out focus:outline-1 cursor-pointer">
            {{ loading ? 'Создаём аккаунт…' : 'Зарегистрироваться' }}
          </button>
        </div>

        <!-- Login fields -->
        <div v-else key="login">
          <input v-model.trim="email" type="email" placeholder="Адрес эл. почты"
                 class="w-full mb-3 p-2 border border-zinc-400 rounded-md focus:outline-1" />
          <input v-model="password" type="password" placeholder="Пароль"
                 class="w-full mb-6 p-2 border border-zinc-400 rounded-md focus:outline-1" />

          <button :disabled="loading || !canSubmit"
                  class="w-full p-2 font-semibold text-zinc-800 rounded-md bg-zinc-200 hover:bg-zinc-300 transition duration-100 ease-in-out focus:outline-1 cursor-pointer">
            {{ loading ? 'Выполняется вход…' : 'Войти' }}
          </button>
        </div>
      </transition>

      <p v-if="error" class="text-red-600 mt-2 text-sm">{{ error }}</p>
    </form>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';
import { useStore } from 'vuex';
import { useRouter, useRoute } from 'vue-router';

const store = useStore();
const router = useRouter();
const route = useRoute();

const isRegister = ref(false);

const full_name = ref('');
const email = ref('');
const password = ref('');
const is_admin = ref(false);

const loading = ref(false);
const error = ref(null);

const canSubmit = computed(() => {
  if (!email.value || !password.value) return false;
  if (isRegister.value && !full_name.value) return false;
  return true;
});

async function onSubmit() {
  loading.value = true;
  error.value = null;
  try {
    if (isRegister.value) {
      // /register ждёт { email, password, full_name, is_admin }
      await store.dispatch('register', {
        email: email.value,
        password: password.value,
        full_name: full_name.value,
        is_admin: is_admin.value,
      });
      // автологин после регистрации:
      await store.dispatch('login', { username: email.value, password: password.value });
    } else {
      // login: OAuth2 form username=email
      await store.dispatch('login', { username: email.value, password: password.value });
    }
    const next = route.query.next || '/';
    router.replace(next);
  } catch (e) {
    error.value = e?.response?.data?.detail || e?.message || (isRegister.value ? 'Register failed' : 'Login failed');
  } finally {
    loading.value = false;
  }
}
</script>

<style>
.fade-enter-active, .fade-leave-active { transition: opacity .15s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>