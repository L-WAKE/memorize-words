const storage = require('./storage')
const mock = require('./mock')

const getAll = () => storage.get(mock.KEYS.WORD_LIB, [])

const getEnabled = () => getAll().filter((item) => item.enabled)

const getById = (id) => getAll().find((item) => item.id === id) || null

const saveAll = (words) => {
  storage.set(mock.KEYS.WORD_LIB, words)
}

const createWordEntry = (data) => ({
  id: `word_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
  word: data.word.trim(),
  meaning: data.meaning.trim(),
  distractors: data.distractors || [],
  phonetic: data.phonetic || '',
  enabled: data.enabled !== false
})

const addWord = (data) => {
  const words = getAll()
  const newWord = createWordEntry(data)
  words.push(newWord)
  saveAll(words)
  return newWord
}

const updateWord = (id, data) => {
  const words = getAll()
  const index = words.findIndex((item) => item.id === id)
  if (index === -1) return null
  words[index] = { ...words[index], ...data, id }
  saveAll(words)
  return words[index]
}

const deleteWord = (id) => {
  const words = getAll().filter((item) => item.id !== id)
  saveAll(words)
  return words
}

const addWordsBatch = (wordsList) => {
  if (!Array.isArray(wordsList) || !wordsList.length) return []

  const words = getAll()
  const added = wordsList.map((data) => {
    const newWord = createWordEntry(data)
    words.push(newWord)
    return newWord
  })
  saveAll(words)
  return added
}

const deleteWordsBatch = (ids) => {
  if (!Array.isArray(ids) || !ids.length) return getAll()

  const idSet = new Set(ids)
  const words = getAll().filter((item) => !idSet.has(item.id))
  saveAll(words)
  return words
}

const generateQuizOptions = (wordItem) => {
  const allWords = getEnabled()
  const correct = wordItem.meaning
  const distractors = [...(wordItem.distractors || [])]

  while (distractors.length < 3) {
    const other = allWords[Math.floor(Math.random() * allWords.length)]
    if (other && other.id !== wordItem.id && other.meaning !== correct) {
      if (!distractors.includes(other.meaning)) {
        distractors.push(other.meaning)
      }
    }
    if (allWords.length <= 1) break
  }

  const options = [correct, ...distractors.slice(0, 3)]
  return shuffle(options)
}

const shuffle = (arr) => {
  const result = [...arr]
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

module.exports = {
  getAll,
  getEnabled,
  getById,
  addWord,
  addWordsBatch,
  updateWord,
  deleteWord,
  deleteWordsBatch,
  generateQuizOptions
}
