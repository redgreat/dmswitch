<template>
  <div class="home-container">
    <div class="status-bar">
      <el-card class="status-card" shadow="hover">
        <div class="status-content">
          <div class="status-left">
            <el-icon :class="['status-icon', { 'is-connected': isConnected }]">
              <Connection />
            </el-icon>
            <div class="status-info">
              <span class="status-label">登录状态</span>
              <span :class="['status-text', { 'is-connected': isConnected }]">
                {{ isConnected ? '已连接' : '未连接' }}
              </span>
            </div>
          </div>
          <div class="status-right">
            <el-button type="primary" @click="fetchCookie">
              <el-icon><Refresh /></el-icon>
              <span>获取登录态</span>
            </el-button>
            <el-button type="success" @click="pasteCookie" :loading="isPasting">
              <el-icon><DocumentCopy /></el-icon>
              <span>粘贴Cookie</span>
            </el-button>
          </div>
        </div>
      </el-card>
    </div>

    <el-dialog v-model="showScriptDialog" title="获取Cookie" width="620px" :close-on-click-modal="false">
      <div class="script-dialog-content">
        <el-steps :active="scriptStep" direction="vertical" :space="50">
          <el-step title="步骤1: 打开浏览器" description="已自动打开系统浏览器，请登录阿里云DMS" />
          <el-step title="步骤2: 复制脚本" description="在DMS页面按F12打开控制台(Console)，粘贴脚本执行" />
          <el-step title="步骤3: 粘贴回来" description="脚本会自动复制Cookie到剪贴板，回到工具点击「粘贴Cookie」按钮" />
        </el-steps>
        <div class="script-box">
          <div class="script-header">
            <span>浏览器控制台脚本</span>
            <el-button type="primary" size="small" @click="copyScript">
              <el-icon><CopyDocument /></el-icon>
              复制脚本
            </el-button>
          </div>
          <pre class="script-code">{{ cookieScript }}</pre>
        </div>
      </div>
      <template #footer>
        <el-button type="success" @click="pasteCookie" :loading="isPasting">
          <el-icon><DocumentCopy /></el-icon>
          粘贴Cookie
        </el-button>
        <el-button @click="showScriptDialog = false">关闭</el-button>
      </template>
    </el-dialog>

    <div class="instance-selector">
      <el-card shadow="hover">
        <template #header>
          <div class="card-header">
            <span>选择实例</span>
            <el-tag type="info" size="small">实例ID: {{ currentInstanceId || '未选择' }}</el-tag>
          </div>
        </template>
        <el-select v-model="currentInstanceId" placeholder="请选择实例" style="width: 100%" @change="onInstanceChange">
          <el-option
            v-for="instance in instances"
            :key="instance.id"
            :label="instance.name"
            :value="instance.id"
          >
            <div class="instance-option">
              <span>{{ instance.name }}</span>
              <span class="instance-id">ID: {{ instance.id }}</span>
            </div>
          </el-option>
        </el-select>
      </el-card>
    </div>

    <div class="accounts-section">
      <el-card shadow="hover">
        <template #header>
          <div class="card-header">
            <span>数据库账号</span>
            <el-button type="primary" size="small" @click="router.push('/config')">
              <el-icon><Plus /></el-icon>
              <span>管理账号</span>
            </el-button>
          </div>
        </template>

        <div v-if="currentAccounts.length === 0" class="empty-state">
          <el-empty description="暂无配置的数据库账号">
            <el-button type="primary" @click="router.push('/config')">去配置</el-button>
          </el-empty>
        </div>

        <div v-else class="accounts-grid">
          <div
            v-for="account in currentAccounts"
            :key="account.name"
            :class="['account-card', { 'is-active': currentAccount === account.name }]"
            @click="switchAccount(account.name)"
          >
            <div class="account-avatar">
              <el-icon><User /></el-icon>
            </div>
            <div class="account-info">
              <span class="account-name">{{ account.name }}</span>
              <span class="account-desc">{{ account.description || '数据库账号' }}</span>
            </div>
            <div class="account-status">
              <el-icon v-if="currentAccount === account.name" class="active-icon"><CircleCheck /></el-icon>
              <el-button v-else type="primary" size="small" :loading="switchingAccount === account.name">
                切换
              </el-button>
            </div>
          </div>
        </div>
      </el-card>
    </div>

    <div class="log-section">
      <el-card shadow="hover">
        <template #header>
          <div class="card-header">
            <div class="log-header-left">
              <span>操作日志</span>
              <el-tag v-if="logs.length > 0" size="small" type="info">{{ logs.length }}</el-tag>
            </div>
            <div class="log-header-right">
              <el-button text @click="clearLogs">清空</el-button>
              <el-button text @click="logExpanded = !logExpanded">
                <el-icon><ArrowDown v-if="!logExpanded" /><ArrowUp v-else /></el-icon>
                {{ logExpanded ? '收起' : '展开' }}
              </el-button>
            </div>
          </div>
        </template>
        <div v-show="logExpanded" class="log-content">
          <div v-for="(log, index) in logs" :key="index" :class="['log-item', log.type]">
            <span class="log-time">{{ log.time }}</span>
            <span class="log-message">{{ log.message }}</span>
          </div>
          <div v-if="logs.length === 0" class="empty-log">
            暂无操作日志
          </div>
        </div>
      </el-card>
    </div>

    <div class="floating-devtools" @click="toggleDevTools" title="切换调试窗口">
      <el-icon><Monitor /></el-icon>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useConfigStore } from '../store'
