<template>
  <div class="award-management">
    <div class="actions">
      <el-button type="primary" @click="openDialog()">新增奖项</el-button>
    </div>

    <el-table :data="awardStore.awards" style="width: 100%; margin-top: 20px">
      <el-table-column prop="name" label="奖项名称" width="180" />
      <el-table-column prop="count" label="名额" width="100" />
      <el-table-column prop="onceCount" label="每次抽取" width="100" />
      <el-table-column label="操作">
        <template #default="scope">
          <el-button link type="primary" size="small" @click="openDialog(scope.row)">编辑</el-button>
          <el-button link type="danger" size="small" @click="handleDelete(scope.row.id)">删除</el-button>
          <el-button link type="warning" size="small" @click="handleReset(scope.row.id)">重置结果</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog v-model="dialogVisible" :title="editingId ? '编辑奖项' : '新增奖项'">
      <el-form :model="form" label-width="100px">
        <el-form-item label="奖项名称">
          <el-input v-model="form.name" />
        </el-form-item>
        <el-form-item label="总名额">
          <el-input-number v-model="form.count" :min="1" />
        </el-form-item>
        <el-form-item label="每次抽取">
          <el-input-number v-model="form.onceCount" :min="1" />
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" @click="handleSave">保存</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue';
import { useAwardStore } from '../../../stores/useAwardStore';
import { ElMessage, ElMessageBox } from 'element-plus';
import type { Award } from '../../../types';

const awardStore = useAwardStore();
const dialogVisible = ref(false);
const editingId = ref<string | null>(null);

const form = reactive({
  name: '',
  count: 1,
  onceCount: 1
});

const openDialog = (award?: Award) => {
  if (award) {
    editingId.value = award.id;
    form.name = award.name;
    form.count = award.count;
    form.onceCount = award.onceCount;
  } else {
    editingId.value = null;
    form.name = '';
    form.count = 1;
    form.onceCount = 1;
  }
  dialogVisible.value = true;
};

const handleSave = () => {
  if (!form.name) {
    ElMessage.warning('请输入奖项名称');
    return;
  }

  try {
    if (editingId.value) {
      awardStore.updateAward(editingId.value, { ...form });
      ElMessage.success('更新成功');
    } else {
      const newAward: Award = {
        id: Date.now().toString() + Math.floor(Math.random() * 1000).toString(),
        name: form.name,
        count: form.count || 1,
        onceCount: form.onceCount || 1,
        winners: []
      };
      awardStore.addAward(newAward);
      ElMessage.success('添加成功');
    }
    dialogVisible.value = false;
  } catch (e) {
    console.error(e);
    ElMessage.error('保存失败');
  }
};

const handleDelete = (id: string) => {
  ElMessageBox.confirm('确定要删除该奖项吗?', '提示', {
    type: 'warning'
  }).then(() => {
    awardStore.removeAward(id);
    ElMessage.success('删除成功');
  });
};

const handleReset = (id: string) => {
  ElMessageBox.confirm('确定要重置该奖项的中奖结果吗?', '提示', {
    type: 'warning'
  }).then(() => {
    awardStore.resetAwardWinners(id);
    ElMessage.success('已重置');
  });
};
</script>
