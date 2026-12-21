import { ipcRenderer, contextBridge, webUtils } from 'electron'

// --------- Expose some API to the Renderer process ---------
contextBridge.exposeInMainWorld('ipcRenderer', {
  on(...args: Parameters<typeof ipcRenderer.on>) {
    const [channel, listener] = args
    return ipcRenderer.on(channel, (event, ...args) => listener(event, ...args))
  },
  off(...args: Parameters<typeof ipcRenderer.off>) {
    const [channel, ...omit] = args
    return ipcRenderer.off(channel, ...omit)
  },
  send(...args: Parameters<typeof ipcRenderer.send>) {
    const [channel, ...omit] = args
    return ipcRenderer.send(channel, ...omit)
  },
  invoke(...args: Parameters<typeof ipcRenderer.invoke>) {
    const [channel, ...omit] = args
    return ipcRenderer.invoke(channel, ...omit)
  },
})

// --------- Business API ---------
contextBridge.exposeInMainWorld('api', {
  // 从拖入 / 选择的 File 对象取真实磁盘路径
  getPathForFile(file: File): string {
    return webUtils.getPathForFile(file)
  },
  // 合并发票：返回输出路径与 PDF 内容（base64，供预览）
  processInvoices(inputPaths: string[], config?: unknown) {
    return ipcRenderer.invoke('invoices:process', inputPaths, config)
  },
  // 在系统资源管理器中定位输出文件
  revealInFolder(filePath: string) {
    return ipcRenderer.invoke('invoices:reveal', filePath)
  },
})
