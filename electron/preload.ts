import { ipcRenderer, contextBridge, webUtils } from 'electron'

// --------- Business API ---------
contextBridge.exposeInMainWorld('api', {
  // 从拖入 / 选择的 File 对象取真实磁盘路径
  // 不需要进入main。preload的能力足够！
  getPathForFile(file: File): string {
    return webUtils.getPathForFile(file)
  },
  // 合并发票：返回 PDF 内容（base64，供预览，不写盘）
  processInvoices(inputPaths: string[]) {
    return ipcRenderer.invoke('invoices:process', inputPaths)
  },
})
