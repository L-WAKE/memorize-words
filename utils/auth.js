const storage = require('./storage')
const mock = require('./mock')

const SESSION_KEY = 'user_session'

const ACCOUNTS = {
  teacher: { username: 'teacher', password: '123456' },
  student: { username: 'student', password: '123456', studentId: '1' }
}

const login = (role, username, password) => {
  const account = ACCOUNTS[role]
  if (!account) return { success: false, message: '无效的角色' }

  const storedPassword = mock.getPassword(role)
  const validUser = username === account.username
  const validPass = password === account.password || password === storedPassword

  if (!validUser || !validPass) {
    return { success: false, message: '账号或密码错误' }
  }

  const session = {
    role,
    username,
    studentId: role === 'student' ? account.studentId : '',
    loginAt: Date.now()
  }
  storage.set(SESSION_KEY, session)
  return { success: true, session }
}

const logout = () => {
  storage.remove(SESSION_KEY)
}

const getSession = () => storage.get(SESSION_KEY)

const isLoggedIn = () => !!getSession()

const checkAuth = (requiredRole) => {
  const session = getSession()
  if (!session) return false
  if (requiredRole && session.role !== requiredRole) return false
  return true
}

const getHomePath = (role) => {
  if (role === 'teacher') return '/pages/teacher/home/home'
  return '/pages/student/learn/learn'
}

const guardPage = (requiredRole) => {
  const session = getSession()
  if (!session) {
    wx.reLaunch({ url: '/pages/login/login' })
    return false
  }
  if (requiredRole && session.role !== requiredRole) {
    wx.switchTab({ url: getHomePath(session.role) })
    return false
  }
  return true
}

const guardLogin = () => {
  const session = getSession()
  if (!session) {
    wx.reLaunch({ url: '/pages/login/login' })
    return null
  }
  return session
}

const getStudentId = () => {
  const session = getSession()
  if (!session || session.role !== 'student') return ''
  return session.studentId || mock.getStudentProfile().studentId || '1'
}

const getDefaultCredentials = (role) => {
  const account = ACCOUNTS[role]
  if (!account) return { username: '', password: '' }
  return { username: account.username, password: account.password }
}

module.exports = {
  login,
  logout,
  getSession,
  isLoggedIn,
  checkAuth,
  getHomePath,
  guardPage,
  guardLogin,
  getStudentId,
  getDefaultCredentials,
  SESSION_KEY
}
