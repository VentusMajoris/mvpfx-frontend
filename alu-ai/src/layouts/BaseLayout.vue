<template>
  <div class="w-full h-[100vh] bg-zinc-100 flex justify-center">
    <div class="w-[75%] my-8">
      <!-- Header -->
      <div class="rounded-t-xl bg-gradient-to-r from-violet-950 to-lime-700 shadow-md">
        <div class="w-full h-full px-8 py-4 flex items-center justify-between">
          <span class="text-white font-semibold text-3xl">
            Мультивалютные переводы
          </span>

          <div class="flex items-center gap-2 text-white">
            <!-- Logout -->
            <button
              @click="doLogout"
              class="flex items-center gap-1 hover:bg-black/20 px-3 py-2 rounded-md cursor-pointer"
              title="Выйти"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none"
                   viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"
                   class="size-6">
                <path stroke-linecap="round" stroke-linejoin="round"
                      d="M8.25 9V5.25A2.25 2.25 0 0 1 10.5 3h6a2.25 2.25 0 0 1 2.25 2.25v13.5A2.25 2.25 0 0 1 16.5 21h-6a2.25 2.25 0 0 1-2.25-2.25V15m-3 0-3-3m0 0 3-3m-3 3H15" />
              </svg>
              <span class="font-semibold">Выйти</span>
            </button>

            <span>|</span>

            <!-- Full name -->
            <span class="pl-2 font-semibold">
              {{ userFullName }}
            </span>
          </div>
        </div>
      </div>

      <!-- Body -->
      <div class="rounded-b-xl bg-white shadow-md">
        <main class="flex-1 py-8 px-4 w-full flex">
          <!-- Left nav -->
          <nav class="w-1/4 min-h-[80vh] pl-4 pr-8 border-r border-zinc-200">
            <div class="flex-col">
              <div
                class="text-zinc-400 text-xl cursor-pointer py-2 hover:text-zinc-600"
                :class="{'text-zinc-900 font-semibold': isActive('/orders')}"
                @click="go('/orders')"
              >
                Счета и переводы
              </div>

              <div
                class="text-zinc-400 text-xl cursor-pointer py-2 hover:text-zinc-600"
                :class="{'text-zinc-900 font-semibold': isActive('/rates')}"
                @click="go('/rates')"
              >
                Курсы валют
              </div>

              <div v-if="isAdmin" class="w-full border-b border-zinc-200 my-2"></div>

              <div
                v-if="isAdmin"
                class="text-zinc-400 text-xl cursor-pointer py-2 hover:text-zinc-600"
                :class="{'text-zinc-900 font-semibold': isActive('/admin/orders')}"
                @click="go('/admin/orders')"
              >
                Просмотр операций
              </div>
            </div>
          </nav>

          <!-- Content -->
          <div class="w-3/4 px-8">
            <router-view />
          </div>
        </main>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useStore } from 'vuex';
import { useRouter, useRoute } from 'vue-router';

const store = useStore();
const router = useRouter();
const route = useRoute();

const user = computed(() => store.state.user);
const isAdmin = computed(() => !!user.value?.is_admin);
const userFullName = computed(() =>
  user.value?.full_name?.trim() || user.value?.email || 'Админ Админович'
);

function go(path) {
  if (route.path !== path) router.push(path);
}

function isActive(path) {
  return route.path.startsWith(path);
}

function doLogout() {
  store.dispatch('logout');
  router.push('/login');
}
</script>