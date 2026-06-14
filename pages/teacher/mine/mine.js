const auth = require('../../../utils/auth')
const mock = require('../../../utils/mock')

Page({
  data: {
    profile: {},
    avatarText: '师'
  },

  onShow() {
    if (!auth.guardPage('teacher')) return
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().updateTabBar()
    }
    this.loadProfile()
  },

  loadProfile() {
    const profile = mock.getTeacherProfile()
    const avatarText = (profile.nickname || '师').charAt(0)
    this.setData({ profile, avatarText })
  },

  onChooseAvatar() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const avatar = res.tempFiles[0].tempFilePath
        mock.saveTeacherProfile({ avatar })
        this.loadProfile()
        wx.showToast({ title: '头像已更新', icon: 'success' })
      }
    })
  },

  onChangeNickname() {
    wx.navigateTo({ url: '/pages/teacher/change-nickname/change-nickname' })
  },

  onChangePassword() {
    wx.navigateTo({ url: '/pages/common/change-password/change-password?role=teacher' })
  },

  onLogout() {
    wx.showModal({
      title: '退出登录',
      content: '确定要退出当前账号吗？',
      confirmColor: '#ff3b30',
      success: (res) => {
        if (res.confirm) {
          auth.logout()
          wx.reLaunch({ url: '/pages/login/login' })
        }
      }
    })
  }
})
