<template>
  <div class="dashboard">
    <h1>Dashboard (Admin)</h1>
    
    <el-tabs v-model="activeTab">
      <el-tab-pane label="人员管理" name="users">
        <UserManagement />
      </el-tab-pane>
      <el-tab-pane label="奖项配置" name="awards">
        <AwardManagement />
      </el-tab-pane>
      <el-tab-pane label="结果列表" name="results">
        <ResultList />
      </el-tab-pane>
      <el-tab-pane label="系统设置" name="settings">
        <GlobalSettings />
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import UserManagement from './components/UserManagement.vue';
import AwardManagement from './components/AwardManagement.vue';
import ResultList from './components/ResultList.vue';
import GlobalSettings from './components/GlobalSettings.vue';

const activeTab = ref('users');
</script>

<style scoped>
.dashboard {
  padding: 20px;
}
</style>
