const auth = require('../../../utils/auth')
const learn = require('../../../utils/learn')
const dateUtil = require('../../../utils/date')

Page({
  data: {
    selectedDate: '',
    recordList: [],
    stats: {
      todayPassed: 0,
      todayFailed: 0,
      todayUnknown: 0,
      todayReview: 0,
      totalPassed: 0
    },
    availableDates: []
  },

  onShow() {
    if (!auth.guardPage('student')) return
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().updateTabBar()
    }
    this.loadData()
  },

  loadData() {
    const studentId = auth.getStudentId()
    const stats = learn.getStats(studentId)
    const allRecords = learn.getRecordsByStudent(studentId)

    const dateSet = new Set(allRecords.map((r) => r.date))
    dateSet.add(dateUtil.today())
    const availableDates = Array.from(dateSet).sort((a, b) => b.localeCompare(a))

    let selectedDate = this.data.selectedDate
    if (!selectedDate || !dateSet.has(selectedDate)) {
      selectedDate = availableDates[0] || dateUtil.today()
    }

    const recordList = learn.getRecordsByDate(studentId, selectedDate).map((item) => ({
      ...item,
      statusLabel: learn.getStatusLabel(item.status),
      statusClass: learn.getStatusClass(item.status),
      timeDisplay: item.createdAt ? item.createdAt.slice(11, 16) : ''
    }))

    this.setData({
      selectedDate,
      recordList,
      stats,
      availableDates
    })
  },

  onDateChange(e) {
    this.setData({ selectedDate: e.detail.value })
    const studentId = auth.getStudentId()
    const recordList = learn.getRecordsByDate(studentId, e.detail.value).map((item) => ({
      ...item,
      statusLabel: learn.getStatusLabel(item.status),
      statusClass: learn.getStatusClass(item.status),
      timeDisplay: item.createdAt ? item.createdAt.slice(11, 16) : ''
    }))
    this.setData({ recordList })
  }
})
