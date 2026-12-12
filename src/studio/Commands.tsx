import { useState } from 'react'
import { Check, Eye, FileJson, Trash2, X } from 'lucide-react'
import type { Project } from './model'
import { plan, example, type Plan, type Change } from './commands'
import './visual.css'

// Panel de comandos: escribir un lote JSON, previsualizarlo en el plano y la vista 3D
// y confirmarlo como un único paso del historial.
export function Commands({
  p,
  draft,
  preview,
  apply,
  close,
}: {
  p: Project
  draft: Plan | null
  preview: (plan: Plan | null) => void
  apply: (plan: Plan) => void
  close: () => void
}) {
  const [text, write] = useState(() => JSON.stringify(example, null, 2))
  const [error, fail] = useState('')
  const [agree, accept] = useState(false)
  function check() {
    try {
      const result = plan(p, text)
      fail('')
      accept(false)
      preview(result)
    } catch (e) {
      preview(null)
      fail((e as Error).message)
    }
  }
  const list = (title: string, items: Change[]) =>
    items.length > 0 && (
      <details open={items.length <= 8}>
        <summary>
          {title} · {items.length}
        </summary>
        <ul>
          {items.map((a) => (
            <li key={a.id}>{a.label}</li>
          ))}
        </ul>
      </details>
    )
  const empty = draft && !draft.added.length && !draft.changed.length && !draft.removed.length && !draft.notes.length
  return (
    <>
      <div className="panel-heading">
        <h2>Comandos</h2>
        <button
          title="Cerrar comandos"
          onClick={() => {
            preview(null)
            close()
          }}
        >
          <X />
        </button>
      </div>
      <div className="scroll vision commands">
        <section>
          <h4>Lote JSON</h4>
          <p className="note">
            Cada comando se valida y se aplica sobre una copia. Si uno falla, no cambia nada. Las medidas van en metros
            y los giros en grados.
          </p>
          <textarea
            aria-label="Comandos JSON"
            spellCheck={false}
            value={text}
            onChange={(e) => {
              write(e.target.value)
              if (draft) preview(null)
            }}
          />
          <div className="v-pair day">
            <button onClick={() => write(JSON.stringify(example, null, 2))}>
              <FileJson />
              Ejemplo
            </button>
            <button
              onClick={() => {
                write('')
                preview(null)
                fail('')
              }}
            >
              <Trash2 />
              Vaciar
            </button>
          </div>
          <button className="primary" onClick={check}>
            <Eye />
            Previsualizar
          </button>
          {error && (
            <p className="note command-error" role="alert">
              {error}
            </p>
          )}
        </section>
        {draft && (
          <section className="command-plan" aria-live="polite">
            <h4>Vista previa</h4>
            <p className="note">El plano y la vista 3D muestran el resultado resaltado. Aún no se guardó nada.</p>
            {empty && <p className="note">El lote no cambia el proyecto.</p>}
            {list('Se añaden', draft.added)}
            {list('Se modifican', draft.changed)}
            {list('Se eliminan', draft.removed)}
            {draft.notes.length > 0 && (
              <ul>
                {draft.notes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            )}
            {draft.destructive && (
              <label className="row danger">
                <input type="checkbox" checked={agree} onChange={(e) => accept(e.target.checked)} />
                Entiendo que se eliminarán {draft.removed.length} piezas. Se puede deshacer en esta sesión.
              </label>
            )}
            <div className="v-pair day">
              <button onClick={() => preview(null)}>
                <X />
                Descartar
              </button>
              <button
                className="primary"
                disabled={!!empty || (draft.destructive && !agree)}
                onClick={() => {
                  apply(draft)
                  accept(false)
                }}
              >
                <Check />
                Aplicar
              </button>
            </div>
          </section>
        )}
      </div>
    </>
  )
}
