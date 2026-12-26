// Modelo 3D do robô da MOTORHEAD, montado com peças da biblioteca LDraw nas
// posições medidas nas fotos (assets/robo.glb).
// Unidade: 1 = um furo de peça LEGO Technic (8 mm). +X é a frente do robô.

const box = document.querySelector('.robot')
const stage = box?.querySelector('.stage')
const canvas = stage?.querySelector('canvas')

// raio da arena, com a borda
const EDGE = 27.4

if (canvas) {
  // no HTML o palco nasce escondido: sem este arquivo, não sobra um espaço vazio
  box.classList.remove('no-3d')
  // a biblioteca 3D só é baixada quando o robô está perto de aparecer
  const near = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return
      near.disconnect()
      start().catch(() => {
        // sem WebGL ou sem conexão: a seção fica sem o modelo
        box.classList.add('no-3d')
        window.dispatchEvent(new Event('resize'))
      })
    },
    { rootMargin: '500px 0px' }
  )
  near.observe(stage)
}

async function start() {
  // sem WebGL, nem vale baixar a biblioteca
  const context = canvas.getContext('webgl2', { antialias: true, alpha: true })
  if (!context) throw new Error('sem WebGL')

  // leva junto a versão deste arquivo, para o navegador não misturar cópias
  const { search } = new URL(import.meta.url)
  const THREE = await import(`../src/js/three.js${search}`)

  const renderer = new THREE.WebGLRenderer({
    canvas,
    context,
    antialias: true,
    alpha: true
  })
  renderer.shadowMap.enabled = true

  const scene = new THREE.Scene()
  scene.add(new THREE.HemisphereLight('#ffffff', '#7f869c', 1.35))
  const sun = new THREE.DirectionalLight('#ffffff', 2.1)
  sun.position.set(18, 42, 24)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.radius = 5
  sun.shadow.bias = -0.0006
  sun.shadow.normalBias = 0.06
  Object.assign(sun.shadow.camera, {
    left: -34,
    right: 34,
    top: 34,
    bottom: -34,
    far: 110
  })
  scene.add(sun)

  scene.add(buildArena(THREE))
  const { robot, wheels } = await loadRobot(THREE, search)
  scene.add(robot)

  // as rampas têm tamanhos diferentes: o meio do corpo não é o eixo das rodas
  const body = new THREE.Box3().setFromObject(robot)
  const view = { yaw: 0.72, pitch: 0.6 }
  // um pouco para o lado da câmera: a altura do robô o faz parecer mais atrás
  const NUDGE = 6
  const middle = -(body.min.x + body.max.x) / 2
  const home = {
    x: middle + NUDGE * Math.cos(view.yaw),
    z: NUDGE * Math.sin(view.yaw),
    angle: 0
  }

  /* ---------- câmera ---------- */

  const camera = new THREE.PerspectiveCamera(26, 1, 1, 400)

  function placeCamera() {
    // distância em que a arena inteira cabe na altura e na largura do quadro
    const radius = EDGE * 1.05
    const slope = Math.tan((camera.fov * Math.PI) / 360)
    const up = Math.sin(view.pitch)
    const along = Math.cos(view.pitch)
    const distance = Math.max(
      radius * (up / slope + along),
      radius * Math.hypot(1 / (slope * camera.aspect), along)
    )
    camera.position.set(
      distance * along * Math.cos(view.yaw),
      distance * up,
      distance * along * Math.sin(view.yaw)
    )
    camera.lookAt(0, 0, 0)
  }

  /* ---------- percurso ---------- */

  // cada passo: duração, distância e giro. Começa e termina parado no centro
  const R = 7
  const HALF = Math.PI / 2
  // a volta é em torno do meio da arena, então a ida e o retorno são maiores
  const REACH = R + home.x - middle
  const route = [
    { time: 1, move: 0, turn: 0 },
    { time: 1.7, move: -REACH, turn: 0 },
    { time: 1.7, move: 2 * R, turn: 0 },
    { time: 0.8, move: 0, turn: HALF },
    { time: 2.6, move: Math.PI * R, turn: Math.PI },
    { time: 0.8, move: 0, turn: HALF },
    { time: 1.7, move: REACH, turn: 0 }
  ]
  const TRACK = 8.9
  const WHEEL = 3.5
  const smooth = (x) => x * x * (3 - 2 * x)
  const pose = { ...home }
  let step = 0
  let progress = 0

  function advance(seconds) {
    let left = seconds
    while (left > 0) {
      const { time, move, turn } = route[step]
      const slice = Math.min(left, 1 / 120, time * (1 - progress) + 1e-6)
      const next = Math.min(1, progress + slice / time)
      const share = smooth(next) - smooth(progress)
      const go = move * share
      const spin = turn * share
      const heading = pose.angle + spin / 2
      pose.x += go * Math.cos(heading)
      pose.z -= go * Math.sin(heading)
      pose.angle += spin
      // cada roda gira conforme o caminho que percorre no chão
      wheels.forEach(({ mesh, side }) => {
        mesh.rotation.z -= (go + side * spin * TRACK) / WHEEL
      })
      progress = next
      left -= slice
      if (progress >= 1) {
        progress = 0
        step = (step + 1) % route.length
        // volta exata ao ponto de partida: o erro de conta não se acumula
        if (step === 0) Object.assign(pose, home)
      }
    }
    robot.position.set(pose.x, 0, pose.z)
    robot.rotation.y = pose.angle
  }

  /* ---------- liga e desliga ---------- */

  // anda sozinho por padrão; fica parado para quem pede menos movimento
  const still = window.matchMedia('(prefers-reduced-motion: reduce)')
  let seen = false
  let held = false
  let speed = 0
  let timer = 0
  const REST = 4000
  const EASE = 0.35
  const moving = () => !still.matches && seen && !held

  // o visitante mexeu: o robô freia e espera
  function hold() {
    clearTimeout(timer)
    held = true
    request()
  }

  // volta a andar depois de um tempo sem ninguém mexer
  function release(wait = REST) {
    clearTimeout(timer)
    timer = setTimeout(() => {
      held = false
      request()
    }, wait)
  }

  /* ---------- desenho sob demanda ---------- */

  let visible = true
  let frame = 0
  let before = 0

  function draw(now) {
    frame = 0
    const seconds = before ? Math.min(0.05, (now - before) / 1000) : 0
    before = now
    const goal = moving() ? 1 : 0
    const change = seconds / EASE
    speed += Math.min(change, Math.max(-change, goal - speed))
    advance(seconds * speed)
    placeCamera()
    renderer.render(scene, camera)
    if (visible && (goal || speed)) request()
    else before = 0
  }

  function request() {
    if (!frame) frame = requestAnimationFrame(draw)
  }

  new ResizeObserver(() => {
    const { clientWidth: width, clientHeight: height } = stage
    if (!width || !height) return
    // aqui, e não só no começo: o zoom e a troca de monitor mudam a densidade
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    request()
  }).observe(stage)

  new IntersectionObserver(
    (entries) => {
      const { isIntersecting, intersectionRatio } = entries[entries.length - 1]
      visible = isIntersecting
      // só começa quando dá para ver o robô parado no centro
      if (intersectionRatio >= 0.5) seen = true
      if (visible) request()
    },
    { threshold: [0, 0.5] }
  ).observe(stage)

  /* ---------- controles ---------- */

  function turnView(yaw, pitch) {
    view.yaw += yaw
    view.pitch = Math.min(1.35, Math.max(0.12, view.pitch + pitch))
    request()
  }

  let last = null
  stage.addEventListener('pointerdown', (event) => {
    if (event.button) return
    last = { x: event.clientX, y: event.clientY }
    stage.setPointerCapture(event.pointerId)
    hold()
  })
  stage.addEventListener('pointermove', (event) => {
    if (!last) return
    turnView((event.clientX - last.x) * 0.01, (event.clientY - last.y) * 0.006)
    last = { x: event.clientX, y: event.clientY }
  })
  stage.addEventListener('pointerup', () => {
    if (last) release()
    last = null
  })
  stage.addEventListener('pointercancel', () => {
    // no celular, o toque virou rolagem da página: não conta como interação
    if (last) release(0)
    last = null
  })
  stage.addEventListener('keydown', (event) => {
    const turn = {
      ArrowLeft: [-0.2, 0],
      ArrowRight: [0.2, 0],
      ArrowUp: [0, 0.12],
      ArrowDown: [0, -0.12]
    }[event.key]
    if (!turn) return
    event.preventDefault()
    hold()
    release()
    turnView(...turn)
  })

  // o sistema pode tomar a placa de vídeo e devolver com o robô parado
  canvas.addEventListener('webglcontextrestored', request)

  request()
}

