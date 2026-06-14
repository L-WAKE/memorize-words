const mock = require('./utils/mock')

App({
  onLaunch() {
    try {
      mock.initMockData()
    } catch (err) {
      console.error('App 启动失败:', err)
    }
  },

  onError(err) {
    console.error('App 运行时错误:', err)
  },

  globalData: {
    userInfo: null
  }
})
