const auth = require('../../../utils/auth')
const wordLib = require('../../../utils/wordLib')
const wordExcel = require('../../../utils/wordExcel')

let batchRowSeq = 0

const createEmptyBatchRow = () => ({
  _id: `br_${Date.now()}_${batchRowSeq += 1}`,
  word: '',
  meaning: '',
  distractorsText: '',
  phonetic: '',
  enabled: true
})

const createDefaultBatchRows = () => [
  createEmptyBatchRow(),
  createEmptyBatchRow(),
  createEmptyBatchRow()
]

Page({
  data: {
    words: [],
    formVisible: false,
    formMode: 'add',
    editingWord: null,
    form: {
      word: '',
      meaning: '',
      distractorsText: '',
      phonetic: '',
      enabled: true
    },
    formErrors: {},
    batchMode: false,
    selectedIds: {},
    selectedCount: 0,
    allSelected: false,
    batchAddVisible: false,
    batchAddRows: [],
    batchAddError: '',
    uploadVisible: false,
    uploadStep: 1,
    templateDownloaded: false,
    uploading: false
  },

  onShow() {
    if (!auth.guardPage('teacher')) return
    this.loadWords()
  },

  loadWords() {
    const words = wordLib.getAll().map((item) => ({
      ...item,
      distractorsDisplay: (item.distractors || []).join('、') || '无'
    }))
    this.setData({ words })
  },

  preventMove() {},

  resetForm() {
    this.setData({
      form: {
        word: '',
        meaning: '',
        distractorsText: '',
        phonetic: '',
        enabled: true
      },
      formErrors: {}
    })
  },

  onAdd() {
    this.resetForm()
    this.setData({
      formVisible: true,
      formMode: 'add',
      editingWord: null
    })
  },

  onEdit(e) {
    const { id } = e.currentTarget.dataset
    const word = wordLib.getById(id)
    if (!word) return

    this.setData({
      formVisible: true,
      formMode: 'edit',
      editingWord: word,
      form: {
        word: word.word,
        meaning: word.meaning,
        distractorsText: (word.distractors || []).join('、'),
        phonetic: word.phonetic || '',
        enabled: word.enabled !== false
      },
      formErrors: {}
    })
  },

  onDelete(e) {
    const { id, word } = e.currentTarget.dataset
    wx.showModal({
      title: '确认删除',
      content: `确定删除单词「${word}」吗？`,
      confirmColor: '#ff3b30',
      success: (res) => {
        if (res.confirm) {
          wordLib.deleteWord(id)
          this.loadWords()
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

  onEnabledChange(e) {
    this.setData({ 'form.enabled': e.detail.value })
  },

  parseDistractors(text) {
    return text
      .split(/[、,，]/)
      .map((item) => item.trim())
      .filter(Boolean)
  },

  validateForm() {
    const { form } = this.data
    const formErrors = {}

    if (!form.word.trim()) formErrors.word = '请输入单词'
    if (!form.meaning.trim()) formErrors.meaning = '请输入释义'

    this.setData({ formErrors })
    return Object.keys(formErrors).length === 0
  },

  onFormCancel() {
    this.setData({ formVisible: false, editingWord: null })
    this.resetForm()
  },

  onFormSubmit() {
    if (!this.validateForm()) return

    const { form, formMode, editingWord } = this.data
    const data = {
      word: form.word.trim(),
      meaning: form.meaning.trim(),
      distractors: this.parseDistractors(form.distractorsText),
      phonetic: form.phonetic.trim(),
      enabled: form.enabled
    }

    if (formMode === 'add') {
      wordLib.addWord(data)
    } else if (editingWord) {
      wordLib.updateWord(editingWord.id, data)
    }

    this.setData({ formVisible: false, editingWord: null })
    this.resetForm()
    this.loadWords()
    wx.showToast({ title: '保存成功', icon: 'success' })
  },

  onToggleBatchMode() {
    if (!this.data.words.length) {
      wx.showToast({ title: '暂无单词可删除', icon: 'none' })
      return
    }

    this.setData({
      batchMode: true,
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
    const allSelected = selectedCount === this.data.words.length && this.data.words.length > 0

    this.setData({ selectedIds, selectedCount, allSelected })
  },

  onToggleSelectAll() {
    const { allSelected, words } = this.data
    const nextSelected = !allSelected
    const selectedIds = {}

    if (nextSelected) {
      words.forEach((item) => {
        selectedIds[item.id] = true
      })
    }

    this.setData({
      selectedIds,
      selectedCount: nextSelected ? words.length : 0,
      allSelected: nextSelected && words.length > 0
    })
  },

  onBatchDelete() {
    const { selectedCount, selectedIds } = this.data

    if (selectedCount === 0) {
      wx.showToast({ title: '请先选择单词', icon: 'none' })
      return
    }

    const ids = Object.keys(selectedIds).filter((id) => selectedIds[id])
    wx.showModal({
      title: '批量删除',
      content: `确定删除选中的 ${ids.length} 个单词吗？`,
      confirmColor: '#ff3b30',
      success: (res) => {
        if (res.confirm) {
          wordLib.deleteWordsBatch(ids)
          this.setData({
            batchMode: false,
            selectedIds: {},
            selectedCount: 0,
            allSelected: false
          })
          this.loadWords()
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

  onBatchAddRowEnabledChange(e) {
    const { index } = e.currentTarget.dataset
    this.setData({
      [`batchAddRows[${index}].enabled`]: e.detail.value,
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
    const { batchAddRows } = this.data
    const { items, errors } = wordExcel.parseBatchRows(batchAddRows)

    const hasContent = batchAddRows.some((row) =>
      [row.word, row.meaning, row.distractorsText, row.phonetic].some((value) => String(value || '').trim())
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
      this.setData({ batchAddError: '未识别到有效单词，请检查填写内容' })
      return
    }

    wordLib.addWordsBatch(items)
    this.setData({
      batchAddVisible: false,
      batchAddRows: [],
      batchAddError: ''
    })
    this.loadWords()
    wx.showToast({ title: `成功添加 ${items.length} 个`, icon: 'success' })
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
    wordExcel.downloadTemplate()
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
    wordExcel.chooseAndParseExcel()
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
          content: `共识别到 ${items.length} 个单词，确定导入吗？`,
          success: (res) => {
            if (res.confirm) {
              wordLib.addWordsBatch(items)
              this.setData({
                uploadVisible: false,
                uploadStep: 1,
                templateDownloaded: false
              })
              this.loadWords()
              wx.showToast({ title: `成功导入 ${items.length} 个`, icon: 'success' })
            }
          }
        })
      })
      .catch((err) => {
        this.setData({ uploading: false })
        if (err && err.errMsg && err.errMsg.indexOf('cancel') !== -1) return
        wx.showToast({ title: '文件读取失败', icon: 'none' })
      })
  }
})
