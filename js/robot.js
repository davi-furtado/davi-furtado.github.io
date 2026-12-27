// Modelo 3D do robô da MOTORHEAD, montado com peças da biblioteca LDraw nas
// posições medidas nas fotos (assets/robo.glb).
// Unidade: 1 = um furo de peça LEGO Technic (8 mm). +X é a frente do robô.

const box = document.querySelector('.robot-stage')
const stage = box?.querySelector('.stage')
const canvas = stage?.querySelector('canvas')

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
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.radius = 5
  sun.shadow.bias = -0.0006
  sun.shadow.normalBias = 0.06
  Object.assign(sun.shadow.camera, {
    left: -26,
    right: 26,
    top: 26,
    bottom: -26,
    far: 110
  })
  scene.add(sun, sun.target)
  const SUN = new THREE.Vector3(-20, 42, 22)

  const floor = buildFloor(THREE)
  scene.add(floor.group)
  const { robot, wheels } = await loadRobot(THREE, search)
  const assembly = prepareAssembly(THREE, robot)
  scene.add(robot)

  // as rampas têm tamanhos diferentes: o meio do corpo não é o eixo das rodas
  const body = new THREE.Box3().setFromObject(robot)
  const middle = -(body.min.x + body.max.x) / 2
  const half = body.getSize(new THREE.Vector3()).multiplyScalar(0.5)
  // do meio do corpo até a ponta mais longe
  const GIRTH = Math.hypot(half.x, half.z)

  /* ---------- câmera ---------- */

  const camera = new THREE.PerspectiveCamera(26, 1, 1, 600)
  // de frente para a folha: só neste ângulo o chão emenda na próxima seção
  const HOME = { yaw: Math.PI / 2, pitch: 0.52 }
  const view = { ...HOME }
  let distance = 90
  // oval em que o meio do corpo anda, do tamanho do que aparece na tela
  const area = { a: 10, b: 9 }

  // escolhe a distância e a área do robô para o tamanho do quadro
  function frameFloor(width, height) {
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    const lens = (camera.fov * Math.PI) / 360
    const { pitch } = HOME
    // quanto do chão aparece à frente do centro, para cada unidade de distância
    const ahead = Math.cos(pitch) - Math.sin(pitch) / Math.tan(pitch + lens)
    const across = Math.tan(lens) * camera.aspect
    distance = Math.max(
      (GIRTH + 11) / ahead,
      (GIRTH + 8) / across + 10 * Math.cos(pitch)
    )
    area.b = Math.min(15, distance * ahead - GIRTH - 2)
    area.a = (distance - area.b * Math.cos(pitch)) * across - GIRTH - 1

    // o chão é a folha desenrolada: na beira da frente, um pixel dele é um
    // pixel da página
    const edge = distance * ahead
    const depth = distance - edge * Math.cos(pitch)
    floor.fit({ width, edge, unit: (2 * depth * across) / width })
  }

  function placeCamera() {
    const along = Math.cos(view.pitch)
    camera.position.set(
      distance * along * Math.cos(view.yaw),
      distance * Math.sin(view.pitch),
      distance * along * Math.sin(view.yaw)
    )
    camera.lookAt(0, 0, 0)
    // fora do ângulo da emenda, a beira do chão se desfaz na página
    const away = Math.hypot(view.yaw - HOME.yaw, view.pitch - HOME.pitch)
    floor.blur(Math.min(1, away * 6))
  }

  /* ---------- percurso ---------- */

  // Manobras prontas, sorteadas como cartas de um baralho: todas saem uma vez,
  // em ordem aleatória, antes de embaralhar de novo. O robô acelera e freia aos
  // poucos, então uma manobra emenda na outra.
  const TRACK = 8.9
  const WHEEL = 3.5
  // começa no centro, meio de lado para quem olha
  const FACING = 0.72 - Math.PI / 2
  const pose = {
    x: middle * Math.cos(FACING),
    z: -middle * Math.sin(FACING),
    angle: FACING
  }
  const pace = { go: 0, spin: 0 }
  const between = (low, high) => low + Math.random() * (high - low)
  const clamp = (value, top) => Math.min(top, Math.max(-top, value))
  // o ponto do chão que está `ahead` à frente do meio do corpo
  const spot = (ahead = 0) => ({
    x: pose.x + (ahead - middle) * Math.cos(pose.angle),
    z: pose.z - (ahead - middle) * Math.sin(pose.angle)
  })
  // 0 no centro da área, 1 no limite dela
  const level = ({ x, z }) => Math.hypot(x / area.a, z / area.b)
  // quanto falta girar para apontar para um lugar, pelo lado mais curto
  const aim = ({ x, z }) => {
    const here = spot()
    const turn = Math.atan2(here.z - z, x - here.x) - pose.angle
    return Math.atan2(Math.sin(turn), Math.cos(turn))
  }

  // quanto dá para andar em linha reta, para a frente (1) ou de ré (-1)
  function room(way) {
    const { x, z } = spot()
    const from = [x / area.a, z / area.b]
    const step = [
      (way * Math.cos(pose.angle)) / area.a,
      (-way * Math.sin(pose.angle)) / area.b
    ]
    // onde a reta corta o limite da área
    const size = step[0] ** 2 + step[1] ** 2
    const along = from[0] * step[0] + from[1] * step[1]
    const inside = 1 - from[0] ** 2 - from[1] ** 2
    return (Math.sqrt(Math.max(0, along ** 2 + size * inside)) - along) / size
  }

  // giro para a esquerda é positivo
  const spin = (left) => ({ kind: 'spin', left, time: 6 })
  const lap = (side) => ({
    kind: 'lap',
    side,
    left: 2 * Math.PI,
    cruise: between(9, 13),
    time: 25
  })
  const straight = (way) => {
    const free = room(way)
    // sem espaço, antes se vira para o centro
    if (free < Math.min(area.a, area.b) * 0.8) {
      const turn = aim({ x: 0, z: 0 })
      deck.push(way > 0 ? 'front' : 'back')
      return spin(way > 0 ? turn : turn - Math.sign(turn || 1) * Math.PI)
    }
    const left = free * between(0.75, 1)
    return { kind: 'straight', way, left, cruise: between(8, 13), time: 9 }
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
    // volta completa: sai em direção ao oval e o segue até completar 360°
    const RING = 0.85
    const { a, b } = area
    const { x, z } = spot()
    const angle = Math.atan2(-z / b, x / a)
    const far = level({ x, z })
    const passed = angle - (act.angle ?? angle)
    act.angle = angle
    if (far > RING / 2)
      act.left -= act.side * Math.atan2(Math.sin(passed), Math.cos(passed))
    if (act.left <= 0) return null
    const lean = Math.min(1, Math.max(-0.5, 1 - (RING - far) / (RING * 0.6)))
    // rumo no círculo de raio 1, esticado para o oval
    const course = (at) => {
      const to = at + (act.side * lean * Math.PI) / 2
      return Math.atan2(b * Math.sin(to), a * Math.cos(to))
    }
    const near = (turn) => Math.atan2(Math.sin(turn), Math.cos(turn))
    const miss = near(course(angle) - pose.angle)
    // nas pontas do oval a curva é fechada: diminui a velocidade
    const bend =
      near(course(angle + 0.02) - course(angle - 0.02)) /
      (0.04 * RING * Math.hypot(a * Math.sin(angle), b * Math.cos(angle)))
    const cruise = Math.min(act.cruise, 1.8 / Math.abs(bend))
    const go = Math.max(0, Math.cos(miss)) ** 2 * cruise
    return { go, spin: act.side * go * bend + clamp(miss * 3, 2.2) }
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
      // perto do limite, freia antes de chegar nele
      const reach = level(spot(want.go * 0.35))
      if (reach > level(spot())) {
        const spare = (1 - reach) * Math.min(area.a, area.b)
        want.go *= Math.min(1, Math.max(0, spare + 0.5))
        if (act.kind === 'straight' && spare < 0) act.time = 0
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
    // a luz acompanha o robô: a sombra fica nítida em qualquer ponto do chão
    sun.target.position.copy(robot.position)
    sun.position.copy(robot.position).add(SUN)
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
    // quando o robô volta a andar, a vista volta devagar para a emenda
    if (goal) {
      const back = 1 - Math.exp(-2.5 * seconds)
      view.yaw += (HOME.yaw - view.yaw) * back
      view.pitch += (HOME.pitch - view.pitch) * back
    }
    floor.align(stage)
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
    frameFloor(width, height)
    // se a área encolheu, o robô não pode ficar fora dela
    const { x, z } = spot()
    const out = Math.max(1, level({ x, z }))
    pose.x += x / out - x
    pose.z += z / out - z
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

  // da altura do chão até quase por cima dele
  const LOWEST = 0.12
  const HIGHEST = 1.35

  function turnView(yaw, pitch) {
    // sem acumular voltas: a vista retorna pelo caminho mais curto
    const turn = view.yaw + yaw - HOME.yaw
    view.yaw = HOME.yaw + Math.atan2(Math.sin(turn), Math.cos(turn))
    view.pitch = Math.min(HIGHEST, Math.max(LOWEST, view.pitch + pitch))
    request()
  }

  // o tema troca as cores da folha
  new MutationObserver(() => {
    floor.paint()
    request()
  }).observe(document.documentElement, { attributeFilter: ['data-theme'] })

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

// O chão é a folha quadriculada da página, deitada: as mesmas cores e linhas,
// com a sombra do robô por cima. Embaixo, encosta na seção seguinte. Aqui saem
// só as linhas; o papel é o fundo de .stage no CSS, para a tinta da página ficar
// entre um e outro.
function buildFloor(THREE) {
  const size = new THREE.PlaneGeometry(900, 900)
  const uniforms = {
    rule: { value: new THREE.Vector3() },
    major: { value: new THREE.Vector3() },
    // as mesmas linhas onde o papel muda de tom, sob o robô
    litRule: { value: new THREE.Vector3() },
    litMajor: { value: new THREE.Vector3() },
    square: { value: 28 },
    // leva um ponto do chão para o pixel da página: x, y e unidades por pixel
    sheet: { value: new THREE.Vector3(0, 0, 1) },
    screen: { value: new THREE.Vector2(1, 1) },
    loose: { value: 0 }
  }
  const grid = new THREE.Mesh(
    size,
    new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `
        varying vec2 ground;
        void main() {
          vec4 world = modelMatrix * vec4(position, 1.0);
          ground = world.xz;
          gl_Position = projectionMatrix * viewMatrix * world;
        }`,
      fragmentShader: `
        uniform vec3 rule, major, litRule, litMajor, sheet;
        uniform vec2 screen;
        uniform float square, loose;
        varying vec2 ground;
        // quanto de uma linha de 1 px, repetida a cada 'every', cobre o pixel
        float lines(vec2 at, vec2 wide, float every) {
          vec2 low = (at - wide * 0.5 + 1.0) / every;
          vec2 high = (at + wide * 0.5 + 1.0) / every;
          vec2 thin = vec2(1.0 / every);
          vec2 cover = (floor(high) + min(fract(high), thin)
            - floor(low) - min(fract(low), thin)) * every / wide;
          return 1.0 - (1.0 - clamp(cover.x, 0.0, 1.0))
            * (1.0 - clamp(cover.y, 0.0, 1.0));
        }
        void main() {
          vec2 at = ground / sheet.z + sheet.xy;
          vec2 wide = max(fwidth(at), 1e-3);
          float thin = lines(at, wide, square);
          float bold = lines(at, wide, square * 5.0);
          float ink = 1.0 - (1.0 - thin) * (1.0 - bold);
          float up = gl_FragCoord.y / screen.y;
          // acompanha o degradê de .stage::before
          float lit = clamp(min(up / 0.24, (1.0 - up) / 0.28), 0.0, 1.0);
          vec3 color = mix(mix(rule, litRule, lit), mix(major, litMajor, lit),
            bold / max(ink, 1e-4));
          // no alto, o chão se levanta e volta a ser a página
          float solid = 1.0 - smoothstep(0.62, 0.95, up);
          solid *= mix(1.0, smoothstep(0.0, 0.2, up), loose);
          solid *= 1.0 - smoothstep(120.0, 320.0, length(ground));
          gl_FragColor = vec4(color, ink * solid);
        }`
    })
  )
  const shade = new THREE.Mesh(size, new THREE.ShadowMaterial())
  shade.receiveShadow = true
  shade.position.y = 0.02
  grid.renderOrder = -2
  shade.renderOrder = -1
  shade.material.depthWrite = false
  const group = new THREE.Group()
  group.add(grid, shade)
  grid.rotation.x = -Math.PI / 2
  shade.rotation.x = -Math.PI / 2

  let edge = 0
  const root = document.documentElement
  const floor = {
    group,
    // as cores vêm do CSS, para seguir o tema
    paint() {
      const style = getComputedStyle(root)
      const read = (name) => {
        const hex = style.getPropertyValue(name).trim().slice(1)
        const full = hex.length === 3 ? hex.replace(/./g, '$&$&') : hex
        return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255)
      }
      uniforms.rule.value.set(...read('--rule'))
      uniforms.major.value.set(...read('--rule-major'))
      uniforms.litRule.value.set(...read('--floor-rule'))
      uniforms.litMajor.value.set(...read('--floor-major'))
      uniforms.square.value = parseFloat(style.getPropertyValue('--square'))
      shade.material.opacity = root.dataset.theme === 'light' ? 0.3 : 0.4
    },
    fit({ width, edge: front, unit }) {
      edge = front
      uniforms.sheet.value.z = unit
      uniforms.sheet.value.x = width / 2
    },
    // a página pode crescer acima do palco: as linhas são acertadas sempre
    align(stage) {
      const { bottom } = stage.getBoundingClientRect()
      const { sheet, screen } = uniforms
      sheet.value.y = bottom + window.scrollY - edge / sheet.value.z
      const canvas = stage.querySelector('canvas')
      screen.value.set(canvas.width, canvas.height)
    },
    blur(amount) {
      uniforms.loose.value = amount
    }
  }
  floor.paint()
  return floor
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
