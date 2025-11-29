<template>
  <div class="lottery-control">
    <div class="control-header">
      <h3>抽奖控制</h3>
    </div>
    
    <div class="control-body">
      <div class="award-select">
        <label>选择奖项</label>
        <el-select 
          v-model="selectedAwardId" 
          placeholder="请选择奖项" 
          @change="handleAwardChange"
          effect="dark"
          class="dark-select"
        >
          <el-option
            v-for="award in awardStore.awards"
            :key="award.id"
            :label="award.name"
            :value="award.id"
          />
        </el-select>
      </div>

      <div class="status-info" v-if="currentAward">
        <div class="info-item">
          <span class="label">总名额</span>
          <span class="value">{{ currentAward.count }}</span>
        </div>
        <div class="info-item">
          <span class="label">已中奖</span>
          <span class="value">{{ currentAward.winners.length }}</span>
        </div>
        <div class="info-item">
          <span class="label">剩余</span>
          <span class="value">{{ currentAward.count - currentAward.winners.length }}</span>
        </div>
      </div>

      <div class="action-btn" :title="disabledReason">
        <el-button 
          :type="isRunning ? 'danger' : 'primary'" 
          size="large" 
          class="big-btn"
          :disabled="!currentAward || isFinished || isLoading"
          :loading="isLoading"
          @click.stop="handleClick"
        >
          {{ isRunning ? '停止 (STOP)' : '开始 (START)' }}
        </el-button>
      </div>
      
      <div class="hotkey-hint">
        空格键 Start/Stop
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useAwardStore } from '../../../stores/useAwardStore';

const props = defineProps<{
  isRunning: boolean;
  isLoading?: boolean;
}>();

const emit = defineEmits(['toggle']);

const awardStore = useAwardStore();
const selectedAwardId = ref(awardStore.currentAwardId);

const currentAward = computed(() => awardStore.getCurrentAward());

const isFinished = computed(() => {
    if (!currentAward.value) return true;
    return currentAward.value.winners.length >= currentAward.value.count;
});

const disabledReason = computed(() => {
  if (!currentAward.value) return '请先选择奖项';
  if (isFinished.value) return '该奖项已抽完';
  if (props.isLoading) return '正在处理中...';
  return '';
});

const handleAwardChange = (id: string) => {
  awardStore.setCurrentAwardId(id);
};

const handleClick = () => {
  if (props.isLoading) return;
  console.log('LotteryControl: Button clicked. Current isRunning prop:', props.isRunning);
  emit('toggle');
};

// Sync with store changes
watch(() => awardStore.currentAwardId, (newVal) => {
  selectedAwardId.value = newVal;
});
</script>

<style scoped>
.lottery-control {
  position: absolute;
  left: 20px;
  top: 50%;
  transform: translateY(-50%);
  width: 280px;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 16px;
  padding: 24px;
  color: #fff;
  z-index: 2000; /* High z-index to ensure clickable */
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
}

.control-header h3 {
  margin: 0 0 20px 0;
  font-size: 20px;
  font-weight: 600;
  text-align: center;
  color: #fff;
  text-shadow: 0 2px 4px rgba(0,0,0,0.5);
}

.award-select {
  margin-bottom: 24px;
}

.award-select label {
  display: block;
  margin-bottom: 8px;
  font-size: 14px;
  color: rgba(255, 255, 255, 0.7);
}

.status-info {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  margin-bottom: 24px;
  background: rgba(255, 255, 255, 0.05);
  padding: 12px;
  border-radius: 8px;
}

.info-item {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.info-item .label {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.5);
  margin-bottom: 4px;
}

.info-item .value {
  font-size: 18px;
  font-weight: bold;
  color: #409eff;
}

.action-btn {
  display: flex;
  justify-content: center;
  margin-bottom: 16px;
}

.big-btn {
  width: 100%;
  height: 48px;
  font-size: 18px;
  letter-spacing: 2px;
  font-weight: bold;
}

.hotkey-hint {
  text-align: center;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.3);
}

/* Element Plus Dark Override Helper */
:deep(.el-input__wrapper) {
  background-color: rgba(255, 255, 255, 0.1) !important;
  box-shadow: none !important;
  border: 1px solid rgba(255, 255, 255, 0.2);
}

:deep(.el-input__inner) {
  color: #fff !important;
}
</style>
