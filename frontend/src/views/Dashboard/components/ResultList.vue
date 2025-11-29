<template>
  <div class="result-list">
    <div class="header-actions">
        <el-button type="primary" @click="handleExport" :disabled="!hasWinners">导出中奖名单</el-button>
        <el-button type="danger" @click="handleClearAll" :disabled="!hasWinners">清除所有中奖记录</el-button>
    </div>
    <div v-for="award in awardStore.awards" :key="award.id" class="award-section">
      <h3>{{ award.name }} ({{ award.winners.length }}/{{ award.count }})</h3>
      <el-table :data="getWinners(award.winners)" style="width: 100%">
        <el-table-column prop="id" label="ID" width="180" />
        <el-table-column prop="name" label="姓名" width="180" />
        <el-table-column prop="dept" label="部门" />
      </el-table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useAwardStore } from '../../../stores/useAwardStore';
import { useUserStore } from '../../../stores/useUserStore';
import { exportWinnersToExcel } from '../../../utils/excel';
import { computed } from 'vue';
import { ElMessageBox, ElMessage } from 'element-plus';
import type { User } from '../../../types';

const awardStore = useAwardStore();
const userStore = useUserStore();

const hasWinners = computed(() => {
    return awardStore.awards.some(a => a.winners.length > 0);
});

const handleClearAll = async () => {
    try {
        await ElMessageBox.confirm(
            '确定要清除所有中奖记录吗？此操作不可恢复，建议先导出备份。',
            '警告',
            {
                confirmButtonText: '确定清除',
                cancelButtonText: '取消',
                type: 'warning',
            }
        );
        
        awardStore.resetAllWinners();
        userStore.resetAllUserStatus();
        ElMessage.success('所有中奖记录已清除');
    } catch (e) {
        // Cancelled
    }
};

const handleExport = () => {
    const allWinners: any[] = [];
    
    awardStore.awards.forEach(award => {
        const winners = getWinners(award.winners) as User[];
        winners.forEach(winner => {
            if (winner) {
                allWinners.push({
                    '奖项': award.name,
                    '工号': winner.id,
                    '姓名': winner.name,
                    '部门': winner.dept
                });
            }
        });
    });

    exportWinnersToExcel(allWinners);
};

const getWinners = (winnerIds: string[]) => {
  return winnerIds.map(id => userStore.getUserById(id)).filter(Boolean);
};
</script>

<style scoped>
.award-section {
  margin-bottom: 30px;
}
</style>
