// Prefija las rutas de public/ con la base de Vite para que funcionen en un subdirectorio (GitHub Pages: /Trazo/).
export function asset(path: string) {
  return path.startsWith('/') && !path.startsWith('//') ? import.meta.env.BASE_URL + path.slice(1) : path
}

// La compilación pública (GitHub Pages) usa VITE_TRAZO_FOTOS=0 y borra dist/recorrido: no publica fotos de la casa.
export const photosAvailable = import.meta.env.VITE_TRAZO_FOTOS !== '0'
