<template>
  <div class="user-management">
    <div class="actions">
      <el-upload
        class="upload-demo"
        action=""
        :auto-upload="false"
        :show-file-list="false"
        :on-change="handleFileChange"
        accept=".xlsx, .xls"
      >
        <el-button type="primary">导入名单 (Excel)</el-button>
      </el-upload>
      <el-button @click="exportTemplate" style="margin-left: 10px">下载模版</el-button>
      <el-button type="danger" @click="handleClear" style="margin-left: 10px">清空名单</el-button>
      <span style="margin-left: 20px">当前人数: {{ userStore.users.length }}</span>
    </div>

    <el-table :data="userStore.users" style="width: 100%; margin-top: 20px" height="500">
      <el-table-column prop="id" label="ID/工号" width="180" />
      <el-table-column prop="name" label="姓名" width="180" />
      <el-table-column prop="dept" label="部门" />
      <el-table-column prop="status" label="状态" width="100">
        <template #default="scope">
          <el-tag :type="getStatusType(scope.row.status)">{{ scope.row.status }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column fixed="right" label="操作" width="120">
        <template #default="scope">
            <el-button link type="danger" size="small" @click="removeUser(scope.row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>
  </div>
</template>

<script setup lang="ts">
import { useUserStore } from '../../../stores/useUserStore';
import { parseUserExcel, exportTemplate } from '../../../utils/excel';
import { ElMessage, ElMessageBox, type UploadFile } from 'element-plus';
import type { User } from '../../../types';

const userStore = useUserStore();

const handleFileChange = async (uploadFile: UploadFile) => {
  if (!uploadFile.raw) return;
  try {
    const users = await parseUserExcel(uploadFile.raw);
    userStore.setUsers(users);
    ElMessage.success(`成功导入 ${users.length} 人`);
  } catch (e: any) {
    console.error('Import Error:', e);
    const errorMsg = e.message || '导入失败，请检查文件格式';
    ElMessage.error(errorMsg);
  }
};

const handleClear = () => {
  ElMessageBox.confirm('确定要清空所有名单吗?', '警告', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(() => {
    userStore.clearUsers();
    ElMessage.success('已清空');
  });
};

const removeUser = (user: User) => {
    // Implement remove single user in store if needed, currently not in store
    // I'll add a direct manipulation for now or add removeUser to store
    const index = userStore.users.findIndex(u => u.id === user.id);
    if (index > -1) {
        userStore.users.splice(index, 1);
    }
};

const getStatusType = (status: string) => {
  switch (status) {
    case 'winner': return 'success';
    case 'exclude': return 'info';
    default: return 'primary';
  }
};
</script>

<style scoped>
.actions {
  display: flex;
  align-items: center;
}
</style>
