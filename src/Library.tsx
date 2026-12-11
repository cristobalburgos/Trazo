import {useState} from 'react'
import {PackagePlus, Search, ImagePlus, Armchair, Lamp, PanelsTopLeft, Flower2} from 'lucide-react'
import {presets,readAsset,type Asset} from './catalog'
export function Library({onAdd}:{onAdd:(item:Asset)=>void}) {
  const [search,filter]=useState('')
  const [photos,setPhotos]=useState<File[]>([])
  const [status,setStatus]=useState('')
  const [loading,setLoading]=useState(false)
  return <aside className="editor-library panel">
    <h2>Biblioteca</h2>
    <label className="library-search"><Search size={17}/><input aria-label="Buscar artículos" placeholder="Buscar en el catálogo" value={search} onChange={e=>filter(e.target.value)}/></label>
    <div className="catalog-grid">{Object.entries(presets).filter(([,asset])=>asset.name.toLowerCase().includes(search.trim().toLowerCase())).map(([key,asset])=>{
      const Icon=key==='Maceta'?Flower2:key==='Luz'?Lamp:['Estructura','Columna','Separador'].includes(key)?PanelsTopLeft:Armchair
      return <button key={key} onClick={()=>onAdd(asset)}><Icon size={27}/><span>{asset.name}</span><PackagePlus size={14}/></button>
    })}</div>
    <details className="photo-import">
      <summary><ImagePlus size={17}/> Crear artículo con fotos</summary>
      <form onSubmit={async e=>{
        e.preventDefault()
        if(photos.length<4||photos.length>5||photos.some(file=>file.size>8_000_000)){setStatus('Elige 4 o 5 fotos JPG o PNG de hasta 8 MB cada una.');return}
        const data=new FormData(e.currentTarget)
        setLoading(true)
        try{
          const images=await Promise.all(photos.map(file=>new Promise<string>((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result));r.onerror=reject;r.readAsDataURL(file)})))
          const payload={name:data.get('name'),width:Number(data.get('width'))/100,depth:Number(data.get('depth'))/100,height:Number(data.get('height'))/100,images}
          const url=URL.createObjectURL(new Blob([JSON.stringify(payload)],{type:'application/json'}))
          const a=document.createElement('a');a.href=url;a.download='solicitud-codex.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
          setStatus('Solicitud descargada. Adjunta el archivo en este chat de Codex para modelar el artículo. Luego importa el resultado.')
        }catch{setStatus('No se pudieron leer las fotos.')}
        finally{setLoading(false)}
      }}>
        <p>Agrega fotos del frente, ambos lados, la parte posterior y, si puedes, una vista superior.</p>
        <label className="field">Nombre<input name="name" required maxLength={80}/></label>
        <div className="asset-dimensions">{([['width','Ancho'],['depth','Fondo'],['height','Alto']] as const).map(([key,label])=><label className="field" key={key}>{label} (cm)<input name={key} type="number" min="1" max="1200" step="any" required/></label>)}</div>
        <label className="field">Fotos del artículo<input type="file" accept="image/jpeg,image/png" multiple onChange={e=>setPhotos(Array.from(e.target.files??[]))}/></label>
        <button type="submit" className="btn" disabled={loading}>Preparar para Codex</button>
      </form>
    </details>
    <label className="field import-article">Importar artículo JSON<input type="file" accept=".json,application/json" onChange={async e=>{
      const file=e.target.files?.[0];e.target.value=''
      if(!file) return
      try{
        if(file.size>100_000) throw Error()
        const asset=readAsset(JSON.parse(await file.text()))
        if(!asset)throw Error()
        onAdd(asset);setStatus('Artículo añadido al plano.')
      }catch{setStatus('El archivo no contiene un modelo compatible.')}
    }}/></label>
    {status&&<p className="library-status" role="status">{status}</p>}
  </aside>
}
