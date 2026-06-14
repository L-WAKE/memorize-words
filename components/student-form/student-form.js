const COMMENT_MAX = 200

Component({
  properties: {
    visible: { type: Boolean, value: false },
    mode: { type: String, value: 'add' },
    student: { type: Object, value: null }
  },

  data: {
    form: {
      studentName: '',
      studentAge: '',
      studentGrade: ''
    },
    errors: {},
    commentMax: COMMENT_MAX,
    gradeOptions: [],
    gradeIndex: -1
  },

  lifetimes: {
    attached() {
      const mock = require('../../utils/mock')
      this.setData({ gradeOptions: mock.GRADE_OPTIONS })
    }
  },

  observers: {
    visible(val) {
      if (val) this.initForm()
    },
    student() {
      if (this.data.visible) this.initForm()
    }
  },

  methods: {
    initForm() {
      const student = this.properties.student
      if (this.properties.mode === 'edit' && student) {
        const mock = require('../../utils/mock')
        const gradeIndex = mock.GRADE_OPTIONS.indexOf(student.studentGrade || '')
        this.setData({
          form: {
            studentName: student.studentName || '',
            studentAge: student.studentAge ? String(student.studentAge) : '',
            studentGrade: student.studentGrade || ''
          },
          errors: {},
          gradeIndex
        })
      } else {
        this.setData({
          form: {
            studentName: '',
            studentAge: '',
            studentGrade: ''
          },
          errors: {},
          gradeIndex: -1
        })
      }
    },

    onInput(e) {
      const { field } = e.currentTarget.dataset
      this.setData({
        [`form.${field}`]: e.detail.value,
        [`errors.${field}`]: ''
      })
    },

    onGradeChange(e) {
      const mock = require('../../utils/mock')
      const gradeIndex = parseInt(e.detail.value, 10)
      this.setData({
        gradeIndex,
        'form.studentGrade': mock.GRADE_OPTIONS[gradeIndex] || '',
        'errors.studentGrade': ''
      })
    },

    validate() {
      const { form } = this.data
      const errors = {}

      if (!form.studentName.trim()) errors.studentName = '请输入学生姓名'
      else if (form.studentName.trim().length < 2 || form.studentName.trim().length > 20) {
        errors.studentName = '姓名长度为 2～20 字'
      }

      if (form.studentAge) {
        const age = parseInt(form.studentAge, 10)
        if (isNaN(age) || age < 3 || age > 18) {
          errors.studentAge = '年龄范围为 3～18 岁'
        }
      }

      this.setData({ errors })
      return Object.keys(errors).length === 0
    },

    onCancel() {
      this.triggerEvent('cancel')
    },

    onSubmit() {
      if (!this.validate()) return

      const { form } = this.data
      this.triggerEvent('submit', {
        studentName: form.studentName.trim(),
        studentAge: form.studentAge ? parseInt(form.studentAge, 10) : undefined,
        studentGrade: form.studentGrade || undefined
      })
    },

    stopPropagation() {}
  }
})
