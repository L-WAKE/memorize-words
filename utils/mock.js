const storage = require('./storage')

const KEYS = {
  STUDENTS: 'mock_students',
  WORD_LIB: 'mock_word_lib',
  LEARN_RECORDS: 'mock_learn_records',
  REVIEW_POOL: 'mock_review_pool',
  TEACHER_PROFILE: 'mock_teacher_profile',
  STUDENT_PROFILE: 'mock_student_profile',
  TEACHER_PASSWORD: 'mock_teacher_password',
  STUDENT_PASSWORD: 'mock_student_password',
  INIT_FLAG: 'mock_initialized_v2',
  EVALUATIONS: 'mock_evaluations'
}

const GRADE_OPTIONS = [
  '幼儿园小班',
  '幼儿园中班',
  '幼儿园大班',
  '一年级',
  '二年级',
  '三年级',
  '四年级',
  '五年级',
  '六年级',
  '初一',
  '初二',
  '初三'
]

const DEFAULT_STUDENTS = [
  { id: '1', studentName: '张小明', studentAge: 8, studentGrade: '二年级' },
  { id: '2', studentName: '李小红', studentAge: 9, studentGrade: '三年级' }
]

const DEFAULT_WORD_LIB = [
  {
    id: 'word1',
    word: 'apple',
    meaning: '苹果',
    distractors: ['香蕉', '橙子', '梨'],
    phonetic: '/ˈæpl/',
    enabled: true
  },
  {
    id: 'word2',
    word: 'book',
    meaning: '书',
    distractors: ['笔', '桌子', '椅子'],
    phonetic: '/bʊk/',
    enabled: true
  },
  {
    id: 'word3',
    word: 'cat',
    meaning: '猫',
    distractors: ['狗', '鸟', '鱼'],
    phonetic: '/kæt/',
    enabled: true
  },
  {
    id: 'word4',
    word: 'dog',
    meaning: '狗',
    distractors: ['猫', '兔子', '马'],
    phonetic: '/dɒɡ/',
    enabled: true
  }
]

const DEFAULT_TEACHER_PROFILE = {
  role: 'teacher',
  nickname: '李老师',
  avatar: ''
}

const DEFAULT_STUDENT_PROFILE = {
  role: 'student',
  studentId: '1',
  displayName: '张小明',
  avatar: ''
}

const buildDefaultRecords = () => {
  const dateUtil = require('./date')
  const today = dateUtil.today()
  return [
    {
      id: 'r1',
      studentId: '1',
      date: today,
      wordId: 'word1',
      word: 'apple',
      meaning: '苹果',
      status: 'passed',
      createdAt: new Date().toISOString()
    },
    {
      id: 'r2',
      studentId: '1',
      date: today,
      wordId: 'word2',
      word: 'book',
      meaning: '书',
      status: 'unknown',
      createdAt: new Date().toISOString()
    }
  ]
}

const initMockData = () => {
  if (storage.get(KEYS.INIT_FLAG)) return

  storage.set(KEYS.STUDENTS, DEFAULT_STUDENTS)
  storage.set(KEYS.WORD_LIB, DEFAULT_WORD_LIB)
  storage.set(KEYS.LEARN_RECORDS, buildDefaultRecords())
  storage.set(KEYS.REVIEW_POOL, { '1': ['word2'], '2': [] })
  storage.set(KEYS.TEACHER_PROFILE, DEFAULT_TEACHER_PROFILE)
  storage.set(KEYS.STUDENT_PROFILE, DEFAULT_STUDENT_PROFILE)
  storage.set(KEYS.TEACHER_PASSWORD, '123456')
  storage.set(KEYS.STUDENT_PASSWORD, '123456')
  storage.set(KEYS.INIT_FLAG, true)
}

const generateId = () => `${Date.now()}_${Math.floor(Math.random() * 1000)}`

const getStudents = () => storage.get(KEYS.STUDENTS, [])

const saveStudents = (students) => {
  storage.set(KEYS.STUDENTS, students)
}

const addStudent = (student) => {
  const students = getStudents()
  const newStudent = { ...student, id: generateId() }
  students.push(newStudent)
  saveStudents(students)
  return newStudent
}

const updateStudent = (id, data) => {
  const students = getStudents()
  const index = students.findIndex((s) => s.id === id)
  if (index === -1) return null
  students[index] = { ...students[index], ...data, id }
  saveStudents(students)
  return students[index]
}

const deleteStudent = (id) => {
  const students = getStudents().filter((s) => s.id !== id)
  saveStudents(students)
  return students
}

const getStudentById = (id) => getStudents().find((s) => s.id === id) || null

const getTeacherProfile = () => storage.get(KEYS.TEACHER_PROFILE, DEFAULT_TEACHER_PROFILE)

const getStudentProfile = () => storage.get(KEYS.STUDENT_PROFILE, DEFAULT_STUDENT_PROFILE)

const saveTeacherProfile = (profile) => {
  storage.set(KEYS.TEACHER_PROFILE, { ...getTeacherProfile(), ...profile })
}

const saveStudentProfile = (profile) => {
  storage.set(KEYS.STUDENT_PROFILE, { ...getStudentProfile(), ...profile })
}

const getPassword = (role) => {
  return role === 'teacher'
    ? storage.get(KEYS.TEACHER_PASSWORD, '123456')
    : storage.get(KEYS.STUDENT_PASSWORD, '123456')
}

const updatePassword = (role, newPassword) => {
  const key = role === 'teacher' ? KEYS.TEACHER_PASSWORD : KEYS.STUDENT_PASSWORD
  storage.set(key, newPassword)
}

module.exports = {
  KEYS,
  GRADE_OPTIONS,
  initMockData,
  getStudents,
  saveStudents,
  addStudent,
  updateStudent,
  deleteStudent,
  getStudentById,
  getTeacherProfile,
  getStudentProfile,
  saveTeacherProfile,
  saveStudentProfile,
  getPassword,
  updatePassword
}
