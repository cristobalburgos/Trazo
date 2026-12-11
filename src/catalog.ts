export type Part={shape:'box'|'cylinder'|'sphere';size:[number,number,number];at:[number,number,number];color:string}
export type Asset={name:string;width:number;depth:number;height:number;parts:Part[]}
const box=(size:Part['size'],at:Part['at'],color:string):Part=>({shape:'box',size,at,color})
const round=(shape:'sphere'|'cylinder',size:Part['size'],at:Part['at'],color:string):Part=>({shape,size,at,color})
const graphite='#454b46', wood='#947050', sand='#d1baa0'
const feet=[-.36,.36].flatMap(x=>[-.36,.36].map(z=>box([.09,.43,.09],[x,.215,z],graphite)))
export const presets:Record<string,Asset>={
  Mobiliario:{name:'Silla de terraza',width:.55,depth:.58,height:.89,parts:[...feet,box([1,.08,.97],[0,.45,0],sand),box([1,.51,.10],[0,.745,.42],wood)]},
  Banco:{name:'Banco de madera',width:1.40,depth:.42,height:.45,parts:[box([1,.18,1],[0,.91,0],wood),...[-.38,.38].map(x=>box([.085,.84,.84],[x,.42,0],graphite))]},
  Mesa:{name:'Mesa auxiliar',width:.51,depth:.51,height:.58,parts:[round('cylinder',[1,.08,1],[0,.96,0],wood),round('cylinder',[.13,.91,.13],[0,.46,0],graphite),round('cylinder',[.82,.06,.82],[0,.03,0],graphite)]},
  Maceta:{name:'Macetero con follaje',width:.49,depth:.49,height:.78,parts:[round('cylinder',[.84,.45,.84],[0,.225,0],graphite),...[-.20,.12,0].map((x,i)=>round('sphere',[.55,.58,.65],[x,.66+i*.025,(i-1)*.15],['#536343','#475b36','#687b51'][i]))]},
  Luz:{name:'Baliza exterior',width:.16,depth:.16,height:.55,parts:[box([.63,.74,.63],[0,.37,0],graphite),box([.8,.18,.8],[0,.83,0],'#ffe2a8'),box([1,.08,1],[0,.96,0],graphite)]},
  Estructura:{name:'Muro recto',width:2,depth:.16,height:2.2,parts:[box([1,1,1],[0,.5,0],'#ebe9e0')]},
  Columna:{name:'Pilar de sección cuadrada',width:.25,depth:.25,height:2.2,parts:[box([1,1,1],[0,.5,0],graphite)]},
  Separador:{name:'Borde de concreto',width:1.2,depth:.06,height:.05,parts:[box([1,1,1],[0,.5,0],'#bcbcb7')]},
}
export function readAsset(value:unknown):Asset|undefined {
  if(!value || typeof value!=='object') return
  const a=value as Asset
  const triplet=(v:unknown,min:number,max:number)=>Array.isArray(v)&&v.length===3&&v.every(n=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max)
  if(typeof a.name!=='string'||!a.name.trim()||![a.width,a.depth,a.height].every(n=>typeof n==='number'&&n>=.01&&n<=12)
    ||!Array.isArray(a.parts)||!a.parts.length||a.parts.length>96
    ||!a.parts.every(p=>p&&['box','cylinder','sphere'].includes(p.shape)&&triplet(p.size,.001,2)&&triplet(p.at,-1,2)&&typeof p.color==='string'&&/^#[a-f0-9]{6}$/i.test(p.color))) return
  return {name:a.name.trim().slice(0,80),width:a.width,depth:a.depth,height:a.height,parts:a.parts.map(p=>({shape:p.shape,size:p.size,at:p.at,color:p.color}))}
}
