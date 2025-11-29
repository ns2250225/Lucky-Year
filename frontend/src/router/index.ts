import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';
import Dashboard from '../views/Dashboard/index.vue';
import BigScreen from '../views/BigScreen/index.vue';

const routes: Array<RouteRecordRaw> = [
  {
    path: '/',
    redirect: '/dashboard'
  },
  {
    path: '/dashboard',
    name: 'Dashboard',
    component: Dashboard
  },
  {
    path: '/bigscreen',
    name: 'BigScreen',
    component: BigScreen
  }
];

const router = createRouter({
  history: createWebHistory(),
  routes
});

export default router;
