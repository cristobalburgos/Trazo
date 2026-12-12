import * as T from 'three'

// Resolve an oversampled linear render, using depth discontinuities for contact shading.
// The editor keeps its own interactive camera, viewport and pixel ratio.
const fragmentShader = `
uniform sampler2D beauty;
uniform sampler2D zBuffer;
uniform vec2 clipRange;
uniform vec2 texel;
uniform float strength;
uniform float pixels;
varying vec2 vUv;
float distanceAt(vec2 uv){
 float d=texture2D(zBuffer,uv).r;
 return clipRange.x*clipRange.y/(clipRange.y-d*(clipRange.y-clipRange.x));
}
void main(){
 float z=distanceAt(vUv);
 float occ=0.;
 if(strength>0. && z<100.){
   float radius=clamp(.23*pixels/z,3.,54.);
   float bias=.006+z*.001;
   float phase=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283;
   for(int i=0;i<10;i++){
     float a=float(i)*2.39996+phase;
     vec2 delta=texel*vec2(cos(a),sin(a))*radius*(float(i)+1.)*.1;
     float p=z-distanceAt(vUv+delta);
     float q=z-distanceAt(vUv-delta);
     float attenuation=1.-smoothstep(.05,.38,max(abs(p),abs(q)));
     occ+=attenuation*smoothstep(bias,.09+bias,p+q);
   }
 }
 vec3 rgb=texture2D(beauty,vUv).rgb;
 gl_FragColor=vec4(rgb*(1.-strength*occ*.044),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
export function capture(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  width: number,
  jpg: boolean,
  ao: boolean,
): Promise<Blob> {
  const height = (width * 9) / 16
  const w = width === 1280 ? 1920 : 2560,
    h = (w * 9) / 16
  const pp = renderer.getPixelRatio(),
    size = renderer.getSize(new T.Vector2()),
    prev = renderer.getRenderTarget()
  const view = camera.clone()
  view.aspect = 16 / 9
  view.near = 0.045
  view.far = 1500
  view.updateProjectionMatrix()
  const hidden: T.Object3D[] = []
  const surface = document.createElement('canvas')
  surface.width = width
  surface.height = height
  const target = new T.WebGLRenderTarget(w, h, {
    type: renderer.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
  })
  target.depthTexture = new T.DepthTexture(w, h)
  const pass = new T.ShaderMaterial({
    uniforms: {
      beauty: { value: target.texture },
      zBuffer: { value: target.depthTexture },
      texel: { value: new T.Vector2(1 / w, 1 / h) },
      clipRange: { value: new T.Vector2(view.near, view.far) },
      strength: { value: ao ? 1 : 0 },
      pixels: { value: h * 0.5 * view.projectionMatrix.elements[5] },
    },
    vertexShader: 'varying vec2 vUv; void main(){vUv=uv; gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader,
    depthTest: false,
    depthWrite: false,
  })
  const screen = new T.Scene(),
    quad = new T.Mesh(new T.PlaneGeometry(2, 2), pass)
  quad.frustumCulled = false
  screen.add(quad)
  try {
    scene.traverse((o) => {
      if (o.visible && (o instanceof T.BoxHelper || o instanceof T.GridHelper || o.name === 'gizmo')) {
        hidden.push(o)
        o.visible = false
      }
    })
    renderer.setPixelRatio(1)
    renderer.setSize(w, h, false)
    renderer.setRenderTarget(target)
    renderer.render(scene, view)
    renderer.setRenderTarget(null)
    renderer.render(screen, new T.OrthographicCamera(-1, 1, 1, -1, 0, 1))
    const ctx = surface.getContext('2d')!
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(renderer.domElement, 0, 0, width, height)
    if (renderer.getContext().isContextLost()) throw Error('Se perdió la conexión gráfica. Prueba HD.')
  } finally {
    renderer.setRenderTarget(prev)
    renderer.setPixelRatio(pp)
    renderer.setSize(size.x, size.y, false)
    hidden.forEach((o) => (o.visible = true))
    target.dispose()
    pass.dispose()
    quad.geometry.dispose()
    renderer.render(scene, camera)
  }
  return new Promise((resolve, reject) =>
    surface.toBlob(
      (b) => (b ? resolve(b) : reject(Error('No se pudo crear la imagen.'))),
      jpg ? 'image/jpeg' : 'image/png',
      0.96,
    ),
  )
}
