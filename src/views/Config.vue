<template>
  <div class="config-container">
    <el-card shadow="hover" class="config-card">
      <template #header>
        <div class="card-header">
          <span>实例配置</span>
          <el-button type="primary" @click="showAddInstance">
            <el-icon><Plus /></el-icon>
            <span>添加实例</span>
          </el-button>
        </div>
      </template>

      <div v-if="instances.length === 0" class="empty-state">
        <el-empty description="暂无配置的实例">
          <el-button type="primary" @click="showAddInstance">添加实例</el-button>
        </el-empty>
      </div>

      <div v-else class="instance-list">
        <div v-for="instance in instances" :key="instance.id" class="instance-item">
          <div class="instance-header">
            <div class="instance-info">
              <el-icon class="instance-icon"><Monitor /></el-icon>
              <div class="instance-details">
                <span class="instance-name">{{ instance.name }}</span>
                <span class="instance-id">ID: {{ instance.id }}</span>
              </div>
            </div>
            <div class="instance-actions">
              <el-button type="primary" text @click="showAddAccount(instance)">
                <el-icon><Plus /></el-icon>
                <span>添加账号</span>
              </el-button>
              <el-button type="danger" text @click="deleteInstance(instance)">
                <el-icon><Delete /></el-icon>
                <span>删除</span>
              </el-button>
            </div>
          </div>

          <div class="accounts-list">
            <div v-if="instance.accounts.length === 0" class="empty-accounts">
              暂无数据库账号
            </div>
            <div v-else v-for="account in instance.accounts" :key="account.name" class="account-item">
              <div class="account-info">
                <el-icon><User /></el-icon>
                <span class="account-name">{{ account.name }}</span>
                <el-input
                  v-model="account.description"
                  placeholder="备注说明"
                  size="small"
                  style="width: 200px; margin-left: 10px;"
                  @change="saveConfig"
                />
              </div>
              <el-button type="danger" text @click="deleteAccount(instance, account)">
                <el-icon><Delete /></el-icon>
              </el-button>
            </div>
          </div>
        </div>
      </div>
    </el-card>

    <el-card shadow="hover" class="config-card">
      <template #header>
        <div class="card-header">
          <span>高级设置</span>
        </div>
      </template>
      <el-form label-width="120px">
        <el-form-item label="DMS域名">
          <el-input v-model="config.dmsHost" placeholder="https://dms.aliyun.com" />
        </el-form-item>
        <el-form-item label="请求超时(秒)">
          <el-input-number v-model="config.timeout" :min="5" :max="60" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="saveConfig">保存设置</el-button>
          <el-button @click="resetConfig">重置默认</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-dialog v-model="showInstanceDialog" title="添加实例" width="500px">
      <el-form :model="newInstance" label-width="100px">
        <el-form-item label="实例名称" required>
          <el-input v-model="newInstance.name" placeholder="请输入实例名称" />
        </el-form-item>
        <el-form-item label="实例ID" required>
          <el-input v-model="newInstance.id" placeholder="请输入实例ID" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showInstanceDialog = false">取消</el-button>
        <el-button type="primary" @click="addInstance">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="showAccountDialog" title="添加数据库账号" width="500px">
      <el-form :model="newAccount" label-width="100px">
        <el-form-item label="账号名称" required>
          <el-input v-model="newAccount.name" placeholder="请输入数据库账号名称" />
        </el-form-item>
        <el-form-item label="备注说明">
          <el-input v-model="newAccount.description" placeholder="请输入备注说明" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showAccountDialog = false">取消</el-button>
        <el-button type="primary" @click="addAccount">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useConfigStore } from '../store'
import { ElMessage, ElMessageBox } from 'element-plus'

const configStore = useConfigStore()

const instances = computed(() => configStore.instances)
const config = reactive({
  dmsHost: configStore.dmsHost || 'https://dms.aliyun.com',
  timeout: configStore.timeout || 30
})

const showInstanceDialog = ref(false)
const showAccountDialog = ref(false)
const currentInstance = ref(null)

const newInstance = reactive({
  name: '',
  id: ''
})

const newAccount = reactive({
  name: '',
  description: ''
})

const showAddInstance = () => {
  newInstance.name = ''
  newInstance.id = ''
  showInstanceDialog.value = true
}

const addInstance = () => {
  if (!newInstance.name || !newInstance.id) {
    ElMessage.warning('请填写实例名称和ID')
    return
  }
  if (instances.value.some(i => i.id === newInstance.id)) {
    ElMessage.warning('实例ID已存在')
    return
  }
  configStore.addInstance({
    name: newInstance.name,
    id: newInstance.id,
    accounts: []
  })
  showInstanceDialog.value = false
  ElMessage.success('实例添加成功')
}

const deleteInstance = async (instance) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除实例 "${instance.name}" 吗？`,
      '确认删除',
      { type: 'warning' }
    )
    configStore.deleteInstance(instance.id)
    ElMessage.success('实例删除成功')
  } catch {
    // 取消删除
  }
}

const showAddAccount = (instance) => {
  currentInstance.value = instance
  newAccount.name = ''
  newAccount.description = ''
  showAccountDialog.value = true
}

const addAccount = () => {
  if (!newAccount.name) {
    ElMessage.warning('请填写账号名称')
    return
  }
  if (currentInstance.value.accounts.some(a => a.name === newAccount.name)) {
    ElMessage.warning('账号已存在')
    return
  }
  configStore.addAccount(currentInstance.value.id, {
    name: newAccount.name,
    description: newAccount.description
  })
  showAccountDialog.value = false
  ElMessage.success('账号添加成功')
}

const deleteAccount = async (instance, account) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除账号 "${account.name}" 吗？`,
      '确认删除',
      { type: 'warning' }
    )
    configStore.deleteAccount(instance.id, account.name)
    ElMessage.success('账号删除成功')
  } catch {
    // 取消删除
  }
}

const saveConfig = () => {
  configStore.updateConfig({
    dmsHost: config.dmsHost,
    timeout: config.timeout
  })
  ElMessage.success('配置已保存')
}

const resetConfig = () => {
  config.dmsHost = 'https://dms.aliyun.com'
  config.timeout = 30
  saveConfig()
}

onMounted(() => {
  config.dmsHost = configStore.dmsHost || 'https://dms.aliyun.com'
  config.timeout = configStore.timeout || 30
})
</script>

<style scoped>
.config-container {
  max-width: 800px;
  margin: 0 auto;
}

.config-card {
  border-radius: 12px;
  margin-bottom: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.instance-list {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.instance-item {
  background: #f5f7fa;
  border-radius: 10px;
  padding: 15px;
}

.instance-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
}

.instance-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.instance-icon {
  font-size: 28px;
  color: #409eff;
}

.instance-details {
  display: flex;
  flex-direction: column;
}

.instance-name {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

.instance-id {
  font-size: 12px;
  color: #909399;
}

.instance-actions {
  display: flex;
  gap: 5px;
}

.accounts-list {
  background: white;
  border-radius: 8px;
  padding: 10px;
}

.account-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px;
  border-bottom: 1px solid #ebeef5;
}

.account-item:last-child {
  border-bottom: none;
}

.account-info {
  display: flex;
  align-items: center;
  gap: 8px;
}

.account-info .el-icon {
  color: #909399;
}

.account-name {
  font-weight: 500;
  color: #303133;
}

.empty-accounts {
  text-align: center;
  color: #909399;
  padding: 15px;
}

.empty-state {
  padding: 30px;
}
</style>
