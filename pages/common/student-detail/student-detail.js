const auth = require('../../../utils/auth')
const mock = require('../../../utils/mock')
const learn = require('../../../utils/learn')
const evaluation = require('../../../utils/evaluation')
const recordExcel = require('../../../utils/recordExcel')
const dateUtil = require('../../../utils/date')

const STATUS_OPTIONS = [
  { value: 'passed', label: '过关' },
  { value: 'failed', label: '验证失败' },
  { value: 'unknown', label: '不认识' }
]

let batchRowSeq = 0

const createEmptyBatchRow = () => ({
  _id: `rr_${Date.now()}_${batchRowSeq += 1}`,
  word: '',
  meaning: '',
  status: 'passed',
  statusIndex: 0
})

const createDefaultBatchRows = () => [
  createEmptyBatchRow(),
  createEmptyBatchRow(),
  createEmptyBatchRow()
]

Page({
  data: {
    studentId: '',
    studentName: '',
    studentAge: 0,
    studentGrade: '',
    activeTab: 'records',
    isTeacher: true,
    evaluation: null,
    hasEvaluation: false,
    evalFormVisible: false,
    evalFormMode: 'add',
    evalContent: '',
    evalReward: '',
    evalRewardIndex: 0,
    evalError: '',
    rewardOptions: evaluation.REWARD_OPTIONS,
    contentMax: evaluation.CONTENT_MAX,
    selectedDate: '',
    recordCount: 0,
    passedCount: 0,
    recordList: [],
    batchMode: false,
    selectedIds: {},
    selectedCount: 0,
    allSelected: false,
    recordFormVisible: false,
    recordFormMode: 'add',
    editingRecordId: '',
    wordInput: '',
    meaningInput: '',
    statusInput: 'passed',
    statusIndex: 0,
    statusOptions: STATUS_OPTIONS,
    recordError: '',
    batchAddVisible: false,
    batchAddRows: [],
    batchAddError: '',
    uploadVisible: false,
    uploadStep: 1,
    templateDownloaded: false,
    uploading: false
  },

  onLoad(options) {
    const session = auth.guardLogin()
    if (!session) return

    if (session.role !== 'teacher') {
      wx.showToast({ title: '无权查看', icon: 'none' })
      setTimeout(() => wx.navigateBack(), 800)
      return
    }

    const studentId = options.studentId || ''
    if (!studentId) {
      wx.showToast({ title: '学生信息无效', icon: 'none' })
      setTimeout(() => wx.navigateBack(), 800)
      return
    }

    const student = mock.getStudentById(studentId)
    if (!student) {
      wx.showToast({ title: '学生不存在', icon: 'none' })
      setTimeout(() => wx.navigateBack(), 800)
      return
    }

    wx.setNavigationBarTitle({ title: `${student.studentName} · 记单词记录` })

    const activeTab = options.tab === 'evaluation' ? 'evaluation' : 'records'

    this.setData({
      studentId,
      studentName: student.studentName,
      studentAge: student.studentAge || 0,
      studentGrade: student.studentGrade || '',
      selectedDate: dateUtil.today(),
      activeTab
    })

    this.loadRecordList()
    this.loadEvaluations()

    if (activeTab === 'evaluation' && !evaluation.getByStudentId(studentId)) {
      setTimeout(() => this.onOpenEvalForm(), 300)
    }
  },

  loadEvaluations() {
    const { studentId } = this.data
    const current = evaluation.getByStudentId(studentId)
    this.setData({
      evaluation: current,
      hasEvaluation: !!current
    })
  },

  onSwitchTab(e) {
    const { tab } = e.currentTarget.dataset
    this.setData({ activeTab: tab })
  },

  onOpenEvalForm() {
    const { evaluation: current } = this.data
    if (current) {
      const rewardIndex = evaluation.REWARD_OPTIONS.findIndex((item) => item.id === (current.reward || ''))
      this.setData({
        evalFormVisible: true,
        evalFormMode: 'edit',
        evalContent: current.content || '',
        evalReward: current.reward || '',
        evalRewardIndex: rewardIndex >= 0 ? rewardIndex : 0,
        evalError: ''
      })
      return
    }

    this.setData({
      evalFormVisible: true,
      evalFormMode: 'add',
      evalContent: '',
      evalReward: '',
      evalRewardIndex: 0,
      evalError: ''
    })
  },

  onEvalInput(e) {
    this.setData({
      evalContent: e.detail.value,
      evalError: ''
    })
  },

  onEvalRewardChange(e) {
    const evalRewardIndex = parseInt(e.detail.value, 10)
    const reward = evaluation.REWARD_OPTIONS[evalRewardIndex]
    this.setData({
      evalRewardIndex,
      evalReward: reward ? reward.id : '',
      evalError: ''
    })
  },

  onSelectReward(e) {
    const { id, index } = e.currentTarget.dataset
    this.setData({
      evalReward: id,
      evalRewardIndex: parseInt(index, 10),
      evalError: ''
    })
  },

  onEvalFormCancel() {
    this.setData({
      evalFormVisible: false,
      evalContent: '',
      evalReward: '',
      evalError: ''
    })
  },

  onEvalFormSubmit() {
    const { studentId, evalContent, evalReward } = this.data
    const result = evaluation.saveEvaluation(studentId, {
      content: evalContent,
      reward: evalReward
    })

    if (!result.ok) {
      this.setData({ evalError: result.message })
      return
    }

    this.setData({
      evalFormVisible: false,
      evalContent: '',
      evalReward: '',
      evalError: ''
    })
    this.loadEvaluations()
    wx.showToast({ title: result.isNew ? '评价已保存' : '评价已更新', icon: 'success' })
  },

  loadRecordList() {
    const { studentId, selectedDate } = this.data
    const recordList = learn.getRecordsByDate(studentId, selectedDate).map((item) => ({
      ...item,
      statusLabel: learn.getStatusLabel(item.status),
      statusClass: learn.getStatusClass(item.status)
    }))
    const passedCount = recordList.filter((r) => r.status === 'passed').length

    this.setData({
      recordList,
      recordCount: recordList.length,
      passedCount,
      selectedIds: {},
      selectedCount: 0,
      allSelected: false
    })
  },

  onDateChange(e) {
    this.setData({
      selectedDate: e.detail.value,
      batchMode: false
    })
    this.loadRecordList()
  },

  onAddRecord() {
    this.setData({
      recordFormVisible: true,
      recordFormMode: 'add',
      editingRecordId: '',
      wordInput: '',
      meaningInput: '',
      statusInput: 'passed',
      statusIndex: 0,
      recordError: ''
    })
  },

  onEditRecord(e) {
    const { id, word, meaning, status } = e.currentTarget.dataset
    const statusIndex = STATUS_OPTIONS.findIndex((item) => item.value === status)
    this.setData({
      recordFormVisible: true,
      recordFormMode: 'edit',
      editingRecordId: id,
      wordInput: word,
      meaningInput: meaning || '',
      statusInput: status || 'passed',
      statusIndex: statusIndex >= 0 ? statusIndex : 0,
      recordError: ''
    })
  },

  onRecordInput(e) {
    const { field } = e.currentTarget.dataset
    this.setData({
      [field]: e.detail.value,
      recordError: ''
    })
  },

  onStatusChange(e) {
    const index = parseInt(e.detail.value, 10)
    this.setData({
      statusIndex: index,
      statusInput: STATUS_OPTIONS[index].value
    })
  },

  onRecordFormCancel() {
    this.setData({
      recordFormVisible: false,
      wordInput: '',
      meaningInput: '',
      recordError: ''
    })
  },

  onRecordFormSubmit() {
    const {
      wordInput, meaningInput, statusInput,
      recordFormMode, editingRecordId, studentId, selectedDate
    } = this.data
    const wordText = wordInput.trim()
    const meaning = meaningInput.trim()

    if (!wordText) {
      this.setData({ recordError: '请输入单词' })
      return
    }
    if (!meaning) {
      this.setData({ recordError: '请输入释义' })
      return
    }

    let result
    if (recordFormMode === 'add') {
      result = learn.addRecordManual(studentId, selectedDate, {
        word: wordText,
        meaning,
        status: statusInput
      })
    } else {
      result = learn.updateRecord(editingRecordId, {
        word: wordText,
        meaning,
        status: statusInput
      })
    }

    if (!result) {
      this.setData({ recordError: '保存失败，请重试' })
      return
    }
    if (result.duplicate) {
      this.setData({ recordError: '该日期已存在相同单词' })
      return
    }

    this.setData({
      recordFormVisible: false,
      wordInput: '',
      meaningInput: '',
      recordError: ''
    })
    this.loadRecordList()
    wx.showToast({ title: '保存成功', icon: 'success' })
  },

  onToggleBatchMode() {
    const batchMode = !this.data.batchMode
    this.setData({
      batchMode,
      selectedIds: {},
      selectedCount: 0,
      allSelected: false
    })
  },

  onToggleSelect(e) {
    const { id } = e.currentTarget.dataset
    const selectedIds = { ...this.data.selectedIds }
    selectedIds[id] = !selectedIds[id]
    const selectedCount = Object.keys(selectedIds).filter((key) => selectedIds[key]).length
    const allSelected = selectedCount === this.data.recordList.length && this.data.recordList.length > 0

    this.setData({ selectedIds, selectedCount, allSelected })
  },

  onToggleSelectAll() {
    const { allSelected, recordList } = this.data
    const nextSelected = !allSelected
    const selectedIds = {}

    if (nextSelected) {
      recordList.forEach((item) => {
        selectedIds[item.id] = true
      })
    }

    this.setData({
      selectedIds,
      selectedCount: nextSelected ? recordList.length : 0,
      allSelected: nextSelected && recordList.length > 0
    })
  },

  onBatchDelete() {
    const { selectedCount, selectedIds } = this.data

    if (selectedCount === 0) {
      wx.showToast({ title: '请先选择记录', icon: 'none' })
      return
    }

    const ids = Object.keys(selectedIds).filter((id) => selectedIds[id])
    wx.showModal({
      title: '批量删除',
      content: `确定删除选中的 ${ids.length} 条记录吗？`,
      confirmColor: '#ff3b30',
      success: (res) => {
        if (res.confirm) {
          learn.deleteRecords(ids)
          this.setData({ batchMode: false })
          this.loadRecordList()
          wx.showToast({ title: '删除成功', icon: 'success' })
        }
      }
    })
  },

  onCancelBatch() {
    this.setData({
      batchMode: false,
      selectedIds: {},
      selectedCount: 0,
      allSelected: false
    })
  },

  onOpenBatchAdd() {
    this.setData({
      batchAddVisible: true,
      batchAddRows: createDefaultBatchRows(),
      batchAddError: ''
    })
  },

  onBatchAddRowInput(e) {
    const { index, field } = e.currentTarget.dataset
    this.setData({
      [`batchAddRows[${index}].${field}`]: e.detail.value,
      batchAddError: ''
    })
  },

  onBatchAddRowStatusChange(e) {
    const { index } = e.currentTarget.dataset
    const statusIndex = parseInt(e.detail.value, 10)
    this.setData({
      [`batchAddRows[${index}].statusIndex`]: statusIndex,
      [`batchAddRows[${index}].status`]: STATUS_OPTIONS[statusIndex].value,
      batchAddError: ''
    })
  },

  onBatchAddAddRow() {
    this.setData({
      batchAddRows: [...this.data.batchAddRows, createEmptyBatchRow()],
      batchAddError: ''
    })
  },

  onBatchAddRemoveRow(e) {
    const { index } = e.currentTarget.dataset
    const rows = [...this.data.batchAddRows]
    if (rows.length <= 1) {
      this.setData({
        batchAddRows: [createEmptyBatchRow()],
        batchAddError: ''
      })
      return
    }
    rows.splice(index, 1)
    this.setData({ batchAddRows: rows, batchAddError: '' })
  },

  onBatchAddCancel() {
    this.setData({
      batchAddVisible: false,
      batchAddRows: [],
      batchAddError: ''
    })
  },

  onBatchAddSubmit() {
    const { batchAddRows, studentId, selectedDate } = this.data
    const { items, errors } = recordExcel.parseBatchRows(batchAddRows)

    const hasContent = batchAddRows.some((row) =>
      [row.word, row.meaning].some((value) => String(value || '').trim())
    )

    if (!hasContent) {
      this.setData({ batchAddError: '请至少填写一行单词和释义' })
      return
    }

    if (errors.length) {
      this.setData({ batchAddError: errors.slice(0, 3).join('；') })
      return
    }

    if (!items.length) {
      this.setData({ batchAddError: '未识别到有效记录，请检查填写内容' })
      return
    }

    this.finishBatchImport(items)
    this.setData({
      batchAddVisible: false,
      batchAddRows: [],
      batchAddError: ''
    })
  },

  onOpenUpload() {
    this.setData({
      uploadVisible: true,
      uploadStep: 1,
      templateDownloaded: false,
      uploading: false
    })
  },

  onUploadCancel() {
    this.setData({
      uploadVisible: false,
      uploadStep: 1,
      templateDownloaded: false,
      uploading: false
    })
  },

  onDownloadTemplate() {
    wx.showLoading({ title: '准备模板...' })
    recordExcel.downloadTemplate()
      .then(({ opened }) => {
        wx.hideLoading()
        this.setData({
          templateDownloaded: true,
          uploadStep: 2
        })
        if (opened) {
          wx.showToast({ title: '模板已打开', icon: 'success' })
        } else {
          wx.showModal({
            title: '模板已就绪',
            content: '模板文件已保存到本地。模拟器可能无法预览 Excel，请在真机上测试，或通过文件预览右上角菜单转发保存。',
            showCancel: false
          })
        }
      })
      .catch((err) => {
        wx.hideLoading()
        console.error('模板下载失败:', err)
        wx.showToast({ title: '模板下载失败', icon: 'none' })
      })
  },

  onChooseUploadFile() {
    if (!this.data.templateDownloaded) {
      wx.showToast({ title: '请先下载模板', icon: 'none' })
      return
    }

    this.setData({ uploading: true })
    recordExcel.chooseAndParseExcel()
      .then(({ items, errors }) => {
        this.setData({ uploading: false })

        if (errors.length) {
          wx.showModal({
            title: '文件校验失败',
            content: errors.slice(0, 5).join('\n'),
            showCancel: false
          })
          return
        }

        if (!items.length) {
          wx.showToast({ title: '文件中没有有效数据', icon: 'none' })
          return
        }

        wx.showModal({
          title: '确认导入',
          content: `共识别到 ${items.length} 条记录，确定导入到 ${this.data.selectedDate} 吗？`,
          success: (res) => {
            if (res.confirm) {
              this.finishBatchImport(items)
              this.setData({
                uploadVisible: false,
                uploadStep: 1,
                templateDownloaded: false
              })
            }
          }
        })
      })
      .catch((err) => {
        this.setData({ uploading: false })
        if (err && err.errMsg && err.errMsg.indexOf('cancel') !== -1) return
        wx.showToast({ title: '文件读取失败', icon: 'none' })
      })
  },

  finishBatchImport(items) {
    const { studentId, selectedDate } = this.data
    const { added, skipped } = learn.addRecordsBatch(studentId, selectedDate, items)
    this.loadRecordList()

    if (added.length === 0) {
      wx.showToast({ title: '所选单词均已存在', icon: 'none' })
      return
    }

    const title = skipped.length
      ? `成功添加 ${added.length} 条，跳过 ${skipped.length} 条重复`
      : `成功添加 ${added.length} 条`
    wx.showToast({ title, icon: 'success' })
  },

  preventMove() {}
})
