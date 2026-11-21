import { useId, useState } from 'react'

const stages = [
  { id: 'brief', label: 'Brief', caption: 'Klien menentukan karakter, suasana, dan detail karya.' },
  { id: 'sketch', label: 'Sketsa', caption: 'Artist menyusun pose dan bentuk berdasarkan brief.' },
  { id: 'final', label: 'Hasil akhir', caption: 'Artist mengirim karya untuk diperiksa dan disetujui klien.' },
]

function CharacterStudy({ sketch }) {
  const dots = useId()
  const fur = sketch ? 'none' : '#111110'

  return (
    <svg className="studio-study" viewBox="0 0 520 290" aria-hidden="true" fill="none">
      <defs>
        <pattern id={dots} width="4" height="4" patternUnits="userSpaceOnUse">
          <circle cx="1.5" cy="1.5" r="1.02" fill="#111110" />
        </pattern>
      </defs>
      {sketch ? (
        <g stroke="#817f76" strokeDasharray="4 5">
          <path d="M40 48h436M40 148h436M40 242h436M130 25v244M255 25v244M390 25v244" />
          <ellipse cx="255" cy="134" rx="105" ry="76" />
        </g>
      ) : (
        <g>
          <circle cx="270" cy="148" r="110" fill={`url(#${dots})`} opacity=".6" />
          <path
            d="M101 194c41 20 125 21 218-8s145-67 132-93c-9-18-48-23-101-16M94 191c-10-9-8-19 4-31"
            stroke="#111110"
            strokeWidth="1"
          />
          <path
            d="M413 69q4 22 26 26-22 4-26 26-4-22-26-26 22-4 26-26ZM126 87q2 16 18 18-16 3-18 19-3-16-19-19 16-2 19-18ZM376 210q2 13 15 15-13 2-15 15-2-13-15-15 13-2 15-15Z"
            fill="#111110"
          />
          <circle cx="117" cy="211" r="2" fill="#111110" />
          <circle cx="447" cy="155" r="2.6" fill="#111110" />
          <circle cx="338" cy="43" r="2.1" fill="#111110" />
        </g>
      )}
      <g stroke="#111110" strokeWidth={sketch ? 2 : 2.8} strokeLinecap="round" strokeLinejoin="round">
        <path
          d="M171 253c2-25 17-48 49-57l68-1c37 9 59 27 66 58-40 20-123 33-183 0Z"
          fill={sketch ? 'none' : '#efede5'}
        />
        <path
          d="M217 201c-28-4-56-34-51-73l-11-72q-2-10 8-5l60 28q29-8 56 0l58-28q10-5 9 5l-12 72c4 38-19 66-53 73-18 8-47 7-64 0Z"
          fill={fur}
        />
        <path d="m172 73 10 43 27-24-37-19Zm158 0-10 43-25-24 35-19Z" fill={sketch ? 'none' : '#efede5'} />
        <path d="M207 208q44 23 88 0l12 17q-38 25-94 5l-27-13 21-9Z" fill={sketch ? 'none' : '#111110'} />
        <path d="M286 222q13 21 36 30l12-13q-15-8-32-22" stroke={sketch ? '#111110' : '#efede5'} />
        <path
          d="M209 144q9-16 26 0m32 0q17-16 26 0m-46 16 6 5 6-5m-6 5q-2 11-13 7m13-7q2 11 13 7m-65-14-28-4m24 12-25 5m132-13 28-4m-25 12 25 5"
          stroke={sketch ? '#111110' : '#efede5'}
        />
      </g>
      <g stroke="#111110" strokeWidth="1">
        <path d="M48 51V37h14m410 14V37h-14M48 235v14h14m410-14v14h-14" />
        <path d="M74 227h45m-45 5h27m306-168h33m-21 5h21" opacity=".5" />
      </g>
    </svg>
  )
}

export default function CommissionPreview() {
  const [selected, setSelected] = useState('final')
  const stage = stages.find(({ id }) => id === selected)
  const captionId = useId()

  return (
    <figure className="studio-sheet" aria-label="Contoh proses komisi ilustrasi karakter" aria-describedby={captionId}>
      <div className="studio-sheet-bar">
        <span className="mono">
          <span className="studio-mark" aria-hidden="true">
            ✦
          </span>{' '}
          Contoh komisi
        </span>
        <span className="mono">Ilustrasi karakter</span>
      </div>
      <div className="studio-sheet-art" data-stage={selected}>
        {selected === 'brief' ? (
          <div className="studio-brief">
            <p className="mono">Brief dari klien</p>
            <p className="text-xl font-bold sm:text-2xl">Kucing penjaga galeri</p>
            <p className="text-sm text-body sm:text-base">
              Kucing hitam bersyal dengan suasana malam. Buat garisnya tegas supaya cocok untuk avatar.
            </p>
          </div>
        ) : (
          <CharacterStudy sketch={selected === 'sketch'} />
        )}
      </div>
      <figcaption className="studio-sheet-caption">
        <div className="studio-stages" role="group" aria-label="Tahap contoh komisi">
          {stages.map(({ id, label }) => (
            <button key={id} type="button" aria-pressed={selected === id} onClick={() => setSelected(id)}>
              {label}
            </button>
          ))}
        </div>
        <p id={captionId} className="studio-caption" role="status">
          {stage.caption}
        </p>
      </figcaption>
    </figure>
  )
}
