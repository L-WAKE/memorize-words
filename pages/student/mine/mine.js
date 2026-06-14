const auth = require('../../../utils/auth')
const mock = require('../../../utils/mock')
const evaluation = require('../../../utils/evaluation')

Page({
  data: {
    profile: {},
    studentInfo: null,
    avatarText: '学',
    evaluation: null,
    hasEvaluation: false
  },

  onShow() {
    if (!auth.guardPage('student')) return
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().updateTabBar()
    }
    this.loadProfile()
  },

  loadProfile() {
    const profile = mock.getStudentProfile()
    const student = mock.getStudentById(profile.studentId)
    const displayName = student ? student.studentName : profile.displayName
    const avatarText = (displayName || '学').charAt(0)
    const current = evaluation.getByStudentId(profile.studentId)

    this.setData({
      profile: { ...profile, displayName },
      studentInfo: student,
      avatarText,
      evaluation: current,
      hasEvaluation: !!current
    })
  },

  onChooseAvatar() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const avatar = res.tempFiles[0].tempFilePath
        mock.saveStudentProfile({ avatar })
        this.loadProfile()
        wx.showToast({ title: '头像已更新', icon: 'success' })
      }
    })
  },

  onChangePassword() {
    wx.navigateTo({ url: '/pages/common/change-password/change-password?role=student' })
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
