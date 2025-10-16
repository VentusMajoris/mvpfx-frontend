import { createStore } from 'vuex';
import http from '@/plugins/http';

export default createStore({
  state() {
    return {
      user: JSON.parse(localStorage.getItem('user') || 'null'), // { id, email, full_name, is_admin }
      token: localStorage.getItem('token') || null,
    };
  },
  mutations: {
    setAuth(state, { user, token }) {
      state.user = user;
      state.token = token;
      if (user) localStorage.setItem('user', JSON.stringify(user));
      if (token) localStorage.setItem('token', token);
    },
    setUser(state, user) {
      state.user = user;
      if (user) localStorage.setItem('user', JSON.stringify(user));
    },
    setToken(state, token) {
      state.token = token;
      if (token) localStorage.setItem('token', token);
    },
    clearAuth(state) {
      state.user = null;
      state.token = null;
      localStorage.removeItem('user');
      localStorage.removeItem('token');
    },
  },
  actions: {
    async login({ commit, dispatch }, { username, password }) {
      // FastAPI OAuth2PasswordRequestForm: username=email, password=password
      const form = new URLSearchParams({ username, password });
      const { data } = await http.post('/token', form, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      });
      commit('setToken', data.access_token);

      await dispatch('fetchMe');
    },

    async fetchMe({ state, commit, dispatch }) {
      if (!state.token) {
        dispatch('logout');
        return;
      }
      const { data } = await http.get('/me'); // { id, email, full_name, is_admin }
      commit('setUser', data);
    },

    async register(_ctx, { email, password, full_name, is_admin = false }) {
      await http.post('/register', { email, password, full_name, is_admin });
    },

    logout({ commit }) {
      commit('clearAuth');
    },
  },
});