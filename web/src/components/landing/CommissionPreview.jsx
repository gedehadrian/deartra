import { useId, useState } from 'react'

const stages = [
  { id: 'brief', label: 'Brief', caption: 'Klien menentukan suasana, pemandangan, dan detail karya.' },
  { id: 'sketch', label: 'Sketsa', caption: 'Artist menyusun komposisi dan menentukan arah cahaya.' },
  { id: 'final', label: 'Hasil akhir', caption: 'Artist mengirim karya untuk diperiksa dan disetujui klien.' },
]

const portal = 'M172 247V144c0-46 48-80 88-116 40 36 88 70 88 116v103'
const innerPortal = 'M188 242v-98c0-38 37-66 72-99 35 33 72 61 72 99v98Z'
const nearMountains = 'M184 217l30-22 19 9 24-23 26 19 14-9 40 24v28H184Z'
const farMountains = 'M184 195l39-42 14 12 29-36 19 31 12-9 40 44v51H184Z'

function MoonGate({ sketch }) {
  const clipId = useId()
  const dotId = useId()

  return (
    <svg className="studio-study" viewBox="0 0 520 304" aria-hidden="true" fill="none">
      <defs>
        <clipPath id={clipId}>
          <path d={innerPortal} />
        </clipPath>
        <pattern id={dotId} width="4" height="4" patternUnits="userSpaceOnUse">
          <circle cx="1.3" cy="1.3" r=".7" fill="currentColor" />
        </pattern>
      </defs>
      {sketch ? (
        <g stroke="#888" strokeWidth=".8" strokeDasharray="4 5">
          <path d="M99 79h322M99 144h322M99 213h322M172 22v248M260 13v265M348 22v248" />
          <circle cx="260" cy="145" r="112" />
          <path d="m188 240 72-96 72 96" />
        </g>
      ) : (
        <>
          <g stroke="currentColor" strokeWidth=".8">
            <circle cx="260" cy="145" r="113" opacity=".22" />
            <path
              d="M126 146a134 134 0 0 1 18-67m232 0a134 134 0 0 1 18 67M123 155c15 14 69 25 137 25s122-11 137-25"
              opacity=".4"
            />
            <path d="M139 212h26m190 0h26m-250 5h31m196 0h31M115 83h21m248 0h21M126 72v22m268-22v22" opacity=".48" />
          </g>
          <g fill="currentColor">
            <path d="M118 113q2 13 15 15-13 2-15 15-2-13-15-15 13-2 15-15Zm284 14q2 13 15 15-13 2-15 15-2-13-15-15 13-2 15-15Z" />
            <path d="m159 60 3 5-3 5-3-5Zm203 35 3 5-3 5-3-5Zm-202 86 3 5-3 5-3-5Zm216 10 3 5-3 5-3-5Z" />
            <circle cx="145" cy="157" r="1.4" />
            <circle cx="381" cy="115" r="1.4" />
          </g>
        </>
      )}
      <g clipPath={`url(#${clipId})`}>
        {!sketch && <path d={innerPortal} fill="#111" />}
        {!sketch && <path d="M183 167q78-36 154 0v64H183Z" fill={`url(#${dotId})`} color="#fff" opacity=".55" />}
        <path
          d="M279 68a25 25 0 1 0 19 34 22 22 0 0 1-19-34Z"
          fill={sketch ? 'none' : '#fff'}
          stroke={sketch ? 'currentColor' : 'none'}
          strokeWidth="1.2"
        />
        <path
          d={farMountains}
          fill={sketch ? 'none' : '#939393'}
          stroke={sketch ? 'currentColor' : 'none'}
          strokeWidth="1.15"
        />
        {!sketch && <path d="m254 145 12-16 19 31-15-12-6 4-3-8-7 1Zm-43 21 12-13 14 12-9-4-4 4-3-3Z" fill="#eee" />}
        <path
          d={nearMountains}
          fill={sketch ? 'none' : '#404040'}
          stroke={sketch ? 'currentColor' : 'none'}
          strokeWidth="1.15"
        />
        {!sketch && (
          <path d="M225 233c12-9 40-10 51-17 10-6-4-10-1-14 12 10 27 7 11 20-7 6-23 11-25 17l-4 4h-38Z" fill="#eee" />
        )}
        {!sketch && (
          <path
            d="M215 98h12m-6-6v12m78 26h8m-4-4v8m-64-15h6m-3-3v6m-32 18h4m95 10h4"
            stroke="white"
            strokeWidth=".8"
          />
        )}
      </g>
      <g stroke="currentColor" strokeLinecap="square">
        <path d={portal} strokeWidth="1.8" />
        <path d={innerPortal} strokeWidth="1.3" />
        <path
          d="M180 242v-98c0-42 42-72 80-107 38 35 80 65 80 107v98M160 247h200m-211 6h222m-235 6h248"
          strokeWidth=".9"
        />
        <path
          d="m251 28 9-13 9 13-9 9-9-9Zm-85 116 6-8 6 8-6 8-6-8Zm176 0 6-8 6 8-6 8-6-8Z"
          fill="white"
          strokeWidth="1"
        />
        <path d="M108 266h62m180 0h62m-192 5h80m-70 5h60" strokeWidth=".7" opacity=".55" />
      </g>
    </svg>
  )
}

export default function CommissionPreview() {
  const [selected, setSelected] = useState('final')
  const stage = stages.find(({ id }) => id === selected)
  const captionId = useId()
  const artworkLabel =
    selected === 'sketch'
      ? 'Sketsa gerbang runcing dengan garis bantu komposisi.'
      : 'Ilustrasi gerbang runcing yang menghadap gunung dan bulan sabit.'

  return (
    <figure className="studio-sheet" aria-label="Contoh proses komisi ilustrasi latar" aria-describedby={captionId}>
      <div className="studio-sheet-bar">
        <span className="mono">
          <span className="studio-mark" aria-hidden="true">
            ✦
          </span>{' '}
          Contoh komisi
        </span>
        <span className="mono">Ilustrasi latar</span>
      </div>
      <div className="studio-sheet-art">
        {selected === 'brief' ? (
          <div className="studio-brief">
            <p className="mono">Brief dari klien</p>
            <p className="studio-brief-title">Gerbang di bawah bulan sabit</p>
            <p className="text-sm text-body sm:text-base">
              Gerbang batu yang membuka pandangan ke lembah pegunungan. Buat suasananya tenang, dengan cahaya bulan.
            </p>
          </div>
        ) : (
          <div role="img" aria-label={artworkLabel} className="w-full">
            <MoonGate sketch={selected === 'sketch'} />
          </div>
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
