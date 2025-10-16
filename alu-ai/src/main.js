import { createApp } from 'vue'
import './styles.css'
import App from './App.vue'
import router from './router';
import store from './store';
import http from '@/plugins/http'; // eslint-disable-line no-unused-vars (глобальный импорт достаточно)

createApp(App)
    .use(store)
    .use(router)
    .mount('#app')
