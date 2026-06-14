const auth = require('../../../utils/auth')
const mock = require('../../../utils/mock')
const learn = require('../../../utils/learn')
const dateUtil = require('../../../utils/date')

const EMPTY_FORM = {
  studentName: '',
  studentAge: '',
  studentGrade: ''
}

Page({
  data: {
    students: [],
    formVisible: false,
    formMode: 'add',
    editingStudent: null,
    form: { ...EMPTY_FORM },
    formErrors: {},
    gradeOptions: mock.GRADE_OPTIONS,
    gradeIndex: -1
  },

  onShow() {
    if (!auth.guardPage('teacher')) return
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().updateTabBar()
    }
    this.loadStudents()
  },

  loadStudents() {
    const today = dateUtil.today()
    const students = mock.getStudents().map((item) => ({
      ...item,
      todayPassed: learn.getRecordsByDate(item.id, today).filter((r) => r.status === 'passed').length
    }))
    this.setData({ students })
  },

  preventMove() {},

  setTabBarVisible(visible) {
    if (typeof this.getTabBar !== 'function') return
    const tabBar = this.getTabBar()
    if (!tabBar) return
    if (visible) {
      tabBar.show()
      tabBar.updateTabBar()
    } else {
      tabBar.hide()
    }
  },

  resetForm() {
    this.setData({
      form: { ...EMPTY_FORM },
      formErrors: {},
      gradeIndex: -1
    })
  },

  initForm(mode, student) {
    if (mode === 'edit' && student) {
      const gradeIndex = mock.GRADE_OPTIONS.indexOf(student.studentGrade || '')
      this.setData({
        form: {
          studentName: student.studentName || '',
          studentAge: student.studentAge ? String(student.studentAge) : '',
          studentGrade: student.studentGrade || ''
        },
        formErrors: {},
        gradeIndex
      })
    } else {
      this.resetForm()
    }
  },

  onAdd() {
    this.initForm('add', null)
    this.setTabBarVisible(false)
    this.setData({
      formVisible: true,
      formMode: 'add',
      editingStudent: null
    })
  },

  onGoWordLib() {
    wx.navigateTo({ url: '/pages/teacher/word-lib/word-lib' })
  },

  onGoDetail(e) {
    const { id, name } = e.currentTarget.dataset
    wx.navigateTo({
      url: `/pages/common/student-detail/student-detail?studentId=${id}&studentName=${encodeURIComponent(name || '')}`
    })
  },

  onGoEvaluation(e) {
    const { id, name } = e.currentTarget.dataset
    wx.navigateTo({
      url: `/pages/common/student-detail/student-detail?studentId=${id}&studentName=${encodeURIComponent(name || '')}&tab=evaluation`
    })
  },

  onEdit(e) {
    const { id } = e.currentTarget.dataset
    const student = mock.getStudents().find((s) => s.id === id)
    if (!student) return

    this.initForm('edit', student)
    this.setTabBarVisible(false)
    this.setData({
      formVisible: true,
      formMode: 'edit',
      editingStudent: student
    })
  },

  onDelete(e) {
    const { id, name } = e.currentTarget.dataset
    wx.showModal({
      title: '确认删除',
      content: `确定删除学生「${name}」吗？`,
      confirmColor: '#ff3b30',
      success: (res) => {
        if (res.confirm) {
          mock.deleteStudent(id)
          this.loadStudents()
          wx.showToast({ title: '删除成功', icon: 'success' })
        }
      }
    })
  },

  onFormInput(e) {
    const { field } = e.currentTarget.dataset
    this.setData({
      [`form.${field}`]: e.detail.value,
      [`formErrors.${field}`]: ''
    })
  },

  onGradeChange(e) {
    const gradeIndex = parseInt(e.detail.value, 10)
    this.setData({
      gradeIndex,
      'form.studentGrade': mock.GRADE_OPTIONS[gradeIndex] || '',
      'formErrors.studentGrade': ''
    })
  },

  validateForm() {
    const { form } = this.data
    const formErrors = {}

    if (!form.studentName.trim()) formErrors.studentName = '请输入学生姓名'
    else if (form.studentName.trim().length < 2 || form.studentName.trim().length > 20) {
      formErrors.studentName = '姓名长度为 2～20 字'
    }

    if (form.studentAge) {
      const age = parseInt(form.studentAge, 10)
      if (isNaN(age) || age < 3 || age > 18) {
        formErrors.studentAge = '年龄范围为 3～18 岁'
      }
    }

    this.setData({ formErrors })
    return Object.keys(formErrors).length === 0
  },

  onFormCancel() {
    this.setTabBarVisible(true)
    this.setData({
      formVisible: false,
      editingStudent: null
    })
    this.resetForm()
  },

  onFormSubmit() {
    if (!this.validateForm()) return

    const { form, formMode, editingStudent } = this.data
    const data = {
      studentName: form.studentName.trim(),
      studentAge: form.studentAge ? parseInt(form.studentAge, 10) : undefined,
      studentGrade: form.studentGrade || undefined
    }

    if (formMode === 'add') {
      mock.addStudent(data)
    } else if (editingStudent) {
      mock.updateStudent(editingStudent.id, data)
    }

    this.setTabBarVisible(true)
    this.setData({
      formVisible: false,
      editingStudent: null
    })
    this.resetForm()
    this.loadStudents()
    wx.showToast({ title: '保存成功', icon: 'success' })
  }
})
