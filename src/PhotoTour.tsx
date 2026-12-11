import { useState } from 'react'
import { ArrowLeft, ArrowRight, Box, Calculator } from 'lucide-react'
import './tour.css'

const stops = [
  { id: 'fondo', name: 'Muro del fondo', caption: 'Desde la corredera hacia los tres paños del muro.', paint: true },
  { id: 'fachada', name: 'Fachada y maceteros', caption: 'Vista desde el patio hacia los laureles y la puerta corredera.', paint: true },
  { id: 'esquina', name: 'Esquina del patio', caption: 'Encuentro del muro del fondo con el lateral ampliado.', paint: false },
  { id: 'textura', name: 'Detalle del muro', caption: 'La unión del tramo gris y el pilar necesita revisión antes del acabado.', paint: false },
  { id: 'pasillo', name: 'Acceso lateral', caption: 'Desde el patio hacia el pasillo de la lavandería.', paint: false },
  { id: 'lavanderia', name: 'Lavandería', caption: 'Cubierta, lavadero y registro al final del pasillo.', paint: false },
]

export function PhotoTour({ onModel, onBudget }: { onModel: () => void; onBudget: () => void }) {
  const [index, setIndex] = useState(0)
  const [proposed, setProposed] = useState(true)
  const stop = stops[index]
  const painted = proposed && stop.paint
  const src = (id: string, finish = false) => `/recorrido/${id}${finish ? '-pintado' : ''}.webp`
  function step(delta: number) {
    setIndex(current => (current + delta + stops.length) % stops.length)
  }
  return <div className="tour-work">
    <section className="tour-card panel" aria-label="Recorrido fotográfico">
      <header className="tour-head">
        <div><h2>{stop.name}</h2><span>{index + 1} de {stops.length} vistas</span></div>
        {stop.paint && <div className="segmented" aria-label="Acabado en fotografía">
          <button aria-pressed={!proposed} onClick={() => setProposed(false)}>Actual</button>
          <button aria-pressed={proposed} onClick={() => setProposed(true)}>Pintado</button>
        </div>}
      </header>
      <figure>
        <div className="tour-photo">
          <img src={src(stop.id, painted)} alt={`${stop.name}. ${painted ? 'Simulación de pintura' : 'Fotografía del estado actual'}. ${stop.caption}`}/>
          <span className="tour-photo-label">{painted ? 'Simulación de pintura' : 'Foto actual'}</span>
          <div className="tour-arrows">
            <button aria-label="Vista anterior" onClick={() => step(-1)}><ArrowLeft size={20}/></button>
            <button aria-label="Vista siguiente" onClick={() => step(1)}><ArrowRight size={20}/></button>
          </div>
        </div>
        <figcaption>{stop.caption}</figcaption>
      </figure>
      <div className="tour-thumbs" aria-label="Vistas del recorrido">{stops.map((s,i) =>
        <button key={s.id} aria-pressed={index===i} onClick={() => setIndex(i)}>
          <img src={src(s.id)} alt="" loading="lazy"/><span>{s.name}</span>
        </button>)}</div>
    </section>
    <aside className="tour-notes">
      <section className="panel"><h2>Acabados de la primera etapa</h2>
        <div className="tour-swatch"><i style={{background:'#f8f8f5'}}/><span><b>Paredes</b><small>Blanco puro · acabado mate</small></span></div>
        <div className="tour-swatch"><i style={{background:'#515654'}}/><span><b>Pilares</b><small>Búho Nocturno · EZ 4382</small></span></div>
        <div className="tour-swatch"><i style={{background:'#606368'}}/><span><b>Maceteros</b><small>Gris oscuro sobre los existentes</small></span></div>
        <p>El tono en pantalla aproxima la pintura bajo la luz nocturna del patio. Prueba la adherencia del gris en una maceta antes de pintar el conjunto.</p>
      </section>
      <section className="panel"><h2>Orden de trabajo</h2>
        <ol><li>Revisar y reparar las paredes. Respetar el curado del material.</li><li>Preparar la superficie, sellar y pintar muros y pilares. Probar el acabado de los maceteros.</li><li>Al terminar, revisar el saldo y decidir si alcanza para el piso.</li></ol>
        <button className="btn" onClick={onBudget}><Calculator size={16}/>Ver presupuesto</button>
      </section>
      <button className="btn tour-model" onClick={onModel}><Box size={17}/>Caminar por el modelo 3D</button>
    </aside>
  </div>
}
