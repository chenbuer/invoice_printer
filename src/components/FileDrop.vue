<script setup lang="ts">
import { ref } from 'vue'

const ACCEPTED_EXTENSIONS = ['pdf']
const MAX_SIZE = 20 * 1024 * 1024 // 单个文件上限 20MB

const emit = defineEmits<{
  (e: 'change', files: File[]): void
}>()

const isDragging = ref(false)
const error = ref('')
const fileInput = ref<HTMLInputElement>()

const accept = ACCEPTED_EXTENSIONS.map((ext) => `.${ext},`).join('')

function extOf(name: string): string {
  const i = name.lastIndexOf('.')
  return i === -1 ? '' : name.slice(i + 1).toLowerCase()
}

function pushFiles(list: FileList | File[]): void {
  const incoming = Array.from(list)
  const rejected: string[] = []
  const next: File[] = []

  for (const file of incoming) {
    if (!ACCEPTED_EXTENSIONS.includes(extOf(file.name))) {
      rejected.push(`“${file.name}” 格式不支持`)
      continue
    }
    if (file.size > MAX_SIZE) {
      rejected.push(`“${file.name}” 超过 20MB 上限`)
      continue
    }
    next.push(file)
  }

  error.value = rejected.join('；')

  if (next.length > 0) {
    emit('change', next)
  }
}

function openFilePicker(): void {
  fileInput.value?.click()
}

function onFileSelect(e: Event): void {
  const input = e.target as HTMLInputElement
  if (input.files && input.files.length > 0) {
    pushFiles(input.files)
  }
  input.value = ''
}

function onDrop(e: DragEvent): void {
  isDragging.value = false
  if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
    pushFiles(e.dataTransfer.files)
  }
}

function onDragOver(e: DragEvent): void {
  e.preventDefault()
  if (e.dataTransfer) {
    e.dataTransfer.dropEffect = 'copy'
  }
  isDragging.value = true
}

function onDragLeave(e: DragEvent): void {
  // 仅当指针真正离开区域时取消高亮，避免经过子元素时闪烁
  const target = e.currentTarget as HTMLElement
  const related = e.relatedTarget as Node | null
  if (!related || !target.contains(related)) {
    isDragging.value = false
  }
}
</script>

<template>
  <div class="file-drop">
    <!-- 拖放 / 选择区域 -->
    <div
      class="drop-zone"
      :class="{ 'is-dragging': isDragging }"
      role="button"
      tabindex="0"
      @click="openFilePicker"
      @keydown.enter="openFilePicker"
      @drop.prevent="onDrop"
      @dragover.prevent="onDragOver"
      @dragenter.prevent="isDragging = true"
      @dragleave.prevent="onDragLeave"
    >
      <input
        ref="fileInput"
        type="file"
        multiple
        :accept="accept"
        class="hidden-input"
        @change="onFileSelect"
      />

      <div class="drop-inner">
        <svg
          class="upload-icon"
          viewBox="0 0 24 24"
          width="44"
          height="44"
          fill="none"
          stroke="currentColor"
          stroke-width="1.6"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M12 16V4" />
          <path d="m7 9 5-5 5 5" />
          <path d="M20 16v3a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-3" />
        </svg>

        <p class="drop-title">拖拽文件到此处，或 <span class="link">点击选择</span></p>
        <p class="drop-sub">支持 PDF，单个文件不超过 20MB</p>
      </div>
    </div>

    <!-- 错误提示 -->
    <p v-if="error" class="error" role="alert">{{ error }}</p>
  </div>
</template>

<style scoped>
.file-drop {
  width: 100%;
  font-size: 14px;
}

.drop-zone {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 220px;
  padding: 24px;
  border: 2px dashed var(--border, #d0d5dd);
  border-radius: 14px;
  background: var(--drop-bg, #fafbfc);
  cursor: pointer;
  text-align: center;
  transition: border-color 0.2s, background-color 0.2s, transform 0.1s;
}

.drop-zone:hover,
.drop-zone:focus-visible {
  border-color: var(--accent, #4f6ef7);
  outline: none;
}

.drop-zone.is-dragging {
  border-color: var(--accent, #4f6ef7);
  background: var(--drop-active-bg, #eef2ff);
  transform: scale(1.01);
}

.drop-inner {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.upload-icon {
  color: var(--accent, #4f6ef7);
  margin-bottom: 4px;
}

.drop-title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: var(--text, #1f2937);
}

.link {
  color: var(--accent, #4f6ef7);
}

.drop-sub {
  margin: 0;
  font-size: 12.5px;
  color: var(--text-muted, #6b7280);
}

.hidden-input {
  display: none;
}

.error {
  margin: 12px 0 0;
  padding: 10px 12px;
  border-radius: 8px;
  background: #fef2f2;
  color: #b91c1c;
  font-size: 13px;
}
</style>
