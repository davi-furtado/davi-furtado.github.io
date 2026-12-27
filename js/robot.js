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
  const assembly = prepareAssembly(THREE, robot)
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

  // Manobras prontas, sorteadas como cartas de um baralho: todas saem uma vez,
  // em ordem aleatória, antes de embaralhar de novo. O robô acelera e freia aos
  // poucos, então uma manobra emenda na outra.
  const TRACK = 8.9
  const WHEEL = 3.5
  // até onde o meio do corpo pode ir sem nenhuma ponta passar da borda
  const half = body.getSize(new THREE.Vector3()).multiplyScalar(0.5)
  const LIMIT = EDGE - 2 - Math.hypot(half.x, half.z)
  const pose = { ...home }
  const pace = { go: 0, spin: 0 }
  const between = (low, high) => low + Math.random() * (high - low)
  const clamp = (value, top) => Math.min(top, Math.max(-top, value))
  // o ponto da arena que está `ahead` à frente do meio do corpo
  const spot = (ahead = 0) => ({
    x: pose.x + (ahead - middle) * Math.cos(pose.angle),
    z: pose.z - (ahead - middle) * Math.sin(pose.angle)
  })
  // quanto falta girar para apontar para um lugar, pelo lado mais curto
  const aim = ({ x, z }) => {
    const here = spot()
    const turn = Math.atan2(here.z - z, x - here.x) - pose.angle
    return Math.atan2(Math.sin(turn), Math.cos(turn))
  }

  // quanto dá para andar em linha reta, para a frente (1) ou de ré (-1)
  function room(way) {
    const { x, z } = spot()
    const along = way * (x * Math.cos(pose.angle) - z * Math.sin(pose.angle))
    return (
      Math.sqrt(Math.max(0, along ** 2 + LIMIT ** 2 - x ** 2 - z ** 2)) - along
    )
  }

  // giro para a esquerda é positivo
  const spin = (left) => ({ kind: 'spin', left, time: 6 })
  const lap = (side) => ({
    kind: 'lap',
    side,
    left: 2 * Math.PI,
    cruise: between(8, 11),
    time: 14
  })
  const straight = (way) => {
    const free = room(way)
    // sem espaço, antes se vira para o meio da arena
    if (free < LIMIT * 0.8) {
      const turn = aim({ x: 0, z: 0 })
      deck.push(way > 0 ? 'front' : 'back')
      return spin(way > 0 ? turn : turn - Math.sign(turn || 1) * Math.PI)
    }
    const left = free * between(0.75, 1)
    return { kind: 'straight', way, left, cruise: between(7, 11), time: 5 }
  }
  // tira a carta de cima; vazio, embaralha de novo sem repetir a última
  function pick(deck, cards) {
    if (!deck.length) {
      deck.push(...cards)
      for (let i = deck.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[deck[i], deck[j]] = [deck[j], deck[i]]
      }
      if (deck.at(-1) === deck.last) deck.unshift(deck.pop())
    }
    deck.last = deck.pop()
    return deck.last
  }
  // giros em graus, com um baralho para cada lado
  const ANGLES = [30, 45, 60, 90, 180, 360]
  const angles = { left: [], right: [] }
  const degrees = (side) => (pick(angles[side], ANGLES) * Math.PI) / 180
  const moves = {
    lapLeft: () => lap(1),
    lapRight: () => lap(-1),
    spinLeft: () => spin(degrees('left')),
    spinRight: () => spin(-degrees('right')),
    front: () => straight(1),
    back: () => straight(-1)
  }
  // os giros são curtos: entram duas vezes por rodada
  const CARDS = [...Object.keys(moves), 'spinLeft', 'spinRight']
  const deck = []
  // na chegada, fica um instante parado antes de sair
  let act = { kind: 'pause', time: 1 }

  function choose() {
    // às vezes, um respiro entre duas manobras
    if (act.kind !== 'pause' && Math.random() < 0.3)
      return { kind: 'pause', time: between(0.2, 0.6) }
    return moves[pick(deck, CARDS)]()
  }

  // velocidade e giro que a manobra pede agora; sem resposta, ela acabou
  function wish(slice) {
    act.time -= slice
    if (act.time <= 0) return null
    if (act.kind === 'pause') return { go: 0, spin: 0 }
    if (act.kind === 'spin') {
      act.left -= pace.spin * slice
      if (Math.abs(act.left) < 0.01) return null
      return { go: 0, spin: clamp(act.left * 4, 2.4) }
    }
    if (act.kind === 'straight') {
      act.left -= Math.abs(pace.go) * slice
      if (act.left < 0.3) return null
      return { go: act.way * Math.min(act.cruise, act.left * 3), spin: 0 }
    }
    // volta na arena: sai em direção ao círculo e o segue até completar 360°
    const { x, z } = spot()
    const angle = Math.atan2(-z, x)
    const far = Math.hypot(x, z)
    const ring = LIMIT * 0.85
    const passed = angle - (act.angle ?? angle)
    act.angle = angle
    if (far > ring / 2)
      act.left -= act.side * Math.atan2(Math.sin(passed), Math.cos(passed))
    if (act.left <= 0) return null
    const lean = Math.min(1, Math.max(-0.5, 1 - (ring - far) / (ring * 0.6)))
    const turn = angle + (act.side * lean * Math.PI) / 2 - pose.angle
    const miss = Math.atan2(Math.sin(turn), Math.cos(turn))
    const go = Math.max(0, Math.cos(miss)) ** 2 * act.cruise
    return { go, spin: (act.side * go) / ring + clamp(miss * 2.5, 2.2) }
  }

  function advance(seconds) {
    let left = seconds
    while (left > 0) {
      const slice = Math.min(left, 1 / 120)
      left -= slice
      let want = wish(slice)
      if (!want) {
        act = choose()
        want = wish(slice)
      }
      // perto da borda, freia antes de chegar nela
      const next = spot(want.go * 0.35)
      const now = spot()
      const reach = Math.hypot(next.x, next.z)
      if (reach > Math.hypot(now.x, now.z)) {
        want.go *= Math.min(1, Math.max(0, LIMIT + 0.5 - reach))
        if (act.kind === 'straight' && reach > LIMIT) act.time = 0
      }
      pace.go += clamp(want.go - pace.go, 16 * slice)
      pace.spin += clamp(want.spin - pace.spin, 6 * slice)
      const go = pace.go * slice
      const turn = pace.spin * slice
      const heading = pose.angle + turn / 2
      pose.x += go * Math.cos(heading)
      pose.z -= go * Math.sin(heading)
      pose.angle += turn
      // cada roda gira conforme o caminho que percorre no chão
      wheels.forEach(({ mesh, side }) => {
        mesh.rotation.z -= (go + side * turn * TRACK) / WHEEL
      })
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
  const REST = 3000
  const EASE = 0.35
  const moving = () => !still.matches && seen && !held && assembly.done()
  // só na primeira vez que o robô aparece; sem animação, já vem montado
  if (still.matches) assembly.finish()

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
    if (still.matches) assembly.finish()
    else if (seen && before) assembly.advance((now - before) / 1000)
    before = now
    const goal = moving() ? 1 : 0
    const change = seconds / EASE
    speed += Math.min(change, Math.max(-change, goal - speed))
    advance(seconds * speed)
    placeCamera()
    renderer.render(scene, camera)
    const building = seen && !assembly.done()
    if (visible && (goal || speed || building)) request()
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

  // da altura da arena até quase por cima dela
  const LOWEST = 0.12
  const HIGHEST = 1.35

  function turnView(yaw, pitch) {
    view.yaw += yaw
    view.pitch = Math.min(HIGHEST, Math.max(LOWEST, view.pitch + pitch))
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
  // no celular, o dedo na vertical move a câmera enquanto ela tem para onde ir;
  // no limite, o gesto seguinte rola a página, para ninguém ficar preso aqui
  let finger = null
  stage.addEventListener(
    'touchstart',
    ({ touches }) => {
      finger = touches.length === 1 ? { y: touches[0].clientY } : null
    },
    { passive: true }
  )
  stage.addEventListener(
    'touchmove',
    (event) => {
      if (!finger || event.touches.length > 1) return
      const down = event.touches[0].clientY - finger.y
      // decide no primeiro movimento: depois o navegador já escolheu
      finger.camera ??= !(
        (down > 0 && view.pitch >= HIGHEST) ||
        (down < 0 && view.pitch <= LOWEST)
      )
      if (finger.camera && event.cancelable) event.preventDefault()
    },
    { passive: false }
  )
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
    // e, solta no ar durante a montagem, a peça não pode parecer furada
    part.material.side = THREE.DoubleSide
  })
  // girando para a esquerda, a roda do lado +Z (direita) anda mais
  const wheels = [
    { mesh: robot.getObjectByName('rodaD'), side: 1 },
    { mesh: robot.getObjectByName('rodaE'), side: -1 }
  ]
  return { robot, wheels }
}

