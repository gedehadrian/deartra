import { policies } from '../../data/content.js'

export default function Policy() {
  return (
    <div className="surface p-5 sm:p-7">
      <h3 className="mb-2 text-xl font-bold">Aturan komisi</h3>
      <ul className="grid gap-3">
        {policies.map(({ title, body }) => (
          <li key={title}>
            <strong>{title}</strong>
            <p className="text-body">{body}</p>
          </li>
        ))}
      </ul>
    </div>
  )
}
