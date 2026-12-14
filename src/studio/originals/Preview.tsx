import { useEffect, useRef, useState } from 'react'
import { Maximize } from 'lucide-react'
import type { Choice } from './catalog'
import { showroom } from './showroom'
export default function Preview({ v }: { v: Choice }) {
  const ref = useRef<HTMLDivElement>(null)
  const view = useRef<ReturnType<typeof showroom> | null>(null)
  const [message, status] = useState('Cargando modelo…')
  useEffect(() => {
    try {
      view.current = showroom(ref.current!, status)
    } catch {
      status('No se pudo iniciar WebGL. Puedes colocar la pieza en el plano 2D.')
    }
    return () => view.current?.dispose()
  }, [])
  useEffect(() => view.current?.show(v), [v])
  return (
    <div className="og-view" data-ready={!message}>
      <div ref={ref} aria-label={'Modelo 3D de ' + v.base.name} />
      {message ? (
        <span role="status">{message}</span>
      ) : (
        <>
          <small>Arrastra para girar · Zoom con rueda o dos dedos</small>
          <button aria-label="Encuadrar modelo" onClick={() => view.current?.fit()}>
            <Maximize />
          </button>
        </>
      )}
    </div>
  )
}
