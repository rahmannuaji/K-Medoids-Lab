// Panel unggah CSV: dropzone + contoh, ringkasan kualitas, konfigurasi kolom, pratinjau 5 baris
import { useState } from 'react'
import { Download, FileUp } from 'lucide-react'
import { useStore } from '../store/StoreContext'
import { CSV_MAX_BYTES, CSV_MAX_ROWS, defaultConfig, exampleCsv, parseCsv, type CsvConfig } from '../data/csv'
import { fmt } from '../lib/constants'
import { Badge, Note } from './ui'

export default function CsvPanel() {
  const { csv, setCsv, scale, dataset } = useStore()
  const [err, setErr] = useState<string | null>(null)
  const [drag, setDrag] = useState(false)

  const load = (text: string, name: string) => {
    try {
      const table = parseCsv(text, name)
      setCsv({ table, cfg: defaultConfig(table) })
      setErr(null)
    } catch (e) {
      setErr((e as Error).message)
    }
  }
  const readFile = (file: File | undefined) => {
    if (!file) return
    if (!/\.(csv|tsv|txt)$/i.test(file.name)) return setErr('Format tidak didukung. Gunakan berkas .csv, .tsv, atau .txt.')
    if (file.size > CSV_MAX_BYTES) return setErr('Ukuran berkas melebihi 2 MB. Kurangi baris atau kolom terlebih dahulu.')
    file.text().then((t) => load(t, file.name))
  }
  const downloadExample = () => {
    const url = URL.createObjectURL(new Blob([exampleCsv()], { type: 'text/csv' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'contoh_kmedoids.csv'
    a.click()
    URL.revokeObjectURL(url)
  }
  const setCfg = (p: Partial<CsvConfig>) => csv && setCsv({ table: csv.table, cfg: { ...csv.cfg, ...p } })

  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-stretch">
        <label
          onDragOver={(e) => (e.preventDefault(), setDrag(true))}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => (e.preventDefault(), setDrag(false), readFile(e.dataTransfer.files[0]))}
          className={`flex cursor-pointer items-center gap-4 rounded-lg border border-dashed px-5 py-5 transition duration-200 ease-out ${drag ? 'border-pri bg-pril' : 'border-line2 bg-white hover:bg-soft'}`}
        >
          <FileUp className="h-6 w-6 shrink-0 text-pri" />
          <span>
            <span className="block text-sm font-semibold">Seret berkas ke sini atau klik untuk memilih</span>
            <span className="block text-xs text-sub">.csv, .tsv, atau .txt maksimal 2 MB. Pemisah koma, titik koma, atau tab dikenali otomatis.</span>
          </span>
          <input type="file" accept=".csv,.tsv,.txt" className="sr-only" onChange={(e) => readFile(e.target.files?.[0])} />
        </label>
        <div className="flex flex-row gap-2 md:flex-col md:justify-center">
          <button type="button" className="btn-quiet" onClick={() => load(exampleCsv(), 'contoh_kmedoids.csv')}>
            Coba dengan contoh ini
          </button>
          <button type="button" className="btn-quiet" onClick={downloadExample}>
            <Download className="h-4 w-4" /> Unduh contoh CSV
          </button>
        </div>
      </div>

      {err && <Note tone="warn">{err}</Note>}

      {csv && (
        <>
          <Quality />
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs text-sub mb-1.5 block">Kolom ID / nama objek</span>
                  <select className="field" value={csv.cfg.idCol} onChange={(e) => setCfg({ idCol: Number(e.target.value) })}>
                    <option value={-1}>Tidak ada (nomor baris)</option>
                    {csv.table.headers.map((h, j) => (
                      <option key={j} value={j}>
                        {h}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="text-xs text-sub mb-1.5 block">Kolom label kelas asli</span>
                  <select className="field" value={csv.cfg.labelCol} onChange={(e) => setCfg({ labelCol: Number(e.target.value), features: csv.cfg.features.filter((f) => f !== Number(e.target.value)) })}>
                    <option value={-1}>Tidak ada</option>
                    {csv.table.headers.map((h, j) => (
                      <option key={j} value={j}>
                        {h}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <p className="hint">Label hanya dipakai untuk menghitung ARI setelah klasterisasi, tidak ikut menghitung jarak.</p>
            </div>
            <FeatureList />
          </div>
          <Preview />
          {scale === 'raw' && wideRange(csv.table.columns, csv.cfg.features) && (
            <Note tone="warn">Rentang antar-fitur berbeda jauh (lebih dari 10 kali). Disarankan memilih standardisasi Z-Score pada pengaturan di atas.</Note>
          )}
          {dataset.error && <Note tone="warn">{dataset.error}</Note>}
        </>
      )}
    </div>
  )
}

function wideRange(cols: { min: number; max: number }[], feats: number[]) {
  const r = feats.map((j) => cols[j].max - cols[j].min).filter((v) => v > 0)
  return r.length > 1 && Math.max(...r) / Math.min(...r) > 10
}

function Quality() {
  const { csv, setCsv } = useStore()
  const t = csv!.table
  const cfg = csv!.cfg
  const numCols = t.columns.filter((c) => c.numeric).length
  const missing = t.columns.reduce((a, c) => a + c.missing, 0)
  const set = (p: Partial<CsvConfig>) => setCsv({ table: t, cfg: { ...cfg, ...p } })
  return (
    <div className="space-y-3">
      <p className="text-sm">
        Berkas <span className="num text-[13px]">{t.fileName}</span> terbaca: <strong>{t.rows.length} baris</strong>, <strong>{t.headers.length} kolom</strong> ({numCols} numerik, {t.headers.length - numCols} teks), <strong>{missing} sel kosong</strong>.
      </p>
      {missing > 0 && (
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-[13px]">
          <label className="inline-flex items-center gap-2">
            <input type="radio" name="na" checked={cfg.naMode === 'drop'} onChange={() => set({ naMode: 'drop' })} /> Hapus baris yang memiliki sel kosong
          </label>
          <label className="inline-flex items-center gap-2">
            <input type="radio" name="na" checked={cfg.naMode === 'median'} onChange={() => set({ naMode: 'median' })} /> Isi dengan median kolom
          </label>
        </div>
      )}
      {t.rows.length > CSV_MAX_ROWS && (
        <Note tone="warn">
          <label className="inline-flex items-center gap-2">
            <input type="checkbox" checked={cfg.sample} onChange={(e) => set({ sample: e.target.checked })} />
            Sampling acak terstratifikasi ke {CSV_MAX_ROWS} baris agar simulasi tetap selesai dalam hitungan detik.
          </label>
        </Note>
      )}
    </div>
  )
}

function FeatureList() {
  const { csv, setCsv } = useStore()
  const t = csv!.table
  const cfg = csv!.cfg
  const toggle = (j: number) => setCsv({ table: t, cfg: { ...cfg, features: cfg.features.includes(j) ? cfg.features.filter((x) => x !== j) : [...cfg.features, j].sort((a, b) => a - b) } })
  return (
    <div>
      <p className="text-xs text-sub mb-1.5">Fitur numerik untuk menghitung jarak ({cfg.features.length} dipilih)</p>
      <ul className="max-h-56 overflow-auto rounded-lg border border-line bg-white">
        {t.columns.map((c, j) =>
          c.numeric && j !== cfg.labelCol ? (
            <li key={j} className="border-b border-line last:border-b-0">
              <label className="flex items-center gap-3 px-3 py-2 text-[13px] hover:bg-soft">
                <input type="checkbox" checked={cfg.features.includes(j)} onChange={() => toggle(j)} />
                <span className="min-w-0 flex-1 truncate font-medium">{c.name}</span>
                <span className="num text-[11px] text-sub">
                  {fmt(c.min, 2)} – {fmt(c.max, 2)} · sd {fmt(c.sd, 2)}
                </span>
              </label>
            </li>
          ) : null,
        )}
      </ul>
    </div>
  )
}

function Preview() {
  const { csv } = useStore()
  const t = csv!.table
  const cfg = csv!.cfg
  const kind = (j: number) => (j === cfg.labelCol ? <Badge tone="warn">Label</Badge> : j === cfg.idCol ? <Badge>ID</Badge> : t.columns[j].numeric ? <Badge tone="pri">Numerik</Badge> : <Badge>Teks</Badge>)
  return (
    <div>
      <p className="text-xs text-sub mb-1.5">Pratinjau 5 baris pertama (kolom berwarna dipakai menghitung jarak)</p>
      <div className="overflow-x-auto rounded-lg border border-line bg-white">
        <table className="table-clean">
          <thead>
            <tr>
              {t.headers.map((h, j) => (
                <th key={j} className={cfg.features.includes(j) ? 'bg-pril/60' : ''}>
                  <div className="flex flex-col gap-1">
                    <span className="text-ink">{h}</span>
                    {kind(j)}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {t.rows.slice(0, 5).map((r, i) => (
              <tr key={i}>
                {r.map((v, j) => (
                  <td key={j} className={`num text-xs whitespace-nowrap ${cfg.features.includes(j) ? 'bg-pril/30' : ''}`}>
                    {v || <span className="text-bad">kosong</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
