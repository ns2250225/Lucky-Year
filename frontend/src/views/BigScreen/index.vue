<template>
  <div class="big-screen" :class="{ 'is-running': isRunning, 'has-winners': showWinners }">
    <audio ref="bgmPlayer" :src="audioSrc" loop style="display:none"></audio>
    <div class="scene-container">
      <ThreeScene :users="userStore.users" :is-running="isRunning" />
    </div>
    
    <!-- Control Panel (Left Side) -->
    <transition name="fade">
      <LotteryControl 
        v-show="!showWinners"
        :is-running="isRunning" 
        :is-loading="isProcessing"
        @toggle="handleToggle" 
      />
    </transition>

    <!-- Overlay UI -->
    <div class="ui-layer">
      <div class="header">
        <h1>{{ configStore.config.title || 'LuckyYear Annual Party' }}</h1>
        <div class="current-award" v-if="currentAward">
          <h2>正在抽取: {{ currentAward.name }}</h2>
          <p>本轮: {{ currentAward.onceCount }} 人 / 总数: {{ currentAward.count }} 人</p>
        </div>
      </div>

      <div class="music-control" v-if="hasMusic" @click="toggleMusic" title="点击切换播放/暂停">
        <span>{{ isMusicPlaying ? '🎵' : '🔇' }}</span>
      </div>

      <div class="winners-stage" v-if="showWinners" @click="handleStageClick">
        <div class="winners-grid" :style="gridStyle">
          <div 
            class="winner-card" 
            v-for="(winner, index) in currentWinners" 
            :key="winner.id"
            :style="{ animationDelay: `${index * 0.1}s` }"
            @click.stop
          >
            <div class="avatar">{{ winner.name.charAt(0) }}</div>
            <div class="info">
              <div class="name">{{ winner.name }}</div>
              <div class="dept">{{ winner.dept || '未知部门' }}</div>
              <div class="id-tag">{{ winner.id }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue';
import ThreeScene from './components/ThreeScene.vue';
import LotteryControl from './components/LotteryControl.vue';
import { useUserStore } from '../../stores/useUserStore';
import { useAwardStore } from '../../stores/useAwardStore';
import { useConfigStore } from '../../stores/useConfigStore';
import { drawLottery } from '../../utils/lottery';
import { getMusicFile } from '../../utils/musicDB';
import confetti from 'canvas-confetti';
import type { User } from '../../types';

const configStore = useConfigStore();
const userStore = useUserStore();
const awardStore = useAwardStore();

const isRunning = ref(false);
const isProcessing = ref(false); // Prevent double-click/rapid toggle
const showWinners = ref(false);
const currentWinners = ref<User[]>([]);
const lastActionTime = ref(0); // Cooldown timestamp

// Music Control
const bgmPlayer = ref<HTMLAudioElement | null>(null);
const isMusicPlaying = ref(false);
const audioSrc = ref('');

const hasMusic = computed(() => {
    // For local type, we assume it exists if configured, or we could check if file exists. 
    // But checking file async in computed is bad. 
    // For now, just check if type is local or url is present.
    return configStore.config.musicType === 'local' || !!configStore.config.musicUrl;
});

const toggleMusic = () => {
    if (!bgmPlayer.value) return;
    if (bgmPlayer.value.paused) {
        playMusic();
    } else {
        bgmPlayer.value.pause();
        isMusicPlaying.value = false;
    }
};

const playMusic = () => {
    if (!bgmPlayer.value || !audioSrc.value) return;
    
    bgmPlayer.value.volume = configStore.config.musicVolume;
    bgmPlayer.value.play().then(() => {
        isMusicPlaying.value = true;
    }).catch((e) => {
        console.log('Autoplay blocked or failed:', e);
        isMusicPlaying.value = false;
        // Add one-time click listener to retry play
        const retryPlay = () => {
            if (bgmPlayer.value && audioSrc.value) {
                bgmPlayer.value.play().then(() => {
                    isMusicPlaying.value = true;
                }).catch(console.error);
            }
        };
        window.addEventListener('click', retryPlay, { once: true });
        window.addEventListener('keydown', retryPlay, { once: true });
    });
};

const updateMusicSource = async () => {
    const { musicType, musicUrl } = configStore.config;
    
    if (musicType === 'local') {
        try {
            const file = await getMusicFile();
            if (file) {
                // Revoke old object URL to avoid memory leaks if needed, 
                // but for now we just create new one. Browser handles cleanup eventually or we can track it.
                audioSrc.value = URL.createObjectURL(file);
            } else {
                audioSrc.value = '';
            }
        } catch (e) {
            console.error('Failed to load local music:', e);
            audioSrc.value = '';
        }
    } else {
        audioSrc.value = musicUrl || '';
    }

    if (audioSrc.value) {
        // Small delay to ensure audio element src is updated
        setTimeout(playMusic, 100);
    }
};

// Watch music config
watch(() => [configStore.config.musicUrl, configStore.config.musicType], () => {
    updateMusicSource();
});

watch(() => configStore.config.musicVolume, (vol) => {
    if (bgmPlayer.value) {
        bgmPlayer.value.volume = vol;
    }
});

const currentAward = computed(() => awardStore.getCurrentAward());

// Reset state when award changes
watch(() => currentAward.value?.id, () => {
  showWinners.value = false;
  currentWinners.value = [];
  isRunning.value = false;
  isProcessing.value = false; // Force reset processing state to ensure button is clickable
});

// Compute grid columns based on winner count for better layout
const gridStyle = computed(() => {
  const count = currentWinners.value.length;
  if (count <= 5) {
    return { gridTemplateColumns: `repeat(${count}, 1fr)` };
  } else {
    // Max 5 per row
    return { gridTemplateColumns: 'repeat(5, 1fr)' };
  }
});

import { ElMessage } from 'element-plus';

// Control Channel
const controlChannel = new BroadcastChannel('lucky_control');

controlChannel.onmessage = (event) => {
    console.log('BigScreen: Received broadcast message:', event.data);
    if (event.data.type === 'START') {
        if (!isRunning.value && !isProcessing.value) startLottery();
    } else if (event.data.type === 'STOP') {
        if (isRunning.value && !isProcessing.value) stopLottery();
    }
};

const handleToggle = () => {
  console.log('BigScreen: Toggle event received from ControlPanel');
  toggleLottery();
};

const toggleLottery = async () => {
  const now = Date.now();
  if (isProcessing.value || (now - lastActionTime.value < 1000)) {
      console.warn('Toggle ignored: Processing or Cooldown');
      return;
  }

  console.log('Toggle Lottery triggered. Current state:', isRunning.value);
  
  if (!currentAward.value) {
    console.warn('Toggle failed: No current award');
    ElMessage.warning('请先在后台选择当前奖项');
    return;
  }

  // Check if already finished
  const isFinished = currentAward.value.winners.length >= currentAward.value.count;
  if (isFinished && !isRunning.value) {
      ElMessage.warning('该奖项已全部抽完');
      return;
  }

  isProcessing.value = true;
  lastActionTime.value = now;

  try {
    if (isRunning.value) {
      await stopLottery();
    } else {
      await startLottery();
    }
  } catch (e) {
    console.error('Toggle error:', e);
  } finally {
    // Add a small delay to prevent accidental double-clicks
    setTimeout(() => {
        isProcessing.value = false;
    }, 500);
  }
};

const handleStageClick = () => {
  // Click background to close winners display
  showWinners.value = false;
};

const startLottery = async () => {
  if (isRunning.value) {
      console.warn('Already running, ignoring start');
      return;
  }
  console.log('Starting lottery...');
  if (!currentAward.value) return;
  
  // Reset previous results if needed
  if(showWinners.value) {
      showWinners.value = false;
      currentWinners.value = [];
  }

  isRunning.value = true;
  controlChannel.postMessage({ type: 'STATUS_CHANGE', payload: { isRunning: true } });
};

const stopLottery = async () => {
  if (!isRunning.value) {
      console.warn('Already stopped, ignoring stop');
      return;
  }
  console.log('Stopping lottery...');
  // 1. Stop animation immediately
  isRunning.value = false;
  controlChannel.postMessage({ type: 'STATUS_CHANGE', payload: { isRunning: false } });
  
  if (!currentAward.value) {
    console.warn('No current award selected');
    return;
  }

  // 2. Draw Logic
  try {
    const pool = userStore.users.filter(u => u.status === 'pool');
    console.log('Pool size:', pool.length);
    
    const count = Math.min(currentAward.value.onceCount, currentAward.value.count - currentAward.value.winners.length);
    console.log('Drawing count:', count);

    if (count <= 0) {
        ElMessage.warning('该奖项名额已满');
        return;
    }

    if (pool.length === 0) {
        ElMessage.warning('奖池中已无可用人员');
        return;
    }

    const winners = drawLottery(pool, count);
    console.log('Winners drawn:', winners);
    
    if (winners.length === 0) {
        ElMessage.warning('未能抽中人员，请检查名单状态');
        return;
    }

    // Deep copy
    currentWinners.value = JSON.parse(JSON.stringify(winners));

    // 3. Update data
    winners.forEach(w => {
      userStore.updateUserStatus(w.id, 'winner');
      awardStore.addWinnerToAward(currentAward.value!.id, w.id);
    });

    // 4. Show results & Effects
    console.log('Showing winners...');
    showWinners.value = true;
    fireConfetti();
  } catch (error) {
    console.error('Error during stopLottery:', error);
    ElMessage.error('抽奖过程发生错误');
  }
};

const fireConfetti = () => {
  const duration = 3000;
  const end = Date.now() + duration;

  (function frame() {
    confetti({
      particleCount: 7,
      angle: 60,
      spread: 55,
      origin: { x: 0 }
    });
    confetti({
      particleCount: 7,
      angle: 120,
      spread: 55,
      origin: { x: 1 }
    });

    if (Date.now() < end) {
      requestAnimationFrame(frame);
    }
  }());
};

// Keyboard controls
const handleKeydown = (e: KeyboardEvent) => {
  if (e.code === 'Space') {
    toggleLottery();
  }
};

onMounted(async () => {
  window.addEventListener('keydown', handleKeydown);
  if (bgmPlayer.value) {
      bgmPlayer.value.volume = configStore.config.musicVolume;
      // Initialize music
      await updateMusicSource();
  }
});

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown);
  controlChannel.close();
});
</script>

