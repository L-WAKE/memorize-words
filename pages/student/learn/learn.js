const auth = require('../../../utils/auth')
const learn = require('../../../utils/learn')
const wordLib = require('../../../utils/wordLib')

Page({
  data: {
    phase: 'word',
    currentWord: null,
    queue: [],
    currentIndex: 0,
    totalCount: 0,
    options: [],
    selectedOption: '',
    answerLocked: false,
    feedbackTitle: '',
    feedbackMeaning: '',
    feedbackPhonetic: '',
    summary: {
      passed: 0,
      failed: 0,
      unknown: 0
    },
    sessionStats: {
      passed: 0,
      failed: 0,
      unknown: 0
    }
  },

  onShow() {
    if (!auth.guardPage('student')) return
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().updateTabBar()
    }
    if (!this._initialized) {
      this._initialized = true
      this.initPractice()
    }
  },

  initPractice() {
    const studentId = auth.getStudentId()
    const queue = learn.buildPracticeQueue(studentId)

    if (!queue.length) {
      this.setData({
        phase: 'empty',
        currentWord: null,
        queue: [],
        currentIndex: 0,
        totalCount: 0
      })
      return
    }

    this.setData({
      phase: 'word',
      queue,
      currentIndex: 0,
      totalCount: queue.length,
      sessionStats: { passed: 0, failed: 0, unknown: 0 },
      selectedOption: '',
      answerLocked: false
    })
    this.showWordAt(0)
  },

  showWordAt(index) {
    const { queue } = this.data
    if (index >= queue.length) {
      this.showSummary()
      return
    }

    const currentWord = queue[index]
    this.setData({
      phase: 'word',
      currentIndex: index,
      currentWord,
      selectedOption: '',
      answerLocked: false,
      options: []
    })
  },

  onPlaySound() {
    const { currentWord } = this.data
    if (!currentWord) return
    wx.showToast({
      title: currentWord.phonetic ? `播放读音 ${currentWord.phonetic}` : '播放读音',
      icon: 'none'
    })
  },

  onKnow() {
    const { currentWord } = this.data
    if (!currentWord) return

    const options = wordLib.generateQuizOptions(currentWord)
    this.setData({
      phase: 'verify',
      options,
      selectedOption: '',
      answerLocked: false
    })
  },

  onUnknown() {
    const { currentWord, sessionStats } = this.data
    if (!currentWord) return

    const studentId = auth.getStudentId()
    learn.addRecord(studentId, currentWord, 'unknown')

    this.setData({
      phase: 'feedback',
      feedbackTitle: '不认识',
      feedbackMeaning: currentWord.meaning,
      feedbackPhonetic: currentWord.phonetic || '',
      sessionStats: {
        ...sessionStats,
        unknown: sessionStats.unknown + 1
      }
    })
  },

  onSelectOption(e) {
    if (this.data.answerLocked) return
    const { option } = e.currentTarget.dataset
    this.setData({ selectedOption: option })
    this.submitAnswer(option)
  },

  submitAnswer(option) {
    const { currentWord, sessionStats } = this.data
    if (!currentWord) return

    const studentId = auth.getStudentId()
    const isCorrect = option === currentWord.meaning

    this.setData({ answerLocked: true })

    if (isCorrect) {
      learn.addRecord(studentId, currentWord, 'passed')
      wx.showToast({ title: '回答正确', icon: 'success' })
      setTimeout(() => {
        this.setData({
          sessionStats: {
            ...sessionStats,
            passed: sessionStats.passed + 1
          }
        })
        this.goNext()
      }, 600)
    } else {
      learn.addRecord(studentId, currentWord, 'failed')
      this.setData({
        phase: 'feedback',
        feedbackTitle: '回答错误',
        feedbackMeaning: currentWord.meaning,
        feedbackPhonetic: currentWord.phonetic || '',
        sessionStats: {
          ...sessionStats,
          failed: sessionStats.failed + 1
        }
      })
    }
  },

  onNext() {
    this.goNext()
  },

  goNext() {
    const nextIndex = this.data.currentIndex + 1
    if (nextIndex >= this.data.queue.length) {
      this.showSummary()
    } else {
      this.showWordAt(nextIndex)
    }
  },

  showSummary() {
    const { sessionStats } = this.data
    this.setData({
      phase: 'summary',
      summary: { ...sessionStats }
    })
  },

  onRestart() {
    this.initPractice()
  }
})