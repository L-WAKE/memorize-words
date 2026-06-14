const storage = require('./storage')
const mock = require('./mock')

const KEY = 'mock_evaluations'
const CONTENT_MAX = 200

const REWARD_OPTIONS = [
  { id: '', label: '无奖励', emoji: '' },
  { id: 'smile', label: '开心', emoji: '😊' },
  { id: 'heart', label: '爱心', emoji: '❤️' },
  { id: 'star', label: '星星', emoji: '⭐' },
  { id: 'thumb', label: '点赞', emoji: '👍' },
  { id: 'flower', label: '小花', emoji: '🌸' }
]

const generateId = () => `${Date.now()}_${Math.floor(Math.random() * 1000)}`

const getRewardEmoji = (rewardId) => {
  const item = REWARD_OPTIONS.find((r) => r.id === rewardId)
  return item ? item.emoji : ''
}

const formatRecord = (item) => {
  if (!item) return null
  const dateSource = item.updatedAt || item.createdAt || ''
  return {
    ...item,
    rewardEmoji: getRewardEmoji(item.reward),
    dateLabel: dateSource ? dateSource.slice(0, 10) : ''
  }
}

const normalizeMap = (raw) => {
  if (!raw) return {}
  if (Array.isArray(raw)) {
    const map = {}
    raw
      .sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt))
      .forEach((item) => {
        map[item.studentId] = item
      })
    return map
  }
  return raw
}

const getMap = () => normalizeMap(storage.get(KEY, {}))

const saveMap = (map) => {
  storage.set(KEY, map)
}

const getByStudentId = (studentId) => {
  const map = getMap()
  return formatRecord(map[studentId] || null)
}

const saveEvaluation = (studentId, data) => {
  const content = (data.content || '').trim()
  if (!content) return { ok: false, message: '请输入评价内容' }
  if (content.length > CONTENT_MAX) return { ok: false, message: `评价不超过 ${CONTENT_MAX} 字` }

  const reward = data.reward || ''
  const teacher = mock.getTeacherProfile()
  const map = getMap()
  const existing = map[studentId]
  const now = new Date().toISOString()

  const record = existing
    ? {
        ...existing,
        content,
        reward,
        teacherName: teacher.nickname || '老师',
        updatedAt: now
      }
    : {
        id: generateId(),
        studentId,
        content,
        reward,
        teacherName: teacher.nickname || '老师',
        createdAt: now,
        updatedAt: now
      }

  map[studentId] = record
  saveMap(map)
  return { ok: true, record: formatRecord(record), isNew: !existing }
}

const deleteEvaluation = (studentId) => {
  const map = getMap()
  delete map[studentId]
  saveMap(map)
  return map
}

module.exports = {
  CONTENT_MAX,
  REWARD_OPTIONS,
  getRewardEmoji,
  getByStudentId,
  saveEvaluation,
  deleteEvaluation
}