function buildArena(THREE) {
  const arena = new THREE.Group()
  const part = (radius, height, y, color) => {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, height, 96),
      new THREE.MeshStandardMaterial({ color, roughness: 0.9 })
    )
    mesh.position.y = y
    mesh.receiveShadow = true
    arena.add(mesh)
  }
  part(EDGE, 1, -0.54, '#24272d')
  part(EDGE - 1.4, 1, -0.5, '#a9b5b4')
  return arena
}

// o arquivo traz o corpo e cada par de rodas em separado, para as rodas girarem
async function loadRobot(THREE, search) {
  const loader = new THREE.GLTFLoader()
  loader.setMeshoptDecoder(THREE.MeshoptDecoder)
  const { scene: robot } = await loader.loadAsync(
    new URL(`../assets/robo.glb${search}`, import.meta.url).href
  )
  robot.traverse((part) => {
    if (!part.isMesh) return
    part.castShadow = true
    part.receiveShadow = true
    // o modelo é só casca, sem o lado de dentro: a sombra sai da face de fora
    part.material.shadowSide = THREE.FrontSide
  })
  // girando para a esquerda, a roda do lado +Z (direita) anda mais
  const wheels = [
    { mesh: robot.getObjectByName('rodaD'), side: 1 },
    { mesh: robot.getObjectByName('rodaE'), side: -1 }
  ]
  return { robot, wheels }
}
