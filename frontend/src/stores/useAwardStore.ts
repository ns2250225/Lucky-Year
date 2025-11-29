import { defineStore } from 'pinia';
import { ref, watch } from 'vue';
import type { Award } from '../types';

export const useAwardStore = defineStore('award', () => {
  const awards = ref<Award[]>([]);
  const currentAwardId = ref<string>('');
  
  // Broadcast Channel
  const bc = new BroadcastChannel('lucky_award_sync');

  bc.onmessage = (event) => {
    if (event.data.type === 'UPDATE_AWARDS') {
        const newAwards = event.data.payload;
        if (JSON.stringify(newAwards) !== JSON.stringify(awards.value)) {
             awards.value = newAwards;
        }
    } else if (event.data.type === 'UPDATE_CURRENT_AWARD_ID') {
        if (currentAwardId.value !== event.data.payload) {
            currentAwardId.value = event.data.payload;
        }
    }
  };

  // Load from localStorage
  const savedAwards = localStorage.getItem('lucky_awards');
  if (savedAwards) {
    try {
      const parsed = JSON.parse(savedAwards);
      awards.value = Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      console.error('Failed to load awards', e);
      awards.value = [];
    }
  }
  
  const savedCurrentId = localStorage.getItem('lucky_current_award_id');
  if (savedCurrentId) {
    currentAwardId.value = savedCurrentId;
  }

  // Persist to localStorage
  watch(awards, (newVal) => {
    const plainAwards = JSON.parse(JSON.stringify(newVal));
    localStorage.setItem('lucky_awards', JSON.stringify(plainAwards));
    bc.postMessage({ type: 'UPDATE_AWARDS', payload: plainAwards });
  }, { deep: true });
  
  watch(currentAwardId, (newVal) => {
    localStorage.setItem('lucky_current_award_id', newVal);
    bc.postMessage({ type: 'UPDATE_CURRENT_AWARD_ID', payload: newVal });
  });

  const addAward = (award: Award) => {
    awards.value.push(award);
  };

  const updateAward = (id: string, updates: Partial<Award>) => {
    const index = awards.value.findIndex((a: Award) => a.id === id);
    if (index !== -1) {
      const current = awards.value[index];
      if (current) {
        awards.value[index] = { ...current, ...updates } as Award;
      }
    }
  };

  const removeAward = (id: string) => {
    awards.value = awards.value.filter((a: Award) => a.id !== id);
  };
  
  const setCurrentAwardId = (id: string) => {
    currentAwardId.value = id;
  };

  const getCurrentAward = () => {
    return awards.value.find((a: Award) => a.id === currentAwardId.value);
  };

  const addWinnerToAward = (awardId: string, winnerId: string) => {
    const award = awards.value.find((a: Award) => a.id === awardId);
    if (award) {
        if(!award.winners.includes(winnerId)) {
            award.winners.push(winnerId);
        }
    }
  };

  const resetAwardWinners = (awardId: string) => {
    const award = awards.value.find((a: Award) => a.id === awardId);
    if (award) {
        award.winners = [];
    }
  }

  const resetAllWinners = () => {
    awards.value.forEach((award: Award) => {
        award.winners = [];
    });
  };

  return {
    awards,
    currentAwardId,
    addAward,
    updateAward,
    removeAward,
    setCurrentAwardId,
    getCurrentAward,
    addWinnerToAward,
    resetAwardWinners,
    resetAllWinners
  };
});
