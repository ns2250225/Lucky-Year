import { defineStore } from 'pinia';
import { ref, watch } from 'vue';
import type { User } from '../types';

export const useUserStore = defineStore('user', () => {
  const users = ref<User[]>([]);
  
  // Broadcast Channel for cross-tab sync
  const bc = new BroadcastChannel('lucky_user_sync');

  bc.onmessage = (event) => {
    if (event.data.type === 'UPDATE_USERS') {
        // Only update if data is different to avoid infinite loop
        // For simplicity, we just update. In real app, check timestamps or hash.
        const newUsers = event.data.payload;
        if (JSON.stringify(newUsers) !== JSON.stringify(users.value)) {
             users.value = newUsers;
        }
    }
  };

  // Load from localStorage
  const savedUsers = localStorage.getItem('lucky_users');
  if (savedUsers) {
    try {
      users.value = JSON.parse(savedUsers);
    } catch (e) {
      console.error('Failed to load users', e);
    }
  }

  // Persist to localStorage & Broadcast
  watch(users, (newVal) => {
    const plainUsers = JSON.parse(JSON.stringify(newVal));
    localStorage.setItem('lucky_users', JSON.stringify(plainUsers));
    try {
        bc.postMessage({ type: 'UPDATE_USERS', payload: plainUsers });
    } catch (e) {
        console.error('Broadcast error:', e);
    }
  }, { deep: true });

  const addUser = (user: User) => {
    if (!users.value.find((u: User) => u.id === user.id)) {
      users.value.push(user);
    }
  };

  const setUsers = (newUsers: User[]) => {
    users.value = newUsers;
  };

  const clearUsers = () => {
    users.value = [];
  };

  const getUserById = (id: string) => {
    return users.value.find((u: User) => u.id === id);
  };

  const updateUserStatus = (id: string, status: User['status']) => {
    const user = users.value.find((u: User) => u.id === id);
    if (user) {
      user.status = status;
    }
  };

  const resetAllUserStatus = () => {
    users.value.forEach((u: User) => {
        u.status = 'pool';
    });
  };

  return {
    users,
    addUser,
    setUsers,
    clearUsers,
    getUserById,
    updateUserStatus,
    resetAllUserStatus
  };
});
