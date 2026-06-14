const auth = require('../utils/auth')

Component({
  data: {
    selected: 0,
    role: '',
    list: [],
    show: true
  },

  methods: {
    updateTabBar() {
      const session = auth.getSession()
      if (!session) {
        this.setData({ list: [], role: '' })
        return
      }

      const role = session.role
      const list = role === 'teacher'
        ? [
            { pagePath: '/pages/teacher/home/home', text: '首页', icon: '⌂' },
            { pagePath: '/pages/teacher/mine/mine', text: '我的', icon: 'user' }
          ]
        : [
            { pagePath: '/pages/student/learn/learn', text: '记单词', icon: '✎' },
            { pagePath: '/pages/student/records/records', text: '记录', icon: '☰' },
            { pagePath: '/pages/student/mine/mine', text: '我的', icon: 'user' }
          ]

      const pages = getCurrentPages()
      const current = pages[pages.length - 1]
      const route = current ? `/${current.route}` : ''
      const selected = list.findIndex((item) => item.pagePath === route)

      this.setData({
        role,
        list,
        selected: selected >= 0 ? selected : 0,
        show: true
      })
    },

    hide() {
      this.setData({ show: false })
    },

    show() {
      this.setData({ show: true })
    },

    switchTab(e) {
      const { path, index } = e.currentTarget.dataset
      if (this.data.selected === index) return
      wx.switchTab({ url: path })
    }
  }
})
