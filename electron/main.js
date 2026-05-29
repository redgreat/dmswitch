const { app, BrowserWindow, ipcMain, shell, clipboard: electronClipboard } = require('electron')
const path = require('path')
const axios = require('axios')

let mainWindow = null
let currentCookie = ''
let currentLoginToken = ''

const DMS_HOST = 'https://dms.aliyun.com'
const DMS_CONSOLE_URL = 'https://dmsnext.console.aliyun.com'

function log(...args) {
  const ts = new Date().toLocaleTimeString()
  console.log(`[${ts}]`, ...args)
}

function sendDebug(data) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('debug-log', data)
  }
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 900,
    height: 700,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    },
    title: 'DMSwitch',
    icon: path.join(__dirname, '../build/icon.ico')
  })

  mainWindow.loadFile(path.join(__dirname, '../dist/index.html'))
  mainWindow.webContents.openDevTools()

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

function getCookieCopyScript() {
  return [
    '(function(){',
    '  var c = document.cookie;',
    '  var t = "";',
    '  try { if (window.__dms_token) t = window.__dms_token; } catch(e){}',
    '  try { if (window._csrf_token) t = window._csrf_token; } catch(e){}',
    '  var payload = JSON.stringify({cookie: c, loginToken: t});',
    '  var encoded = btoa(unescape(encodeURIComponent(payload)));',
    '  var result = "DMSCOOKIE:" + encoded;',
    '  var old = document.getElementById("dmswitch-box");',
    '  if(old) old.remove();',
    '  var box = document.createElement("div");',
    '  box.id = "dmswitch-box";',
    '  box.style.cssText = "position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);z-index:999999;background:#fff;border:3px solid #409eff;border-radius:12px;padding:20px;box-shadow:0 8px 32px rgba(0,0,0,0.3);max-width:600px;width:90%;font-family:sans-serif;";',
    '  var h = document.createElement("h3");',
    '  h.style.cssText = "margin:0 0 10px;color:#409eff";',
    '  h.textContent = "DMSwitch Cookie 提取";',
    '  var p = document.createElement("p");',
    '  p.style.cssText = "margin:0 0 10px;color:#666;font-size:13px";',
    '  p.textContent = "请在下方文本框 Ctrl+A 全选，Ctrl+C 复制，然后回到 DMSwitch 点「粘贴Cookie」";',
    '  var ta = document.createElement("textarea");',
    '  ta.style.cssText = "width:100%;height:120px;border:1px solid #ddd;border-radius:6px;padding:8px;font-size:11px;font-family:Consolas,monospace;resize:none";',
    '  ta.readOnly = true;',
    '  ta.value = result;',
    '  var btn = document.createElement("button");',
    '  btn.textContent = "关闭";',
    '  btn.style.cssText = "margin-top:10px;padding:6px 16px;border:1px solid #ddd;border-radius:6px;background:#f5f5f5;cursor:pointer;font-size:13px;float:right";',
    '  btn.onclick = function(){ box.remove(); };',
    '  box.appendChild(h);',
    '  box.appendChild(p);',
    '  box.appendChild(ta);',
    '  box.appendChild(btn);',
    '  document.body.appendChild(box);',
    '  ta.focus();',
    '  ta.select();',
    '})();'
  ].join('\n')
}

function parseClipboardCookie(clipboardText) {
  if (!clipboardText || !clipboardText.startsWith('DMSCOOKIE:')) {
    return null
  }
  try {
    const encoded = clipboardText.substring(10)
    const decoded = decodeURIComponent(escape(atob(encoded)))
    return JSON.parse(decoded)
  } catch (e) {
    log('解析剪贴板Cookie失败:', e.message)
    return null
  }
}

function extractTokenFromCookie(cookieStr) {
  const match = cookieStr.match(/idb_ticket=([^;]+)/)
  return match ? match[1] : ''
}

async function switchAccount(instanceId, account) {
  const url = `${DMS_HOST}/dms/metastore/instances/login?keepAlive=true`
  const body = { keepAlive: true, account, id: parseInt(instanceId), password: null }

  log('=== 切换账号 ===')
  log('URL:', url)
  log('Body:', JSON.stringify(body))
  log('Token:', currentLoginToken ? currentLoginToken.substring(0, 20) + '...' : '无')

  try {
    const response = await axios.post(url, body, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'application/json, text/javascript, */*',
        'Content-Type': 'application/json; charset=utf-8',
        'X-Requested-With': 'FETCH',
        'Origin': 'https://dmsnext.console.aliyun.com',
        'Referer': 'https://dmsnext.console.aliyun.com/',
        'Cookie': currentCookie,
        'login-token': currentLoginToken
      },
      timeout: 30000
    })

    log('响应:', response.status, JSON.stringify(response.data).substring(0, 300))

    return {
      success: response.data?.success !== false,
      data: response.data,
      debug: { request: { url, body }, response: { status: response.status, data: response.data } }
    }
  } catch (error) {
    log('请求失败:', error.message)
    if (error.response) {
      log('错误响应:', error.response.status, JSON.stringify(error.response.data).substring(0, 300))
      return {
        success: false,
        message: error.response.data?.message || `HTTP ${error.response.status}`,
        needRelogin: error.response.status === 401 || error.response.status === 403,
        debug: { request: { url, body }, response: { status: error.response.status, data: error.response.data } }
      }
    }
    return { success: false, message: error.message, debug: { request: { url, body }, error: error.message } }
  }
}

