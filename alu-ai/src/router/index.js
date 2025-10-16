import { createRouter, createWebHistory } from 'vue-router';
import store from '@/store';
import Login from '@/views/Login.vue';
import BaseLayout from '@/layouts/BaseLayout.vue';

const routes = [
  { path: '/login', component: Login, meta: { guestOnly: true } },
  {
    path: '/',
    component: BaseLayout,
    meta: { requiresAuth: true },
    children: [
    { path: 'orders', component: () => import('@/views/MyOrders.vue') },
    { path: 'rates', component: () => import('@/views/Rates.vue') }, 
    { path: 'admin/orders', component: () => import('@/views/AdminOrders.vue') },
    { path: '', redirect: 'orders' },
    ],
  },
  { path: '/:pathMatch(.*)*', redirect: '/' },
];

const router = createRouter({ history: createWebHistory(), routes });

router.beforeEach(async (to, _from, next) => {
  const hasToken = !!store.state.token;
  const hasUser = !!store.state.user;


  if (hasToken && !hasUser) {
    try {
      await store.dispatch('fetchMe');
    } catch {

    }
  }

  const isLoggedIn = !!store.state.user;
  if (to.meta.requiresAuth && !isLoggedIn) {
    next('/login');
  } else if (to.meta.guestOnly && isLoggedIn) {
    next('/');
  } else {
    next();
  }
});

export default router;