import { ElMessage } from 'element-plus'

const router = useRouter()
const configStore = useConfigStore()

const isConnected = ref(false)
const isPasting = ref(false)
const currentInstanceId = ref('')
const currentAccount = ref('')
const switchingAccount = ref('')
const logs = ref([])
const logExpanded = ref(true)
const showScriptDialog = ref(false)
const cookieScript = ref('')
const scriptStep = ref(0)

const instances = computed(() => configStore.instances)
const currentAccounts = computed(() => {
  const instance = instances.value.find(i => i.id === currentInstanceId.value)
  return instance ? instance.accounts : []
})

const addLog = (message, type = 'info') => {
  const now = new Date()
  const time = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}`
  logs.value.unshift({ time, message, type })
  if (logs.value.length > 100) logs.value.pop()
}

const clearLogs = () => { logs.value = [] }

const toggleDevTools = () => {
  if (window.electronAPI && window.electronAPI.toggleDevTools) {
    window.electronAPI.toggleDevTools()
  }
}

const copyScript = async () => {
  try {
    await navigator.clipboard.writeText(cookieScript.value)
    ElMessage.success('脚本已复制到剪贴板')
    scriptStep.value = 2
  } catch {
    const ta = document.createElement('textarea')
    ta.value = cookieScript.value
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    document.body.removeChild(ta)
    ElMessage.success('脚本已复制到剪贴板')
    scriptStep.value = 2
  }
}

const fetchCookie = async () => {
  addLog('正在打开系统浏览器...', 'info')
  try {
    if (window.electronAPI) {
      const result = await window.electronAPI.fetchCookie()
      if (result.success) {
        cookieScript.value = result.script
        showScriptDialog.value = true
        scriptStep.value = 0
        addLog('浏览器已打开，请在DMS页面执行脚本', 'info')
      } else {
        addLog(`获取失败: ${result.message}`, 'error')
        ElMessage.error(result.message)
      }
    }
  } catch (error) {
    addLog(`获取异常: ${error.message}`, 'error')
  }
}

const pasteCookie = async () => {
  isPasting.value = true
  addLog('正在从剪贴板读取Cookie...', 'info')
  try {
    if (window.electronAPI) {
      const result = await window.electronAPI.pasteCookie()
      if (result.success) {
        isConnected.value = true
        showScriptDialog.value = false
        addLog(`Cookie获取成功! 长度: ${result.cookieLength}, Token: ${result.token}`, 'success')
        ElMessage.success('Cookie获取成功!')
      } else {
        addLog(`粘贴失败: ${result.message}`, 'error')
        ElMessage.error(result.message)
      }
    }
  } catch (error) {
    addLog(`粘贴异常: ${error.message}`, 'error')
  } finally {
    isPasting.value = false
  }
}

const onInstanceChange = (instanceId) => {
  currentAccount.value = ''
  const instance = instances.value.find(i => i.id === instanceId)
  if (instance) addLog(`切换到实例: ${instance.name} (${instanceId})`, 'info')
}

const switchAccount = async (accountName) => {
  if (!currentInstanceId.value) { ElMessage.warning('请先选择实例'); return }
  if (currentAccount.value === accountName) { ElMessage.info('当前已经是该账号'); return }

  switchingAccount.value = accountName
  addLog(`正在切换到账号: ${accountName}...`, 'info')
  try {
    if (window.electronAPI) {
      const result = await window.electronAPI.switchAccount({
        instanceId: currentInstanceId.value,
        account: accountName
      })
      if (result.debug) {
        addLog(`请求: ${result.debug.request?.url}`, 'debug')
        addLog(`响应: HTTP ${result.debug.response?.status || '无'}`, 'debug')
        if (result.debug.response?.data) {
          addLog(`数据: ${JSON.stringify(result.debug.response.data).substring(0, 500)}`, 'debug')
        }
      }
      if (result.success) {
        currentAccount.value = accountName
        addLog(`成功切换到账号: ${accountName}`, 'success')
        ElMessage.success(`已切换到 ${accountName}`)
      } else {
        addLog(`切换失败: ${result.message}`, 'error')
        ElMessage.error(result.message || '切换失败')
      }
    }
  } catch (error) {
    addLog(`切换异常: ${error.message}`, 'error')
  } finally {
    switchingAccount.value = ''
  }
}

const onDebugLog = (data) => {
  if (data && data.message) {
    addLog(data.message, data.type || 'debug')
    if (data.type === 'success' && data.message.includes('Cookie获取成功')) {
      isConnected.value = true
    }
  }
}

onMounted(() => {
  if (instances.value.length > 0) {
    currentInstanceId.value = configStore.lastInstanceId || instances.value[0].id
  }
  if (window.electronAPI && window.electronAPI.onDebugLog) {
    window.electronAPI.onDebugLog(onDebugLog)
  }
})
</script>

<style scoped>
.home-container {
  max-width: 800px;
  margin: 0 auto;
}

.status-bar { margin-bottom: 20px; }
.status-card { border-radius: 12px; }
.status-content { display: flex; justify-content: space-between; align-items: center; }
.status-left { display: flex; align-items: center; gap: 15px; }
.status-icon { font-size: 36px; color: #909399; transition: color 0.3s; }
.status-icon.is-connected { color: #67c23a; }
.status-info { display: flex; flex-direction: column; }
.status-label { font-size: 12px; color: #909399; }
.status-text { font-size: 18px; font-weight: 600; color: #f56c6c; }
.status-text.is-connected { color: #67c23a; }
.status-right { display: flex; gap: 10px; }

.script-dialog-content { padding: 10px 0; }
.script-box { margin-top: 20px; border: 1px solid #e4e7ed; border-radius: 8px; overflow: hidden; }
.script-header { display: flex; justify-content: space-between; align-items: center; padding: 10px 15px; background: #f5f7fa; border-bottom: 1px solid #e4e7ed; }
.script-code { padding: 15px; margin: 0; font-size: 12px; font-family: Consolas, Monaco, monospace; background: #1e1e1e; color: #d4d4d4; overflow-x: auto; white-space: pre-wrap; word-break: break-all; max-height: 200px; }

.instance-selector { margin-bottom: 20px; }
.card-header { display: flex; justify-content: space-between; align-items: center; }
.instance-option { display: flex; justify-content: space-between; align-items: center; width: 100%; }
.instance-id { color: #909399; font-size: 12px; }

.accounts-section { margin-bottom: 20px; }
.accounts-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 15px; }
.account-card { display: flex; align-items: center; padding: 15px; background: #f5f7fa; border-radius: 10px; cursor: pointer; transition: all 0.3s; border: 2px solid transparent; }
.account-card:hover { background: #ecf5ff; transform: translateY(-2px); box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
.account-card.is-active { background: #ecf5ff; border-color: #409eff; }
.account-avatar { width: 45px; height: 45px; border-radius: 50%; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); display: flex; align-items: center; justify-content: center; margin-right: 12px; }
.account-avatar .el-icon { font-size: 22px; color: white; }
.account-info { flex: 1; display: flex; flex-direction: column; }
.account-name { font-size: 16px; font-weight: 600; color: #303133; }
.account-desc { font-size: 12px; color: #909399; margin-top: 4px; }
.account-status { margin-left: 10px; }
.active-icon { font-size: 24px; color: #67c23a; }

.log-section { margin-bottom: 20px; }
.log-header-left { display: flex; align-items: center; gap: 8px; }
.log-header-right { display: flex; align-items: center; gap: 4px; }
.log-content { max-height: 400px; overflow-y: auto; background: #f5f7fa; border-radius: 8px; padding: 10px; }
.log-item { display: flex; gap: 10px; padding: 6px 0; border-bottom: 1px solid #ebeef5; font-size: 13px; }
.log-item:last-child { border-bottom: none; }
.log-time { color: #909399; font-family: monospace; }
.log-message { flex: 1; }
.log-item.success .log-message { color: #67c23a; }
.log-item.error .log-message { color: #f56c6c; }
.log-item.info .log-message { color: #409eff; }
.log-item.debug .log-message { color: #909399; font-family: Consolas, monospace; font-size: 12px; word-break: break-all; }
.empty-log { text-align: center; color: #909399; padding: 20px; }
.empty-state { padding: 30px; }

.floating-devtools { position: fixed; bottom: 20px; right: 20px; width: 44px; height: 44px; border-radius: 50%; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); display: flex; align-items: center; justify-content: center; cursor: pointer; box-shadow: 0 4px 12px rgba(102,126,234,0.4); transition: all 0.3s; z-index: 9999; }
.floating-devtools:hover { transform: scale(1.1); box-shadow: 0 6px 16px rgba(102,126,234,0.6); }
.floating-devtools .el-icon { font-size: 22px; color: white; }
</style>
