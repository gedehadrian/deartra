import { Eyebrow } from '../print.jsx'

export function SectionHeading({ tag, children }) {
  return (
    <div className="section-head">
      <Eyebrow>{tag}</Eyebrow>
      <h2 className="section-title">{children}</h2>
    </div>
  )
}