<style scoped>
.big-screen {
  width: 100vw;
  height: 100vh;
  position: relative;
  background: radial-gradient(circle at center, #1a2a6c, #b21f1f, #fdbb2d); /* Example gradient */
  background: #000;
  overflow: hidden;
}

.scene-container {
  width: 100%;
  height: 100%;
  transition: filter 0.5s ease;
}

.big-screen.has-winners .scene-container {
  filter: blur(10px) brightness(0.4);
}

.ui-layer {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 10;
  pointer-events: none; /* Let clicks pass to 3D scene if needed */
  display: flex;
  flex-direction: column;
  align-items: center;
}

.header {
  margin-top: 40px;
  text-align: center;
  color: #fff;
  text-shadow: 0 0 20px rgba(255,215,0, 0.8);
  position: relative;
}

.music-control {
    position: fixed;
    right: 30px;
    bottom: 30px;
    width: 50px;
    height: 50px;
    background: rgba(255, 255, 255, 0.1);
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 24px;
    cursor: pointer;
    opacity: 0.7;
    transition: all 0.3s;
    z-index: 1000;
    backdrop-filter: blur(4px);
    border: 1px solid rgba(255, 255, 255, 0.2);
}
.music-control:hover {
    opacity: 1;
    background: rgba(255, 255, 255, 0.2);
    transform: scale(1.1);
}

.winners-stage {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 100;
  background: rgba(0, 0, 0, 0.4); /* Dim background to make cards pop */
  backdrop-filter: blur(4px);
  pointer-events: auto;
}

.winners-grid {
  display: grid;
  gap: 30px;
  padding: 40px;
  max-width: 90%;
  max-height: 90%;
  overflow-y: auto;
  justify-items: center;
  align-items: center;
}

.winner-card {
  width: 220px; /* Slightly smaller to fit more */
  height: 300px;
  background: rgba(255, 255, 255, 0.95);
  border-radius: 15px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 15px;
  box-shadow: 0 20px 50px rgba(0,0,0,0.6);
  border: 3px solid #ffd700;
  transform-origin: center;
  animation: cardEntrance 0.6s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards;
  opacity: 0; /* Start invisible for stagger */
}

.id-tag {
  font-size: 14px;
  color: #999;
  margin-top: 5px;
  font-family: monospace;
}

@keyframes cardEntrance {
  from {
    opacity: 0;
    transform: scale(0.5) translateY(50px);
  }
  to {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}

.avatar {
  width: 80px;
  height: 80px;
  background: #f0f0f0;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 36px;
  font-weight: bold;
  color: #333;
  margin-bottom: 20px;
}

.info {
  text-align: center;
}

.name {
  font-size: 24px;
  font-weight: bold;
  color: #333;
  margin-bottom: 5px;
}

.dept {
  font-size: 16px;
  color: #666;
}

@keyframes popIn {
  from { transform: scale(0); opacity: 0; }
  to { transform: scale(1); opacity: 1; }
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.5s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
