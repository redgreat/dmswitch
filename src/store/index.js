import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

const STORAGE_KEY = 'dmswitch-config'

const loadConfig = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      return JSON.parse(saved)
    }
  } catch (e) {
    console.error('Failed to load config:', e)
  }
  return null
}

const defaultConfig = {
  instances: [],
  dmsHost: 'https://dms.aliyun.com',
  timeout: 30,
  lastInstanceId: ''
}

export const useConfigStore = defineStore('config', () => {
  const savedConfig = loadConfig()
  const initial = savedConfig ? { ...defaultConfig, ...savedConfig } : { ...defaultConfig }

  const instances = ref(initial.instances)
  const dmsHost = ref(initial.dmsHost)
  const timeout = ref(initial.timeout)
  const lastInstanceId = ref(initial.lastInstanceId)

  const saveToStorage = () => {
    const config = {
      instances: instances.value,
      dmsHost: dmsHost.value,
      timeout: timeout.value,
      lastInstanceId: lastInstanceId.value
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config))
  }

  watch([instances, dmsHost, timeout, lastInstanceId], saveToStorage, { deep: true })

  const addInstance = (instance) => {
    instances.value.push(instance)
    saveToStorage()
  }

  const deleteInstance = (instanceId) => {
    const index = instances.value.findIndex(i => i.id === instanceId)
    if (index > -1) {
      instances.value.splice(index, 1)
      if (lastInstanceId.value === instanceId) {
        lastInstanceId.value = instances.value.length > 0 ? instances.value[0].id : ''
      }
      saveToStorage()
    }
  }

  const addAccount = (instanceId, account) => {
    const instance = instances.value.find(i => i.id === instanceId)
    if (instance) {
      instance.accounts.push(account)
      saveToStorage()
    }
  }

  const deleteAccount = (instanceId, accountName) => {
    const instance = instances.value.find(i => i.id === instanceId)
    if (instance) {
      const index = instance.accounts.findIndex(a => a.name === accountName)
      if (index > -1) {
        instance.accounts.splice(index, 1)
        saveToStorage()
      }
    }
  }

  const updateConfig = (newConfig) => {
    if (newConfig.dmsHost !== undefined) {
      dmsHost.value = newConfig.dmsHost
    }
    if (newConfig.timeout !== undefined) {
      timeout.value = newConfig.timeout
    }
    saveToStorage()
  }

  const setLastInstanceId = (instanceId) => {
    lastInstanceId.value = instanceId
    saveToStorage()
  }

  return {
    instances,
    dmsHost,
    timeout,
    lastInstanceId,
    addInstance,
    deleteInstance,
    addAccount,
    deleteAccount,
    updateConfig,
    setLastInstanceId
  }
})
