<template>
  <div class="global-settings">
    <el-form label-width="120px">
      <el-form-item label="大屏主标题">
        <el-input v-model="configStore.config.title" placeholder="请输入大屏主标题" />
      </el-form-item>
      <el-form-item label="背景音乐">
        <el-radio-group v-model="configStore.config.musicType">
            <el-radio label="url">在线链接/路径</el-radio>
            <el-radio label="local">本地上传</el-radio>
        </el-radio-group>
      </el-form-item>
      
      <el-form-item label="链接地址" v-if="configStore.config.musicType === 'url'">
        <el-input v-model="configStore.config.musicUrl" placeholder="请输入音乐URL (如 /bgm.mp3 或 https://...)" />
      </el-form-item>

      <el-form-item label="选择文件" v-if="configStore.config.musicType === 'local'">
        <el-upload
            class="upload-demo"
            action=""
            :auto-upload="false"
            :show-file-list="false"
            :on-change="handleMusicUpload"
            accept="audio/*"
        >
            <el-button type="primary">选择音乐文件</el-button>
        </el-upload>
        <span v-if="configStore.config.musicName" style="margin-left: 10px; color: #666">
            当前: {{ configStore.config.musicName }}
        </span>
      </el-form-item>

      <el-form-item label="音乐音量">
        <el-slider v-model="configStore.config.musicVolume" :min="0" :max="1" :step="0.01" />
      </el-form-item>
    </el-form>
    <div class="tips">
        <p>设置将自动保存并应用到大屏。</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useConfigStore } from '../../../stores/useConfigStore';
import { saveMusicFile } from '../../../utils/musicDB';
import { ElMessage, type UploadFile } from 'element-plus';

const configStore = useConfigStore();

const handleMusicUpload = async (uploadFile: UploadFile) => {
    if (!uploadFile.raw) return;
    
    try {
        await saveMusicFile(uploadFile.raw);
        configStore.config.musicName = uploadFile.name;
        configStore.config.musicUrl = ''; // Clear URL when using local
        ElMessage.success('音乐文件已保存');
    } catch (e) {
        console.error('Save music failed:', e);
        ElMessage.error('保存失败，请重试');
    }
};
</script>

<style scoped>
.global-settings {
  padding: 20px;
  max-width: 600px;
}
.tips {
    margin-top: 20px;
    color: #999;
    font-size: 14px;
}
</style>
