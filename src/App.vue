<script setup lang="ts">
import { ref } from 'vue'
import FileDrop from './components/FileDrop.vue'

type View = 'import' | 'preview'

const view = ref<View>('import')
const processing = ref(false)
const error = ref('')
const previewUrl = ref('')
const outputPath = ref('')

function base64ToBlobUrl(base64: string): string {
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
  const blob = new Blob([bytes], { type: 'application/pdf' })
  return URL.createObjectURL(blob)
}

async function onFilesChange(files: File[]): Promise<void> {
  if (files.length === 0) return
  processing.value = true
  error.value = ''

  try {
    const paths = files
      .map((f) => window.api.getPathForFile(f))
      .filter((p) => p.length > 0)

    if (paths.length === 0) {
      throw new Error('无法获取文件路径')
    }

    const res = await window.api.processInvoices(paths)
    previewUrl.value = base64ToBlobUrl(res.base64)
    outputPath.value = res.outputPath
    view.value = 'preview'
  } catch (err) {
    error.value = err instanceof Error ? err.message : String(err)
  } finally {
    processing.value = false
  }
}

function backToImport(): void {
  if (previewUrl.value) {
    URL.revokeObjectURL(previewUrl.value)
    previewUrl.value = ''
  }
  outputPath.value = ''
  error.value = ''
  view.value = 'import'
}

function revealOutput(): void {
  if (outputPath.value) {
    window.api.revealInFolder(outputPath.value)
  }
}
</script>

<template>
  <main class="app" :class="{ 'is-preview': view === 'preview' }">
    <template v-if="view === 'import'">
      <h1 class="title">发票导入</h1>
      <p class="subtitle">拖入或选择发票文件，快速开始识别</p>

      <FileDrop @change="onFilesChange" />

      <p v-if="processing" class="hint">正在合并发票…</p>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
    </template>

    <template v-else>
      <div class="preview-head">
        <button class="back-btn" type="button" @click="backToImport">← 返回重新导入</button>
        <span class="output-path" :title="outputPath">{{ outputPath }}</span>
        <button class="reveal-btn" type="button" @click="revealOutput">打开所在文件夹</button>
      </div>

      <!-- zoom=75: 默认 75% 缩放；navpanes=0: 隐藏左侧边栏 -->
      <iframe class="preview-frame" :src="previewUrl + '#zoom=75&navpanes=0'" title="发票预览" />
    </template>
  </main>
</template>

<style scoped>
.app {
  width: 100%;
  max-width: 640px;
  margin: 0 auto;
  text-align: left;
}

.app.is-preview {
  max-width: 1080px;
}

.title {
  margin: 0 0 4px;
  font-size: 24px;
  text-align: center;
}

.subtitle {
  margin: 0 0 20px;
  font-size: 14px;
  color: #6b7280;
  text-align: center;
}

.hint {
  margin: 16px 0 0;
  text-align: center;
  color: #4f6ef7;
  font-size: 14px;
}

.error {
  margin: 12px 0 0;
  padding: 10px 12px;
  border-radius: 8px;
  background: #fef2f2;
  color: #b91c1c;
  font-size: 13px;
}

.preview-head {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}

.back-btn,
.reveal-btn {
  padding: 6px 12px;
  font-size: 13px;
  border: 1px solid #d0d5dd;
  border-radius: 6px;
  background: #fff;
  color: #1f2937;
  cursor: pointer;
  white-space: nowrap;
}

.back-btn:hover,
.reveal-btn:hover {
  border-color: #4f6ef7;
  color: #4f6ef7;
}

.output-path {
  flex: 1;
  min-width: 0;
  font-size: 12px;
  color: #6b7280;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.preview-frame {
  width: 100%;
  height: calc(100vh - 140px);
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  background: #fff;
}
</style>
