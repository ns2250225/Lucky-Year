import { defineStore } from 'pinia';
import { ref, watch } from 'vue';

export const useConfigStore = defineStore('config', () => {
  const config = ref({
    title: 'LuckyYear Annual Party',
    musicUrl: '', // Can be a URL or a placeholder for local file
    musicType: 'url', // 'url' | 'local'
    musicName: '', // For display purposes when using local file
    musicVolume: 0.5
  });

  // Load from localStorage
  const savedConfig = localStorage.getItem('lucky_config');
  if (savedConfig) {
    try {
      config.value = JSON.parse(savedConfig);
    } catch (e) {
      console.error('Failed to load config', e);
    }
  }

  // Persist to localStorage
  watch(config, (newVal) => {
    localStorage.setItem('lucky_config', JSON.stringify(newVal));
  }, { deep: true });

  const setTitle = (title: string) => {
    config.value.title = title;
  };

  return {
    config,
    setTitle
  };
});
