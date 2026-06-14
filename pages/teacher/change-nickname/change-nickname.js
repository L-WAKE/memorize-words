const auth = require('../../../utils/auth')
const mock = require('../../../utils/mock')

Page({
  data: {
    nickname: '',
    error: ''
  },

  onLoad() {
    if (!auth.guardPage('teacher')) return
    const profile = mock.getTeacherProfile()
    this.setData({ nickname: profile.nickname || '' })
  },

  onInput(e) {
    this.setData({ nickname: e.detail.value, error: '' })
  },

  onSubmit() {
    const nickname = this.data.nickname.trim()
    if (!nickname) {
      this.setData({ error: '请输入昵称' })
      return
    }
    if (nickname.length > 20) {
      this.setData({ error: '昵称不超过 20 字' })
      return
    }

    mock.saveTeacherProfile({ nickname })
    wx.showToast({ title: '修改成功', icon: 'success' })
    setTimeout(() => wx.navigateBack(), 500)
  }
})
