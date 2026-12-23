<script setup lang="ts">
import { ref } from 'vue'

/**
 * 文件拖放 / 选择组件
 * 负责：校验用户拖入或选择的 PDF 文件，通过 `change` 事件把合法文件交给父组件处理。
 * 只做“收集 + 校验”，不关心文件拿去干什么。
 */

// 支持的文件扩展名（仅 PDF）
const ACCEPTED_EXTENSIONS = ['pdf']
// 单个文件大小上限
const MAX_SIZE = 20 * 1024 * 1024 // 20MB

// 向父组件暴露的事件
const emit = defineEmits<{
  (e: 'change', files: File[]): void
}>()

// —— 组件内部状态 ——
const isDragging = ref(false) // 是否有文件正悬停在拖放区上方
const error = ref('') // 校验失败时的提示文案
const fileInput = ref<HTMLInputElement>() // 隐藏的原生文件输入框引用

// <input type="file"> 的 accept 属性，形如 ".pdf,"；结尾逗号是兼容旧浏览器的常见写法
const accept = ACCEPTED_EXTENSIONS.map((ext) => `.${ext},`).join('')

// 从文件名取扩展名（统一转小写），如 "a.PDF" -> "pdf"
function extOf(name: string): string {
  const i = name.lastIndexOf('.')
  return i === -1 ? '' : name.slice(i + 1).toLowerCase()
}

// 校验一批文件：不合法的记入 rejected（只提示），合法的收集进 next 后一次性发出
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

// 点击拖放区时，程序化触发隐藏的 <input type="file">
function openFilePicker(): void {
  fileInput.value?.click()
}

function onFileSelect(e: Event): void {
  const input = e.target as HTMLInputElement
  if (input.files && input.files.length > 0) {
    pushFiles(input.files)
  }
  // 清空 input.value：否则下次选择同一个文件不会触发 change 事件
  input.value = ''
}

function onDrop(e: DragEvent): void {
  isDragging.value = false
  if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
    pushFiles(e.dataTransfer.files)
  }
}

function onDragOver(e: DragEvent): void {
  // 必须 preventDefault，才能让该元素成为合法的 drop 目标（否则浏览器默认不触发 drop）
  e.preventDefault()
  if (e.dataTransfer) {
    // 让鼠标显示“复制”光标，提示这里是可放置区域
    e.dataTransfer.dropEffect = 'copy'
  }
  isDragging.value = true
}

function onDragLeave(e: DragEvent): void {
  // 只在指针真正离开整个区域时才取消高亮；
  // 指针经过内部子元素也会触发 dragleave，用 relatedTarget 判断目标是否还在区域内，避免高亮闪烁
  const target = e.currentTarget as HTMLElement
  const related = e.relatedTarget as Node | null
  if (!related || !target.contains(related)) {
    isDragging.value = false
  }
}
</script>

<template>
  <div class="file-drop">
    <!-- 拖放 / 选择区域：点击或拖拽都走这里 -->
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
      <!-- 隐藏的原生文件输入框，由 openFilePicker 触发 -->
      <input
        ref="fileInput"
        type="file"
        multiple
        :accept="accept"
        class="hidden-input"
        @change="onFileSelect"
      />

      <!-- 区域中间的内容：图标 + 提示文案 -->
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

    <!-- 校验失败时的错误提示 -->
    <p v-if="error" class="error" role="alert">{{ error }}</p>
  </div>
</template>

<style scoped>
/* 组件根容器 */
.file-drop {
  width: 100%;
  font-size: 14px;
}

/* 拖放 / 选择区域 */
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

/* 有文件悬停时的高亮态 */
.drop-zone.is-dragging {
  border-color: var(--accent, #4f6ef7);
  background: var(--drop-active-bg, #eef2ff);
  transform: scale(1.01);
}

/* 区域中间内容（图标 + 文案） */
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

/* 隐藏原生文件输入框（用点击拖放区来触发它） */
.hidden-input {
  display: none;
}

/* 校验失败的错误提示 */
.error {
  margin: 12px 0 0;
  padding: 10px 12px;
  border-radius: 8px;
  background: #fef2f2;
  color: #b91c1c;
  font-size: 13px;
}
</style>
