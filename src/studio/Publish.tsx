import { useEffect, useState } from 'react'
import { Copy, ExternalLink, Eye, Globe, LogOut, Trash2 } from 'lucide-react'
import type { Project } from './model'
import { withoutUnderlay } from './underlay'
import {
  type Account,
  type Entry,
  account,
  connect,
  forget,
  link,
  linkedSlug,
  publish,
  published,
  remember,
  repo,
  slugify,
  validSlug,
  withdraw,
} from './publish'

const date = (n: number) => new Date(n).toLocaleString('es-EC', { dateStyle: 'medium', timeStyle: 'short' })

async function copy(text: string, warn: (m: string) => void) {
  try {
    await navigator.clipboard.writeText(text)
    warn('Enlace copiado.')
  } catch {
    warn(text)
  }
}

export function usePublished(active: boolean) {
  const [list, setList] = useState<Entry[] | null>(null)
  useEffect(() => {
    if (!active) return
    let live = true
    published()
      .then((l) => live && setList(l))
      .catch(() => live && setList([]))
    return () => {
      live = false
    }
  }, [active])
  return [list, setList] as const
}

// Lista pública: abre en solo lectura. Se usa en “Mis proyectos” y en Publicar.
export function PublishedList({
  list,
  view,
  warn,
  remove,
}: {
  list: Entry[] | null
  view: (slug: string) => void
  warn: (m: string) => void
  remove?: (slug: string) => void
}) {
  const [asking, ask] = useState('')
  if (!list) return <p className="note">Cargando proyectos publicados…</p>
  if (!list.length) return <p className="note">Aún no hay proyectos publicados.</p>
  return (
    <>
      {list.map((e) => (
        <div key={e.slug} className="row">
          <button className="file" onClick={() => view(e.slug)} title={'Ver ' + e.name}>
            <Eye />
            <span>
              {e.name}
              <small>Publicado {date(e.published)}</small>
            </span>
          </button>
          <button title={'Copiar enlace de ' + e.name} aria-label={'Copiar enlace de ' + e.name} onClick={() => copy(link(e.slug), warn)}>
            <Copy />
          </button>
          {remove &&
            (asking === e.slug ? (
              <button className="danger" onClick={() => (ask(''), remove(e.slug))}>
                Retirar
              </button>
            ) : (
              <button title={'Retirar ' + e.name} aria-label={'Retirar ' + e.name} onClick={() => ask(e.slug)}>
                <Trash2 />
              </button>
            ))}
        </div>
      ))}
    </>
  )
}

