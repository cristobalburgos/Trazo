export const stones = {
  marble: {name:'Marmolina blanca',color:'#eeeae0',radius:.018,rounded:false},
  ivory: {name:'Piedra natural blanco hueso (3–7 cm)',color:'#d9cdb8',radius:.026,rounded:true},
  gravel: {name:'Piedra chispa existente',color:'#6b747b',radius:.010,rounded:false},
  painted: {name:'Piedra chispa pintada de blanco',color:'#f5f3ed',radius:.010,rounded:false},
}
export type Stone = keyof typeof stones
export type Garden = {width:number;depth:number;thickness:number;stone:Stone}
export function readGarden(value:unknown):Garden|undefined {
  if(!value || typeof value!=='object') return
  const v=value as Garden
  if(![v.width,v.depth,v.thickness].every(n=>Number.isFinite(n)&&n>0) || v.width>10 || v.depth>10 || v.thickness>1 || !Object.hasOwn(stones,v.stone)) return
  return {width:v.width,depth:v.depth,thickness:v.thickness,stone:v.stone}
}