async function checkConnection() {
  if (!currentCookie || !currentLoginToken) {
    return { connected: false, debug: { message: '未获取过Cookie' } }
  }

  log('=== 连接检测 ===')
  log('Cookie长度:', currentCookie.length, 'Token:', currentLoginToken ? '有' : '无')

  return {
    connected: true,
    debug: {
      cookieLength: currentCookie.length,
      hasToken: !!currentLoginToken,
      tokenPreview: currentLoginToken ? currentLoginToken.substring(0, 20) + '...' : ''
    }
  }
}

app.whenReady().then(() => {
  createMainWindow()

  ipcMain.handle('fetch-cookie', async () => {
    try {
      sendDebug({ type: 'info', message: '正在打开系统浏览器...' })
      shell.openExternal(DMS_CONSOLE_URL)

      const script = getCookieCopyScript()

      return {
        success: true,
        message: '请在浏览器中登录DMS，然后在页面按F12打开控制台，粘贴脚本执行',
        script: script
      }
    } catch (error) {
      return { success: false, message: error.message }
    }
  })

  ipcMain.handle('switch-account', async (event, { instanceId, account }) => {
    return await switchAccount(instanceId, account)
  })

  ipcMain.handle('check-connection', async () => {
    return await checkConnection()
  })

  ipcMain.handle('get-cookie', () => {
    return { cookie: currentCookie, loginToken: currentLoginToken }
  })

  ipcMain.handle('get-cookie-script', () => {
    return getCookieCopyScript()
  })

  ipcMain.handle('toggle-devtools', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      if (mainWindow.webContents.isDevToolsOpened()) {
        mainWindow.webContents.closeDevTools()
      } else {
        mainWindow.webContents.openDevTools()
      }
    }
  })

  ipcMain.handle('paste-cookie', async () => {
    try {
      const text = electronClipboard.readText()
      log('读取剪贴板, 长度:', text.length)

      const data = parseClipboardCookie(text)
      if (data) {
        log('解析到Cookie数据, cookie长度:', (data.cookie || '').length, 'token:', data.loginToken ? '有' : '无')

        if (data.cookie && data.cookie.includes('login_aliyunid')) {
          currentCookie = data.cookie
          currentLoginToken = data.loginToken || ''

          if (!currentLoginToken) {
            currentLoginToken = extractTokenFromCookie(data.cookie)
            if (currentLoginToken) {
              log('从Cookie提取idb_ticket:', currentLoginToken.substring(0, 20) + '...')
            }
          }

          log('Cookie已更新, Token:', currentLoginToken ? currentLoginToken.substring(0, 20) + '...' : '无')
          sendDebug({ type: 'success', message: `Cookie获取成功! Token: ${currentLoginToken ? currentLoginToken.substring(0, 20) + '...' : '无'}` })

          return {
            success: true,
            cookieLength: currentCookie.length,
            token: currentLoginToken ? currentLoginToken.substring(0, 20) + '...' : '无'
          }
        } else {
          return { success: false, message: 'Cookie中缺少login_aliyunid，请确认已登录' }
        }
      } else {
        if (text.includes('login_aliyunid')) {
          const parts = text.split(';').map(s => s.trim())
          currentCookie = parts.join('; ')
          currentLoginToken = extractTokenFromCookie(currentCookie)

          log('直接解析Cookie字符串, 长度:', currentCookie.length)
          sendDebug({ type: 'success', message: `Cookie粘贴成功! Token: ${currentLoginToken ? currentLoginToken.substring(0, 20) + '...' : '无'}` })

          return {
            success: true,
            cookieLength: currentCookie.length,
            token: currentLoginToken ? currentLoginToken.substring(0, 20) + '...' : '无'
          }
        }
        return { success: false, message: '剪贴板内容不是有效的Cookie，请先执行浏览器脚本' }
      }
    } catch (error) {
      log('粘贴Cookie异常:', error.message)
      return { success: false, message: error.message }
    }
  })

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
