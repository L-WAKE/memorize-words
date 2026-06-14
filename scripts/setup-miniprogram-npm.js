const fs = require('fs')
const path = require('path')

const root = path.join(__dirname, '..')
const npmDir = path.join(root, 'miniprogram_npm')
const vendorDir = path.join(root, 'utils', 'vendor')
const vendorFile = path.join(vendorDir, 'xlsx.mini.min.js')
const xlsxMini = path.join(root, 'node_modules', 'xlsx', 'dist', 'xlsx.mini.min.js')

const packages = ['xlsx', 'adler-32', 'cfb', 'codepage', 'crc-32', 'ssf', 'wmf', 'word']

const copyDir = (src, dest) => {
  fs.mkdirSync(dest, { recursive: true })
  fs.readdirSync(src, { withFileTypes: true }).forEach((entry) => {
    const srcPath = path.join(src, entry.name)
    const destPath = path.join(dest, entry.name)
    if (entry.isDirectory()) {
      copyDir(srcPath, destPath)
    } else {
      fs.copyFileSync(srcPath, destPath)
    }
  })
}

if (!fs.existsSync(xlsxMini)) {
  throw new Error('Missing xlsx dependency, run npm install first')
}

fs.mkdirSync(vendorDir, { recursive: true })
fs.copyFileSync(xlsxMini, vendorFile)
console.log('xlsx vendor bundle updated:', vendorFile)

if (fs.existsSync(npmDir)) {
  fs.rmSync(npmDir, { recursive: true, force: true })
}

packages.forEach((pkg) => {
  const src = path.join(root, 'node_modules', pkg)
  if (!fs.existsSync(src)) {
    throw new Error(`Missing dependency: ${pkg}`)
  }
  copyDir(src, path.join(npmDir, pkg))
})

console.log('miniprogram_npm packages copied:', packages.join(', '))
