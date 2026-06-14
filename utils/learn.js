const storage = require('./storage')
const mock = require('./mock')
const wordLib = require('./wordLib')
const dateUtil = require('./date')

const STATUS_LABELS = {
  passed: '过关',
  failed: '验证失败',
  unknown: '不认识'
}

const getAllRecords = () => storage.get(mock.KEYS.LEARN_RECORDS, [])

const saveRecords = (records) => {
  storage.set(mock.KEYS.LEARN_RECORDS, records)
}

const getReviewPool = () => storage.get(mock.KEYS.REVIEW_POOL, {})

const saveReviewPool = (pool) => {
  storage.set(mock.KEYS.REVIEW_POOL, pool)
}

const getStudentReviewPool = (studentId) => {
  const pool = getReviewPool()
  return pool[studentId] || []
}

const addToReviewPool = (studentId, wordId) => {
  const pool = getReviewPool()
  const list = pool[studentId] || []
  if (!list.includes(wordId)) {
    list.push(wordId)
    pool[studentId] = list
    saveReviewPool(pool)
  }
}

const removeFromReviewPool = (studentId, wordId) => {
  const pool = getReviewPool()
  const list = (pool[studentId] || []).filter((id) => id !== wordId)
  pool[studentId] = list
  saveReviewPool(pool)
}

const getRecordsByDate = (studentId, date) => {
  return getAllRecords()
    .filter((item) => item.studentId === studentId && item.date === date)
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
}

const getRecordsByStudent = (studentId) => {
  return getAllRecords()
    .filter((item) => item.studentId === studentId)
    .sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date)
      return (b.createdAt || '').localeCompare(a.createdAt || '')
    })
}

const getTodayPassedCount = (studentId) => {
  const today = dateUtil.today()
  return getRecordsByDate(studentId, today).filter((r) => r.status === 'passed').length
}

const getStats = (studentId) => {
  const today = dateUtil.today()
  const todayRecords = getRecordsByDate(studentId, today)
  const allRecords = getRecordsByStudent(studentId)
  const reviewCount = getStudentReviewPool(studentId).length

  return {
    todayPassed: todayRecords.filter((r) => r.status === 'passed').length,
    todayFailed: todayRecords.filter((r) => r.status === 'failed').length,
    todayUnknown: todayRecords.filter((r) => r.status === 'unknown').length,
    todayReview: reviewCount,
    totalPassed: allRecords.filter((r) => r.status === 'passed').length
  }
}

const addRecord = (studentId, wordItem, status) => {
  const records = getAllRecords()
  const record = {
    id: `r_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    studentId,
    date: dateUtil.today(),
    wordId: wordItem.id,
    word: wordItem.word,
    meaning: wordItem.meaning,
    status,
    createdAt: new Date().toISOString()
  }
  records.push(record)
  saveRecords(records)

  if (status === 'passed') {
    removeFromReviewPool(studentId, wordItem.id)
  } else {
    addToReviewPool(studentId, wordItem.id)
  }

  return record
}

const updateRecord = (id, data) => {
  const records = getAllRecords()
  const index = records.findIndex((item) => item.id === id)
  if (index === -1) return null
  records[index] = { ...records[index], ...data, id: records[index].id }
  saveRecords(records)
  return records[index]
}

const deleteRecords = (ids) => {
  const idSet = new Set(ids)
  const records = getAllRecords().filter((item) => !idSet.has(item.id))
  saveRecords(records)
  return records
}

const addRecordManual = (studentId, date, data) => {
  const records = getAllRecords()
  const wordText = (data.word || '').trim()
  const meaning = (data.meaning || '').trim()
  const status = data.status || 'passed'

  if (!wordText || !meaning) return null

  const exists = records.some(
    (item) => item.studentId === studentId && item.date === date && item.word === wordText
  )
  if (exists) return { duplicate: true }

  const record = {
    id: `r_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    studentId,
    date,
    wordId: data.wordId || '',
    word: wordText,
    meaning,
    status,
    createdAt: new Date().toISOString()
  }
  records.push(record)
  saveRecords(records)
  return record
}

const addRecordsBatch = (studentId, date, items) => {
  if (!Array.isArray(items) || !items.length) {
    return { added: [], skipped: [] }
  }

  const added = []
  const skipped = []

  items.forEach((data) => {
    const result = addRecordManual(studentId, date, data)
    if (result && result.duplicate) {
      skipped.push(data.word)
    } else if (result) {
      added.push(result)
    }
  })

  return { added, skipped }
}

const buildPracticeQueue = (studentId) => {
  const enabledWords = wordLib.getEnabled()
  const reviewIds = getStudentReviewPool(studentId)
  const today = dateUtil.today()
  const todayRecords = getRecordsByDate(studentId, today)
  const todayPassedIds = new Set(
    todayRecords.filter((r) => r.status === 'passed').map((r) => r.wordId)
  )

  const queue = []
  const added = new Set()

  reviewIds.forEach((wordId) => {
    const word = wordLib.getById(wordId)
    if (word && word.enabled && !added.has(wordId)) {
      queue.push(word)
      added.add(wordId)
    }
  })

  enabledWords.forEach((word) => {
    if (!added.has(word.id) && !todayPassedIds.has(word.id)) {
      queue.push(word)
      added.add(word.id)
    }
  })

  return queue
}

const getStatusLabel = (status) => STATUS_LABELS[status] || status

const getStatusClass = (status) => {
  if (status === 'passed') return 'badge--passed'
  if (status === 'failed') return 'badge--failed'
  return 'badge--unknown'
}

module.exports = {
  STATUS_LABELS,
  getAllRecords,
  getRecordsByDate,
  getRecordsByStudent,
  getTodayPassedCount,
  getStats,
  addRecord,
  updateRecord,
  deleteRecords,
  addRecordManual,
  addRecordsBatch,
  buildPracticeQueue,
  getStudentReviewPool,
  getStatusLabel,
  getStatusClass
}
