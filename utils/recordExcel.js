const XLSX = require('./xlsx')

const TEMPLATE_PACKAGE_PATH = 'assets/record-import-template.xlsx'
const TEMPLATE_FILENAME = '记单词记录导入模板.xlsx'
const TEMPLATE_REMOTE_URL = ''

const normalizeCellValue = (value) => {
  if (value === null || value === undefined) return ''
  return String(value).trim()
}

const parseStatus = (value) => {
  const text = normalizeCellValue(value).toLowerCase()
  if (!text || text === 'passed' || text === '过关') return 'passed'
  if (text === 'failed' || text === '验证失败') return 'failed'
  if (text === 'unknown' || text === '不认识') return 'unknown'
  return null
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
  status: ['状态', 'status', '学习状态']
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
    map: { word: 0, meaning: 1, status: 2 }
  }
}

const readRowByMap = (sheet, rowIndex, map) => ({
  word: getCellText(sheet, rowIndex, map.word),
  meaning: getCellText(sheet, rowIndex, map.meaning),
  statusText: map.status !== undefined ? getCellText(sheet, rowIndex, map.status) : ''
})

const rowToRecord = (row, lineNum) => {
  const word = normalizeCellValue(row.word)
  const meaning = normalizeCellValue(row.meaning)
  const statusText = normalizeCellValue(row.statusText || row.status)
  const hasStatus = Boolean(statusText)

  if (!word && !meaning) return null
  if (!word) return { error: `第 ${lineNum} 行：缺少单词` }
  if (!meaning) return { error: `第 ${lineNum} 行：缺少释义` }

  const status = parseStatus(statusText)
  if (hasStatus && status === null) {
    return { error: `第 ${lineNum} 行：状态无效，请填过关、验证失败或不认识` }
  }

  return { item: { word, meaning, status: status || 'passed' } }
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
    const hasContent = [rowData.word, rowData.meaning, rowData.statusText].some(Boolean)
    if (!hasContent) continue

    const result = rowToRecord(rowData, excelLineNum)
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
    const result = rowToRecord({
      word: parts[0] || '',
      meaning: parts[1] || '',
      statusText: parts[2] || ''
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
    const hasContent = [row.word, row.meaning].some((value) => String(value || '').trim())
    if (!hasContent) return

    const result = rowToRecord({
      word: row.word || '',
      meaning: row.meaning || '',
      statusText: row.status || 'passed'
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
    ['单词', '释义', '状态'],
    ['apple', '苹果', '过关'],
    ['book', '书', '不认识']
  ]
  const ws = XLSX.utils.aoa_to_sheet(rows)
  ws['!cols'] = [{ wch: 16 }, { wch: 16 }, { wch: 12 }]
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, '记单词记录')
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
