import type {FormEvent} from 'react'
import {stones,type Garden,type Stone} from './garden'
export function GardenEditor({garden,save}:{garden:Garden;save:(value:Garden)=>void}) {
  const cm=(v:number)=>Number((v*100).toFixed(2))
  const liters=garden.width*garden.depth*garden.thickness*1000
  function apply(e:FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fields=new FormData(e.currentTarget)
    save({width:Number(fields.get('width'))/100,depth:Number(fields.get('depth'))/100,thickness:Number(fields.get('thickness'))/100,stone:fields.get('stone') as Stone})
  }
  return <form className="garden-editor" onSubmit={apply}><h3>Medidas de la jardinera</h3>
    {([['width','Largo'],['depth','Ancho'],['thickness','Espesor de piedra']] as const).map(([key,label])=><label className="field" key={key}>{label} (cm)<input name={key} type="number" inputMode="decimal" step="any" min=".1" max={key==='thickness'?100:1000} required defaultValue={cm(garden[key])}/></label>)}
    <label className="field">Acabado de piedra<select name="stone" defaultValue={garden.stone}>{Object.entries(stones).map(([key,s])=><option key={key} value={key}>{s.name}</option>)}</select></label>
    <button className="btn" type="submit">Aplicar a la jardinera</button>
    <p>{(garden.width*garden.depth).toLocaleString('es-EC',{maximumFractionDigits:3})} m² · {liters.toLocaleString('es-EC',{maximumFractionDigits:2})} litros de piedra antes de descontar macetas.</p>
    {garden.stone==='marble' && <a href="https://piedratierra.ec/piedra-decorativa-natural/piedra-marmolina-blanca/" target="_blank" rel="noreferrer">Ver marmolina en PiedraTierra · saco de 20 L</a>}
    {garden.stone==='ivory' && <a href="https://jardines.ec/venta-plantas/superficies-para-jardin/piedra-decorativa-blanca" target="_blank" rel="noreferrer">Ver piedra blanco hueso en Jardines.ec</a>}
    {garden.stone==='painted' && <p>Prueba primero un puñado de chispa con pintura de exterior compatible con piedra. Deja que cure y frota las piezas para comprobar el desgaste.</p>}
  </form>
}
