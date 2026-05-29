import axios from 'axios'

const createDmsApi = (config = {}) => {
  const {
    dmsHost = 'https://dms.aliyun.com',
    timeout = 30000,
    cookie = '',
    loginToken = ''
  } = config

  const instance = axios.create({
    baseURL: dmsHost,
    timeout: timeout * 1000,
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept': '*/*',
      'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
      'Content-Type': 'application/x-www-form-urlencoded; charset=utf-8',
      'X-Requested-With': 'FETCH',
      'Origin': 'https://dmsnext.console.aliyun.com',
      'Referer': 'https://dmsnext.console.aliyun.com/',
      'Cookie': cookie,
      'login-token': loginToken
    }
  })

  instance.interceptors.response.use(
    response => response.data,
    error => {
      console.error('DMS API Error:', error)
      throw error
    }
  )

  return instance
}

const DMS_API = {
  LOGIN_ACCOUNTS: '/dms/metastore/instances/login/accounts',
  GET_INSTANCE: '/dms/metastore/instances/get',
  LOGIN: '/dms/metastore/instances/login',
  ANALYSIS_LOGIN: '/instance/analysis/login',
  TENANT_TRUST: '/user/isTenantTrustGray'
}

export { createDmsApi, DMS_API }
