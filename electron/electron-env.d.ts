/// <reference types="vite-plugin-electron/electron-env" />

declare namespace NodeJS {
  interface ProcessEnv {
    /**
     * The built directory structure
     *
     * ```tree
     * ├─┬─┬ dist
     * │ │ └── index.html
     * │ │
     * │ ├─┬ dist-electron
     * │ │ ├── main.js
     * │ │ └── preload.js
     * │
     * ```
     */
    APP_ROOT: string
    /** /dist/ or /public/ */
    VITE_PUBLIC: string
  }
}

// Used in Renderer process, expose in `preload.ts`
interface InvoiceConfigDto {
  mode: '1' | '2' | '4'
  paperSize: 'A4' | 'A3' | 'Letter'
  orientation: 'portrait' | 'landscape'
  margin: number
  border: boolean
}

interface Window {
  ipcRenderer: import('electron').IpcRenderer
  api: {
    getPathForFile(file: File): string
    processInvoices(
      inputPaths: string[],
      config?: Partial<InvoiceConfigDto>,
    ): Promise<{ outputPath: string; base64: string }>
    revealInFolder(filePath: string): Promise<void>
  }
}
