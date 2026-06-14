const XLSX = require('./xlsx')

// 本地代码包模板路径（相对项目根目录，不要加 / 前缀）
const TEMPLATE_PACKAGE_PATH = 'assets/word-import-template.xlsx'
const TEMPLATE_FILENAME = '单词库导入模板.xlsx'

// 后续接入服务器时，填写 Excel 模板的 HTTPS 下载地址即可切换为远程下载
const TEMPLATE_REMOTE_URL = ''

const parseDistractors = (text) => String(text || '')
  .split(/[、,，;；]/)
  .map((item) => item.trim())
  .filter(Boolean)

const parseEnabled = (value) => {
  const text = String(value || '').trim().toLowerCase()
  if (!text || text === '是' || text === 'yes' || text === 'true' || text === '1' || text === '启用') {
    return true
  }
  if (text === '否' || text === 'no' || text === 'false' || text === '0' || text === '停用') {
    return false
  }
  return true
}

const normalizeCellValue = (value) => {
  if (value === null || value === undefined) return ''
  return String(value).trim()
}

const getCellText = (sheet, rowIndex, colIndex) => {
  const cell = sheet[XLSX.utils.encode_cell({ r: rowIndex, c: colIndex })]
  if (!cell) return ''

  if (cell.w !== undefined && cell.w !== null) {
    return normalizeCellValue(cell.w)
  }
  if (cell.v !== undefined && cell.v !== null) {
    return normalizeCellValue(cell.v)
  }
  return ''
}

const HEADER_ALIASES = {
  word: ['单词', 'word', '英文', '英文单词'],
  meaning: ['释义', 'meaning', '中文', '中文释义', '翻译'],
  distractors: ['干扰项', 'distractors', '错误选项'],
  phonetic: ['音标', 'phonetic', '读音'],
  enabled: ['启用', 'enabled', '是否启用', '纳入练习']
}

const findHeaderMap = (sheet, range) => {
  const maxScanRow = Math.min(range.s.r + 5, range.e.r)

  for (let row = range.s.r; row <= maxScanRow; row += 1) {
    const headers = {}
    for (let col = range.s.c; col <= range.e.c; col += 1) {
      const text = getCellText(sheet, row, col)
      if (text) headers[col] = text
    }

    const values = Object.values(headers)
    const hasWord = values.some((text) => HEADER_ALIASES.word.includes(text))
    const hasMeaning = values.some((text) => HEADER_ALIASES.meaning.includes(text))
    if (!hasWord || !hasMeaning) continue

    const map = {}
    Object.keys(headers).forEach((colKey) => {
      const col = Number(colKey)
      const label = headers[col]
      Object.keys(HEADER_ALIASES).forEach((field) => {
        if (HEADER_ALIASES[field].includes(label)) {
          map[field] = col
        }
      })
    })

    if (map.word !== undefined && map.meaning !== undefined) {
      return { headerRow: row, map }
    }
  }

  return {
    headerRow: range.s.r,
    map: { word: 0, meaning: 1, distractors: 2, phonetic: 3, enabled: 4 }
  }
}

const readRowByMap = (sheet, rowIndex, map) => ({
  word: getCellText(sheet, rowIndex, map.word),
  meaning: getCellText(sheet, rowIndex, map.meaning),
  distractorsText: map.distractors !== undefined ? getCellText(sheet, rowIndex, map.distractors) : '',
  phonetic: map.phonetic !== undefined ? getCellText(sheet, rowIndex, map.phonetic) : '',
  enabledText: map.enabled !== undefined ? getCellText(sheet, rowIndex, map.enabled) : ''
})

const rowToWord = (row, lineNum) => {
  const word = normalizeCellValue(row.word)
  const meaning = normalizeCellValue(row.meaning)
  const distractors = parseDistractors(row.distractorsText)
  const phonetic = normalizeCellValue(row.phonetic)
  const enabled = parseEnabled(row.enabledText)

  if (!word && !meaning) return null

  if (!word) {
    return { error: `第 ${lineNum} 行：缺少单词` }
  }
  if (!meaning) {
    return { error: `第 ${lineNum} 行：缺少释义` }
  }

  return {
    item: { word, meaning, distractors, phonetic, enabled }
  }
}

const parseSheetRows = (sheet) => {
  if (!sheet || !sheet['!ref']) {
    return { items: [], errors: ['Excel 文件为空或格式不正确'] }
  }

  const range = XLSX.utils.decode_range(sheet['!ref'])
  const { headerRow, map } = findHeaderMap(sheet, range)
  const items = []
  const errors = []

  for (let row = headerRow + 1; row <= range.e.r; row += 1) {
    const excelLineNum = row + 1
    const rowData = readRowByMap(sheet, row, map)
    const hasContent = [rowData.word, rowData.meaning, rowData.distractorsText, rowData.phonetic, rowData.enabledText]
      .some(Boolean)

    if (!hasContent) continue

    const result = rowToWord(rowData, excelLineNum)
    if (!result) continue
    if (result.error) {
      errors.push(result.error)
      continue
    }
    items.push(result.item)
  }

  return { items, errors }
}

