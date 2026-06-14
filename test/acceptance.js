/**
 * 本地逻辑自测脚本（模拟 storage，验证核心业务）
 * 运行: node test/acceptance.js
 */

const storageMap = {}

const storage = {
  get: (key, defaultValue = null) => {
    return storageMap[key] !== undefined ? storageMap[key] : defaultValue
  },
  set: (key, value) => {
    storageMap[key] = value
    return true
  },
  remove: (key) => {
    delete storageMap[key]
  }
}

// 注入 mock storage
require('module').Module._cache[require.resolve('../utils/storage')] = {
  exports: storage
}

const mock = require('../utils/mock')
const wordLib = require('../utils/wordLib')
const learn = require('../utils/learn')
const dateUtil = require('../utils/date')

let passed = 0
let failed = 0

const assert = (name, condition) => {
  if (condition) {
    passed += 1
    console.log(`  ✓ ${name}`)
  } else {
    failed += 1
    console.log(`  ✗ ${name}`)
  }
}

console.log('\n=== 记单词小程序验收自测 ===\n')

// 初始化
mock.initMockData()

console.log('1. Mock 数据')
assert('学生列表有数据', mock.getStudents().length >= 2)
assert('单词库有数据', wordLib.getEnabled().length >= 2)
assert('学习记录有数据', learn.getAllRecords().length >= 1)

console.log('\n2. 登录账号')
assert('教师密码正确', mock.getPassword('teacher') === '123456')
assert('学生密码正确', mock.getPassword('student') === '123456')

console.log('\n3. 单词库 CRUD')
const newWord = wordLib.addWord({
  word: 'test',
  meaning: '测试',
  distractors: ['错误1', '错误2'],
  enabled: true
})
assert('新增单词成功', newWord && newWord.id)
wordLib.updateWord(newWord.id, { meaning: '测试词' })
assert('更新单词成功', wordLib.getById(newWord.id).meaning === '测试词')
wordLib.deleteWord(newWord.id)
assert('删除单词成功', !wordLib.getById(newWord.id))

console.log('\n3.1 单词库批量操作')
const batchWords = wordLib.addWordsBatch([
  { word: 'dog', meaning: '狗', distractors: ['猫'], enabled: true },
  { word: 'fish', meaning: '鱼', distractors: ['虾'], enabled: true }
])
assert('批量添加成功', batchWords.length === 2)
wordLib.deleteWordsBatch(batchWords.map((item) => item.id))
assert('批量删除成功', !wordLib.getById(batchWords[0].id) && !wordLib.getById(batchWords[1].id))

const wordExcel = require('../utils/wordExcel')
const parsed = wordExcel.parseBatchText('dog,狗,猫,,是\nfish,鱼,虾,,是')
assert('批量文本解析成功', parsed.items.length === 2 && parsed.errors.length === 0)

console.log('\n4. 验证题生成')
const apple = wordLib.getById('word1')
const options = wordLib.generateQuizOptions(apple)
assert('选项数量 3～4 个', options.length >= 3 && options.length <= 4)
assert('包含正确答案', options.includes(apple.meaning))

console.log('\n5. 记单词流程')
const studentId = '1'
const queue = learn.buildPracticeQueue(studentId)
assert('练习队列非空', queue.length > 0)

const testWord = wordLib.getById('word3')
learn.addRecord(studentId, testWord, 'passed')
const today = dateUtil.today()
const records = learn.getRecordsByDate(studentId, today)
assert('过关记录写入', records.some((r) => r.wordId === 'word3' && r.status === 'passed'))

learn.addRecord(studentId, wordLib.getById('word4'), 'unknown')
assert('不认识进入待复习', learn.getStudentReviewPool(studentId).includes('word4'))

learn.addRecord(studentId, wordLib.getById('word1'), 'failed')
assert('验证失败有记录', records.some((r) => r.status === 'failed') || learn.getAllRecords().some((r) => r.status === 'failed'))

console.log('\n5.1 记单词记录批量添加')
const recordExcel = require('../utils/recordExcel')
const recordParsed = recordExcel.parseBatchText('batchcat,猫,过关\nbatchdog,狗,不认识')
assert('记单词批量文本解析', recordParsed.items.length === 2 && recordParsed.errors.length === 0)
assert('记单词状态解析', recordParsed.items[0].status === 'passed' && recordParsed.items[1].status === 'unknown')
const batchRecords = learn.addRecordsBatch(studentId, today, recordParsed.items)
assert('记单词批量添加', batchRecords.added.length === 2)
learn.deleteRecords(batchRecords.added.map((item) => item.id))

console.log('\n6. 统计')
const stats = learn.getStats(studentId)
assert('今日过关数 >= 1', stats.todayPassed >= 1)
assert('累计过关数 >= 1', stats.totalPassed >= 1)

console.log('\n7. 学生管理')
const added = mock.addStudent({ studentName: '测试学生', studentAge: 10, studentGrade: '四年级' })
assert('新增学生', added && added.id)
assert('年级字段保存', mock.getStudentById(added.id).studentGrade === '四年级')
mock.updateStudent(added.id, { studentName: '测试学生2' })
assert('更新学生', mock.getStudentById(added.id).studentName === '测试学生2')
mock.deleteStudent(added.id)
assert('删除学生', !mock.getStudentById(added.id))

console.log('\n8. 老师评价')
const evaluation = require('../utils/evaluation')
const evalResult = evaluation.saveEvaluation('1', {
  content: '今天记单词很认真，继续加油！',
  reward: 'smile'
})
assert('新增评价成功', evalResult.ok && evalResult.isNew)
assert('评价带奖励表情', evalResult.record.rewardEmoji === '😊')
assert('每名学生仅一条评价', evaluation.getByStudentId('1').content.includes('认真'))
const evalUpdated = evaluation.saveEvaluation('1', {
  content: '进步很大，继续保持！',
  reward: 'heart'
})
assert('修改评价成功', evalUpdated.ok && !evalUpdated.isNew)
assert('评价内容已更新', evaluation.getByStudentId('1').content.includes('进步'))
assert('仅保留最新一条', evaluation.getByStudentId('1').rewardEmoji === '❤️')
evaluation.deleteEvaluation('1')
assert('删除评价', !evaluation.getByStudentId('1'))

console.log(`\n=== 结果: ${passed} 通过, ${failed} 失败 ===\n`)
process.exit(failed > 0 ? 1 : 0)