/* ---------- montagem ---------- */

const BUILD = 2 // segundos até a última peça encaixar
const FLIGHT = 0.5 // tempo de voo de cada peça

// Cada vértice do modelo traz o número da sua peça, na ordem de montagem: corpo
// de baixo para cima, cabos, adesivo e rodas. A placa de vídeo desloca as peças,
// então o modelo continua com poucas chamadas de desenho.
function prepareAssembly(THREE, robot) {
  const clock = { value: 0 }
  const meshes = []
  robot.updateMatrixWorld(true)
  robot.traverse((part) => part.isMesh && meshes.push(part))

  // caixa de cada peça, para ela crescer a partir do próprio centro
  const boxes = []
  const point = new THREE.Vector3()
  meshes.forEach(({ geometry, matrixWorld }) => {
    const { position, _piece: piece } = geometry.attributes
    for (let i = 0; i < position.count; i += 1) {
      point.fromBufferAttribute(position, i).applyMatrix4(matrixWorld)
      const box = (boxes[piece.getX(i)] ??= new THREE.Box3())
      box.expandByPoint(point)
    }
  })
  const centers = boxes.map((box) => box.getCenter(new THREE.Vector3()))
  const inWheel = new Set()
  meshes
    .filter(({ parent, name }) => /^roda/.test(name || parent.name))
    .forEach(({ geometry }) =>
      geometry.attributes._piece.array.forEach((n) => inWheel.add(n))
    )

  // de onde a peça vem: do alto e de fora; as rodas, pelos lados
  const paths = centers.map(({ x, z }, number) => {
    if (inWheel.has(number)) return new THREE.Vector3(0, 0, Math.sign(z) * 12)
    const far = Math.hypot(x, z) || 1
    return new THREE.Vector3((x / far) * 6, 11, (z / far) * 6)
  })
  const last = centers.length - 1

  meshes.forEach((mesh) => {
    // o modelo é guardado em escala reduzida: leva as medidas para ela
    const { elements } = mesh.matrixWorld
    const scale = elements[0]
    const origin = new THREE.Vector3(elements[12], elements[13], elements[14])
    const uniforms = {
      clock,
      centers: {
        value: centers.map((c) => c.clone().sub(origin).divideScalar(scale))
      },
      paths: { value: paths.map((p) => p.clone().divideScalar(scale)) }
    }
    const move = (material) => {
      material.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, uniforms)
        shader.vertexShader = shader.vertexShader
          .replace(
            '#include <common>',
            `#include <common>
            attribute float _piece;
            uniform float clock;
            uniform vec3 centers[${centers.length}];
            uniform vec3 paths[${centers.length}];`
          )
          .replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
            if (clock < ${BUILD.toFixed(1)}) {
              int number = int(_piece + 0.5);
              float start = _piece * ${((BUILD - FLIGHT) / last).toFixed(6)};
              float way = clamp((clock - start) / ${FLIGHT.toFixed(2)}, 0.0, 1.0);
              float left = pow(1.0 - way, 3.0);
              float size = smoothstep(0.0, 0.35, way);
              transformed = centers[number]
                + (transformed - centers[number]) * size
                + paths[number] * left;
            }`
          )
      }
      return material
    }
    mesh.material = move(mesh.material.clone())
    mesh.customDepthMaterial = move(new THREE.MeshDepthMaterial())
    // durante o voo a peça sai da caixa que o three.js usa para descartar
    mesh.frustumCulled = false
  })

  return {
    advance(seconds) {
      // num aparelho lento a montagem não salta de uma vez
      clock.value = Math.min(BUILD, clock.value + Math.min(seconds, 0.1))
    },
    finish() {
      clock.value = BUILD
    },
    done: () => clock.value >= BUILD
  }
}
