import { app, BrowserWindow, Menu, ipcMain, shell } from 'electron'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { readFile } from 'node:fs/promises'
import { processInvoices } from './InvoiceProcesser'
import type { InvoiceConfig } from './InvoiceProcesser'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// The built directory structure
//
// ├─┬─┬ dist
// │ │ └── index.html
// │ │
// │ ├─┬ dist-electron
// │ │ ├── main.js
// │ │ └── preload.mjs
// │
process.env.APP_ROOT = path.join(__dirname, '..')

// 🚧 Use ['ENV_NAME'] avoid vite:define plugin - Vite@2.x
export const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL']
export const MAIN_DIST = path.join(process.env.APP_ROOT, 'dist-electron')
export const RENDERER_DIST = path.join(process.env.APP_ROOT, 'dist')

process.env.VITE_PUBLIC = VITE_DEV_SERVER_URL ? path.join(process.env.APP_ROOT, 'public') : RENDERER_DIST

let win: BrowserWindow | null

// 记录已绑定过 F12 的 DevTools webContents，避免重复绑定导致一次按键触发两次切换
let devToolsBound: Electron.WebContents | null = null

function toggleDevTools(): void {
  if (!win) return
  if (win.webContents.isDevToolsOpened()) {
    win.webContents.closeDevTools()
  } else {
    win.webContents.openDevTools()
  }
}

function onF12(_event: Electron.Event, input: Electron.Input): void {
  if (input.type === 'keyDown' && input.key === 'F12') {
    toggleDevTools()
  }
}

const DEFAULT_CONFIG: InvoiceConfig = {
  mode: '2',
  paperSize: 'A4',
  orientation: 'portrait',
  margin: 0,
  border: false,
}

function registerIpcHandlers(): void {
  ipcMain.handle(
    'invoices:process',
    async (_event, inputPaths: string[], config?: Partial<InvoiceConfig>) => {
      const merged: InvoiceConfig = { ...DEFAULT_CONFIG, ...config }
      const downloads = app.getPath('downloads')
      const stamp = new Date().toISOString().replace(/[:.]/g, '-')
      const outputPath = path.join(downloads, `发票合并_${stamp}.pdf`)
      await processInvoices(inputPaths, outputPath, merged)
      const bytes = await readFile(outputPath)
      return {
        outputPath,
        config: merged,
        base64: bytes.toString('base64'),
      }
    },
  )

  ipcMain.handle('invoices:reveal', (_event, filePath: string) => {
    shell.showItemInFolder(filePath)
  })
}

function createWindow() {
  win = new BrowserWindow({
    icon: path.join(process.env.VITE_PUBLIC, 'logo.ico'),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.mjs'),
      plugins: true,
    },
  })

  // 页面获得焦点时，F12 切换控制台
  win.webContents.on('before-input-event', onF12)

  // DevTools 打开后，按键会进入 DevTools 自己的 webContents，需再绑定一次，
  // 否则焦点在 DevTools 上时 F12 无法关闭
  win.webContents.on('devtools-opened', () => {
    const dt = win?.webContents.devToolsWebContents
    if (dt && dt !== devToolsBound) {
      dt.on('before-input-event', onF12)
      devToolsBound = dt
    }
  })

  // Test active push message to Renderer-process.
  win.webContents.on('did-finish-load', () => {
    win?.webContents.send('main-process-message', (new Date).toLocaleString())
  })

  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL)
  } else {
    // win.loadFile('dist/index.html')
    win.loadFile(path.join(RENDERER_DIST, 'index.html'))
  }
}

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
    win = null
  }
})

app.on('activate', () => {
  // On OS X it's common to re-create a window in the app when the
  // dock icon is clicked and there are no other windows open.
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow()
  }
})

app.whenReady().then(() => {
  // 删除应用菜单栏
  Menu.setApplicationMenu(null)
  registerIpcHandlers()
  createWindow()
})
