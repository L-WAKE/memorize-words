const auth = require('../../../utils/auth')
const mock = require('../../../utils/mock')

Page({
  data: {
    role: 'teacher',
    oldPassword: '',
    newPassword: '',
    confirmPassword: '',
    errors: {}
  },

  onLoad(options) {
    const role = options.role || 'teacher'
    if (!auth.guardPage(role)) return
    this.setData({ role })
    wx.setNavigationBarTitle({
      title: role === 'teacher' ? '修改密码' : '修改密码'
    })
  },

  onInput(e) {
    const { field } = e.currentTarget.dataset
    this.setData({
      [field]: e.detail.value,
      [`errors.${field}`]: ''
    })
  },

  validate() {
    const { oldPassword, newPassword, confirmPassword, role } = this.data
    const errors = {}
    const currentPassword = mock.getPassword(role)

    if (!oldPassword) errors.oldPassword = '请输入旧密码'
    else if (oldPassword !== currentPassword) errors.oldPassword = '旧密码不正确'

    if (!newPassword) errors.newPassword = '请输入新密码'
    else if (newPassword.length < 6 || newPassword.length > 20) {
      errors.newPassword = '密码长度为 6～20 位'
    }

    if (!confirmPassword) errors.confirmPassword = '请确认新密码'
    else if (confirmPassword !== newPassword) errors.confirmPassword = '两次密码不一致'

    this.setData({ errors })
    return Object.keys(errors).length === 0
  },

  onSubmit() {
    if (!this.validate()) return

    const { role, newPassword } = this.data
    mock.updatePassword(role, newPassword)
    wx.showToast({ title: '修改成功', icon: 'success' })
    setTimeout(() => wx.navigateBack(), 500)
  }
})
