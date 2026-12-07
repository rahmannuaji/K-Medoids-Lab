// Skrip konversi data mentah UCI -> JSON tertanam (dijalankan sekali)
const fs = require('fs')
const path = require('path')

const RAW = path.join(__dirname, '..', '.rawdata')
const OUT = path.join(__dirname, '..', 'src', 'data', 'generated')

function readLines(file) {
  return fs.readFileSync(path.join(RAW, file), 'utf8').split(/\r?\n/).filter((l) => l.trim() !== '')
}

function writeJSON(name, obj) {
  fs.mkdirSync(OUT, { recursive: true })
  fs.writeFileSync(path.join(OUT, name + '.json'), JSON.stringify(obj))
  console.log('WROTE', name, 'n=', obj.n, 'f=', obj.f, 'k=', new Set(obj.labels).size)
}

function toFloat64(rows, f) {
  const data = new Float64Array(rows.length * f)
  rows.forEach((row, i) => row.forEach((v, j) => (data[i * f + j] = v)))
  return Array.from(data)
}

// --- Iris: angka 4 kolom pertama, label string terakhir
{
  const rows = readLines('iris.data').map((l) => l.split(','))
  const nums = rows.map((r) => r.slice(0, 4).map(Number))
  const labels = rows.map((r) => r[4])
  const labelIdx = {}; let li = 0
  const labelNums = labels.map((l) => (l in labelIdx ? labelIdx[l] : (labelIdx[l] = li++)))
  writeJSON('iris', { n: nums.length, f: 4, data: toFloat64(nums, 4), labels: labelNums })
}

// --- Wine: kolom 1 = kelas, 2..14 = fitur
{
  const rows = readLines('wine.data').map((l) => l.split(',').map(Number))
  const labels = rows.map((r) => r[0] - 1)
  const nums = rows.map((r) => r.slice(1))
  writeJSON('wine', { n: rows.length, f: 13, data: toFloat64(nums, 13), labels })
}

// --- Glass: kolom 1 = id, kolom 11 = kelas, kolom 2..10 = fitur
{
  const rows = readLines('glass.data').map((l) => l.split(',').map(Number))
  const labels = rows.map((r) => r[10])
  const labelIdx = {}; let li = 0
  const labelNums = labels.map((l) => (l in labelIdx ? labelIdx[l] : (labelIdx[l] = li++)))
  const nums = rows.map((r) => r.slice(1, 10))
  writeJSON('glass', { n: rows.length, f: 9, data: toFloat64(nums, 9), labels: labelNums })
}

// --- Zoo: kolom 1 = nama, kolom 2..17 = fitur biner, kolom 18 = kelas
{
  const rows = readLines('zoo.data').map((l) => l.split(','))
  const labels = rows.map((r) => Number(r[17]))
  const labelIdx = {}; let li = 0
  const labelNums = labels.map((l) => (l in labelIdx ? labelIdx[l] : (labelIdx[l] = li++)))
  const nums = rows.map((r) => r.slice(1, 17).map(Number))
  writeJSON('zoo', { n: rows.length, f: 16, data: toFloat64(nums, 16), labels: labelNums })
}

// --- New-Thyroid: kolom 1 = kelas, 2..6 = fitur
{
  const rows = readLines('newthyroid.data').map((l) => l.split(',').map(Number))
  const labels = rows.map((r) => r[0] - 1)
  const nums = rows.map((r) => r.slice(1))
  writeJSON('newthyroid', { n: rows.length, f: 5, data: toFloat64(nums, 5), labels })
}

// --- Aggregation: ARFF, kolom x,y,class
{
  const lines = readLines('aggregation.txt').filter((l) => !l.startsWith('@') && !l.startsWith('%'))
  const rows = lines.map((l) => l.split(',').filter((v) => v.trim() !== ''))
  const nums = rows.map((r) => [Number(r[0]), Number(r[1])])
  const labels = rows.map((r) => Number(r[2]))
  const labelIdx = {}; let li = 0
  const labelNums = labels.map((l) => (l in labelIdx ? labelIdx[l] : (labelIdx[l] = li++)))
  writeJSON('aggregation', { n: rows.length, f: 2, data: toFloat64(nums, 2), labels: labelNums })
}

console.log('DONE')