export function Publish({
  p,
  viewing,
  view,
  warn,
}: {
  p: Project
  viewing: string | null
  view: (slug: string) => void
  warn: (m: string) => void
}) {
  const [list, setList] = usePublished(true)
  const [who, setWho] = useState<Account | null>(account)
  const [token, setToken] = useState('')
  const [slug, setSlug] = useState(() => linkedSlug(p.id) ?? slugify(p.name))
  const [agreed, agree] = useState(false)
  const [busy, setBusy] = useState('')
  const [done, setDone] = useState<string | null>(null)
  const [error, setError] = useState('')
  const images = Object.values(withoutUnderlay(p).resources).some((r) => r.type === 'image')
  const existing = list?.find((e) => e.slug === slug)
  async function run(label: string, job: () => Promise<void>) {
    setBusy(label)
    setError('')
    try {
      await job()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy('')
    }
  }
  if (viewing)
    return (
      <>
        <p>Este proyecto ya está publicado. Comparte este enlace:</p>
        <div className="row share">
          <input readOnly value={link(viewing)} aria-label="Enlace público" onFocus={(e) => e.target.select()} />
          <button onClick={() => copy(link(viewing), warn)}>
            <Copy />
            Copiar
          </button>
        </div>
        <p className="note">Para cambiarlo, pulsa “Editar una copia”, haz tus cambios y vuelve a publicar.</p>
      </>
    )
  return (
    <>
      <p className="note">
        Publicar guarda el proyecto en el repositorio {repo} de GitHub. El sitio se actualiza solo y cualquiera con el
        enlace puede verlo en solo lectura o editar su propia copia.
      </p>
      {!who ? (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            run('Conectando…', async () => {
              setWho(await connect(token))
              setToken('')
            })
          }}
        >
          <h4>Conectar GitHub (una sola vez)</h4>
          <ol className="steps">
            <li>
              Abre{' '}
              <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noreferrer">
                crear token en GitHub <ExternalLink size={12} />
              </a>
              .
            </li>
            <li>Nombre: Trazo. Vencimiento: el que prefieras, por ejemplo 1 año.</li>
            <li>
              En <b>Repository access</b> elige <b>Only select repositories</b> y marca <b>{repo.split('/')[1]}</b>.
            </li>
            <li>
              En <b>Permissions</b> → <b>Repository permissions</b> → <b>Contents</b>, elige <b>Read and write</b>.
            </li>
            <li>Pulsa Generate token, cópialo y pégalo aquí.</li>
          </ol>
          <input
            className="nameinput"
            type="password"
            autoComplete="off"
            placeholder="github_pat_…"
            aria-label="Token de GitHub"
            value={token}
            onChange={(e) => setToken(e.target.value)}
          />
          <button className="primary" disabled={!!busy || !token.trim()}>
            {busy || 'Conectar'}
          </button>
          <p className="note">
            El token se guarda solo en este navegador. Sirve para escribir en el repositorio: no lo compartas.
          </p>
        </form>
      ) : done ? (
        <>
          <p>
            <b>Publicado.</b> El sitio tarda unos 2 minutos en mostrarlo. Este es el enlace:
          </p>
          <div className="row share">
            <input readOnly value={link(done)} aria-label="Enlace público" onFocus={(e) => e.target.select()} />
            <button onClick={() => copy(link(done), warn)}>
              <Copy />
              Copiar
            </button>
          </div>
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            run('Publicando…', async () => {
              const entry = await publish(p, slug, who)
              remember(p.id, slug)
              setList((old) => [entry, ...(old || []).filter((x) => x.slug !== slug)])
              setDone(slug)
            })
          }}
        >
          <label className="field">
            Nombre del enlace
            <input
              className="nameinput"
              value={slug}
              maxLength={60}
              aria-label="Nombre del enlace"
              onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))}
            />
          </label>
          <p className="note">
            {link(validSlug(slug) ? slug : '…')}
            {existing && (
              <>
                <br />
                Reemplazará la versión publicada el {date(existing.published)}.
              </>
            )}
          </p>
          {images && (
            <label className="check">
              <input type="checkbox" checked={agreed} onChange={(e) => agree(e.target.checked)} />
              Confirmo que las texturas importadas no son fotos de la casa ni datos privados.
            </label>
          )}
          <p className="note">
            Será público para cualquiera y queda en el historial de git aunque luego lo retires.
          </p>
          <button className="primary" disabled={!!busy || !validSlug(slug) || (images && !agreed)}>
            <Globe />
            {busy || (existing ? 'Actualizar publicación' : 'Publicar')}
          </button>
        </form>
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {who && (
        <p className="note">
          Conectado como {who.login}.{' '}
          <button
            className="link"
            onClick={() => {
              forget()
              setWho(null)
            }}
          >
            <LogOut size={12} /> Desconectar
          </button>
        </p>
      )}
      <h4>Publicados</h4>
      <PublishedList
        list={list}
        view={view}
        warn={warn}
        remove={
          who && !busy
            ? (s) =>
                run('Retirando…', async () => {
                  await withdraw(s, who)
                  setList((old) => (old || []).filter((x) => x.slug !== s))
                  warn('Retirado. El sitio se actualiza en unos 2 minutos.')
                })
            : undefined
        }
      />
    </>
  )
}