const normalizeBuffer = (buffer) => {
  if (buffer instanceof ArrayBuffer) return new Uint8Array(buffer)
  if (buffer && buffer.buffer instanceof ArrayBuffer) return new Uint8Array(buffer.buffer)
  return buffer
}

const parseExcelBuffer = (buffer) => {
  const workbook = XLSX.read(normalizeBuffer(buffer), { type: 'array' })
  const sheetName = workbook.SheetNames[0]
  const sheet = workbook.Sheets[sheetName]
  return parseSheetRows(sheet)
}

const parseBatchText = (text) => {
  const lines = String(text || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)

  const items = []
  const errors = []

  lines.forEach((line, index) => {
    const lineNum = index + 1
    const parts = line.split(/[,，\t]/).map((part) => part.trim())
    const result = rowToWord({
      word: parts[0] || '',
      meaning: parts[1] || '',
      distractorsText: parts[2] || '',
      phonetic: parts[3] || '',
      enabledText: parts[4] || ''
    }, lineNum)
    if (!result) return
    if (result.error) {
      errors.push(result.error)
      return
    }
    items.push(result.item)
  })

  return { items, errors }
}

const parseBatchRows = (rows) => {
  const items = []
  const errors = []

  ;(rows || []).forEach((row, index) => {
    const lineNum = index + 1
    const hasContent = [row.word, row.meaning, row.distractorsText, row.phonetic]
      .some((value) => String(value || '').trim())
    if (!hasContent) return

    const enabledText = row.enabled === false ? '否' : row.enabled === true ? '是' : (row.enabledText || '')
    const result = rowToWord({
      word: row.word || '',
      meaning: row.meaning || '',
      distractorsText: row.distractorsText || '',
      phonetic: row.phonetic || '',
      enabledText
    }, lineNum)
    if (!result) return
    if (result.error) {
      errors.push(result.error)
      return
    }
    items.push(result.item)
  })

  return { items, errors }
}

const generateTemplateBuffer = () => {
  const rows = [
    ['单词', '释义', '干扰项', '音标', '启用'],
    ['apple', '苹果', '香蕉、橙子、梨', '/ˈæpl/', '是'],
    ['book', '书', '杂志、报纸', '/bʊk/', '是']
  ]
  const ws = XLSX.utils.aoa_to_sheet(rows)
  ws['!cols'] = [{ wch: 16 }, { wch: 16 }, { wch: 24 }, { wch: 12 }, { wch: 8 }]
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, '单词库')
  return XLSX.write(wb, { type: 'array', bookType: 'xlsx' })
}

const saveTemplateFile = (data) => new Promise((resolve, reject) => {
  const fs = wx.getFileSystemManager()
  const destPath = `${wx.env.USER_DATA_PATH}/${TEMPLATE_FILENAME}`

  fs.writeFile({
    filePath: destPath,
    data,
    success: () => resolve(destPath),
    fail: reject
  })
})

const readPackageTemplate = () => new Promise((resolve, reject) => {
  wx.getFileSystemManager().readFile({
    filePath: TEMPLATE_PACKAGE_PATH,
    success: (res) => resolve(res.data),
    fail: reject
  })
})

const downloadRemoteTemplate = () => new Promise((resolve, reject) => {
  wx.downloadFile({
    url: TEMPLATE_REMOTE_URL,
    success: (res) => {
      if (res.statusCode === 200 && res.tempFilePath) {
        resolve(res.tempFilePath)
      } else {
        reject(new Error('remote download failed'))
      }
    },
    fail: reject
  })
})

const prepareTemplateFile = () => {
  if (TEMPLATE_REMOTE_URL) {
    return downloadRemoteTemplate().then((tempPath) => new Promise((resolve, reject) => {
      const fs = wx.getFileSystemManager()
      const destPath = `${wx.env.USER_DATA_PATH}/${TEMPLATE_FILENAME}`

      fs.copyFile({
        srcPath: tempPath,
        destPath,
        success: () => resolve(destPath),
        fail: reject
      })
    }))
  }

  return readPackageTemplate()
    .then((data) => saveTemplateFile(data))
    .catch(() => saveTemplateFile(generateTemplateBuffer()))
}

const downloadTemplate = () => prepareTemplateFile().then((destPath) => new Promise((resolve, reject) => {
  wx.openDocument({
    filePath: destPath,
    fileType: 'xlsx',
    showMenu: true,
    success: () => resolve({ destPath, opened: true }),
    fail: () => resolve({ destPath, opened: false })
  })
}))

const chooseAndParseExcel = () => new Promise((resolve, reject) => {
  wx.chooseMessageFile({
    count: 1,
    type: 'file',
    extension: ['xlsx', 'xls'],
    success: (res) => {
      const file = res.tempFiles[0]
      if (!file) {
        reject(new Error('未选择文件'))
        return
      }

      wx.getFileSystemManager().readFile({
        filePath: file.path,
        success: (readRes) => {
          try {
            resolve(parseExcelBuffer(readRes.data))
          } catch (err) {
            reject(err)
          }
        },
        fail: reject
      })
    },
    fail: reject
  })
})

module.exports = {
  TEMPLATE_FILENAME,
  TEMPLATE_REMOTE_URL,
  parseExcelBuffer,
  parseBatchText,
  parseBatchRows,
  downloadTemplate,
  chooseAndParseExcel
}
