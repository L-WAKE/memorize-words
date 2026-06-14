const auth = require('../../utils/auth')

const MOCK_ACCOUNTS = {
  teacher: { username: 'teacher', password: '123456' },
  student: { username: 'student', password: '123456' }
}

Page({
  data: {
    role: 'teacher',
    username: '',
    password: ''
  },

  onLoad() {
    const session = auth.getSession()
    if (session) {
      wx.switchTab({ url: auth.getHomePath(session.role) })
      return
    }
    this.applyMockAccount('teacher')
  },

  applyMockAccount(role) {
    const account = MOCK_ACCOUNTS[role]
    if (!account) return
    this.setData({
      role,
      username: account.username,
      password: account.password
    })
  },

  switchRole(e) {
    const { role } = e.currentTarget.dataset
    this.applyMockAccount(role)
  },

  onUsernameInput(e) {
    this.setData({ username: e.detail.value })
  },

  onPasswordInput(e) {
    this.setData({ password: e.detail.value })
  },

  onLogin() {
    const { role, username, password } = this.data

    if (!username.trim()) {
      wx.showToast({ title: '请输入账号', icon: 'none' })
      return
    }
    if (!password.trim()) {
      wx.showToast({ title: '请输入密码', icon: 'none' })
      return
    }

    wx.showLoading({ title: '登录中...', mask: true })

    setTimeout(() => {
      wx.hideLoading()
      const result = auth.login(role, username.trim(), password.trim())

      if (!result.success) {
        wx.showToast({ title: result.message, icon: 'none' })
        return
      }

      wx.showToast({ title: '登录成功', icon: 'success' })
      setTimeout(() => {
        wx.switchTab({ url: auth.getHomePath(role) })
      }, 500)
    }, 400)
  }
})
