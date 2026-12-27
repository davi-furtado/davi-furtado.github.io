// Modelo 3D do robô da MOTORHEAD, montado com peças da biblioteca LDraw nas
// posições medidas nas fotos (assets/robo.glb).
// Unidade: 1 = um furo de peça LEGO Technic (8 mm). +X é a frente do robô.

const box = document.querySelector('.robot-stage')
const stage = box?.querySelector('.stage')
const canvas = stage?.querySelector('canvas')

// meia abertura da lente, medida de vinco a vinco da folha
const LENS = (13 * Math.PI) / 180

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
  // dois desenhos no mesmo quadro: o chão e, por cima, o robô
  renderer.autoClear = false

  const scene = new THREE.Scene()
  const sky = new THREE.HemisphereLight('#ffffff', '#7f869c', 1.35)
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
  // o robô, a luz e a sombra são desenhados à parte, com uma câmera só deles
  const solid = new THREE.Scene()
  // o robô e a luz dele, que vão juntos para o meio do quadro
  const actors = new THREE.Group()
  actors.add(sun, sun.target)
  solid.add(sky, actors)
  const SUN = new THREE.Vector3(-20, 42, 22)

  const floor = buildFloor(THREE)
  scene.add(floor.grid)
  solid.add(floor.shade)
  const { robot, wheels } = await loadRobot(THREE, search)
  const assembly = prepareAssembly(THREE, robot)
  actors.add(robot)

  // as rampas têm tamanhos diferentes: o meio do corpo não é o eixo das rodas
  const body = new THREE.Box3().setFromObject(robot)
  const middle = -(body.min.x + body.max.x) / 2
  const half = body.getSize(new THREE.Vector3()).multiplyScalar(0.5)
  // do meio do corpo até a ponta mais longe
  const GIRTH = Math.hypot(half.x, half.z)

  /* ---------- câmera ---------- */

  const camera = new THREE.PerspectiveCamera(26, 1, 1, 700)
  // de frente para a folha, com altura regulável: só o robô gira para os lados
  const HOME = 0.52
  const view = { pitch: HOME }
  // onde o meio do corpo pode andar: todo o chão que aparece na tela, menos o
  // tamanho do robô. `a` e `b` são as metades da largura e do fundo, `z`, o meio
  // do fundo, `slope`, quanto o chão visível se estreita para a frente, e `skew`,
  // quanto ele corre para o lado com a folha inclinada
  const area = { a: 10, b: 9, z: 0, slope: 0, skew: 0 }
  // distância de descanso da câmera e onde fica a dobra do fundo
  let rest = 90
  let back = 30

  // a folha é dobrada na diagonal: o vinco desce `drop` pixels até a direita
  // (negativo, sobe). `focal` são os pixels da lente, `tilt`, o ângulo do vinco,
  // e `aside`, quanto a câmera vai para o lado mais baixo
  const paper = { width: 1, height: 1, drop: 0, tilt: 0, focal: 1, aside: 0 }
  const slider = document.getElementById('foldTilt')
  // quanto do chão aparece à frente do centro, para cada unidade de distância
  const ahead = (pitch) =>
    Math.cos(pitch) - Math.sin(pitch) / Math.tan(pitch + LENS)

  // escolhe a distância e a área do robô para o tamanho do quadro
  function frameFloor(width, height) {
    // no zero, a folha fica reta e é vista de frente
    const amount = slider.value / 45
    const drop = amount * Math.min(110, Math.max(44, width * 0.075))
    const tilt = Math.atan(drop / width)
    const span = (height - Math.abs(drop)) * Math.cos(tilt)
    const focal = span / 2 / Math.tan(LENS)
    const across = width / 2 / focal
    // numa tela estreita, a câmera vai menos para o lado
    const aside = 0.4 * Math.tanh(amount * 0.87) * Math.min(1, across / 0.4)
    Object.assign(paper, { width, height, drop, tilt, focal, aside })
    slider.setAttribute(
      'aria-valuetext',
      `${Math.round((tilt * 180) / Math.PI)}°`
    )
    camera.aspect = width / height
    camera.fov = (Math.atan(height / 2 / focal) * 360) / Math.PI
    camera.updateProjectionMatrix()
    const along = Math.cos(HOME)
    rest = Math.max(
      (GIRTH + 17) / ahead(HOME),
      (GIRTH + 12) / across + 10 * along
    )
    // no ângulo inicial, a parede ocupa o quarto de cima do quadro
    const down = HOME - Math.atan(0.5 * Math.tan(LENS))
    back = rest * (Math.sin(HOME) / Math.tan(down) - along)
    const edge = rest * ahead(HOME)
    const far = back - GIRTH - 1
    const near = edge - GIRTH - 1
    area.b = (far + near) / 2
    area.z = (near - far) / 2
    area.slope = along * across
    area.a = rest * across - area.slope * area.z - GIRTH - 1
    area.skew = (aside * rest * along) / (rest - edge * along)
  }

  function placeCamera() {
    const { pitch } = view
    // vista mais de cima, a câmera se afasta para a frente do chão caber
    const front = area.z + area.b + GIRTH + 1
    const distance = Math.max(rest, front / ahead(pitch))
    const along = distance * Math.cos(pitch)
    const aside = distance * paper.aside
    camera.position.set(aside, distance * Math.sin(pitch), along)
    camera.lookAt(aside, 0, 0)
    camera.rotateZ(paper.tilt)

    // o chão é a folha desenrolada: no vinco da frente, um pixel dele é um
    // pixel da página em qualquer altura da câmera
    const edge = distance * ahead(pitch)
    const depth = distance - edge * Math.cos(pitch)
    // a lente desliza de volta, sem girar: o vinco da frente fica no lugar, e
    // só o que está atrás dele corre para o lado
    const { elements } = camera.projectionMatrix
    const slide = aside / depth
    elements[8] = -slide * Math.cos(paper.tilt) * elements[0]
    elements[9] = slide * Math.sin(paper.tilt) * elements[5]
    actors.position.x = aside * (1 - distance / depth)

    // muito de cima, o vinco do fundo para no alto do quadro
    const reach = Math.sin(pitch) - Math.tan(LENS) * Math.cos(pitch)
    const end =
      reach > 0 ? Math.min(back, (Math.tan(LENS) * distance) / reach) : back
    const rise =
      (paper.focal * end * Math.sin(pitch)) / (distance + end * Math.cos(pitch))
    floor.fit({ ...paper, edge, unit: depth / paper.focal, back: end, rise })
    camera.updateMatrixWorld()
    placeLens()
  }

  // A câmera do chão desenha a folha de lado e com muita abertura, o que
  // entortaria o robô. A dele fica no mesmo lugar, mas aponta para ele: a imagem
  // sai sem distorção e é só levada para o ponto certo do quadro.
  const lens = new THREE.PerspectiveCamera(26, 1, 1, 700)
  const HEIGHT = 5
  function placeLens() {
    const { x, z } = spot()
    const center = new THREE.Vector3(x + actors.position.x, HEIGHT, z)
    const away = center.distanceTo(camera.position)
    const depth = camera.position.clone().sub(center)
    const ahead = depth.dot(camera.getWorldDirection(new THREE.Vector3()))
    lens.position.copy(camera.position)
    lens.lookAt(center)
    lens.rotateZ(paper.tilt)
    lens.fov = camera.fov
    lens.aspect = camera.aspect
    // do mesmo tamanho que teria no quadro do chão
    lens.zoom = away / Math.abs(ahead)
    lens.updateProjectionMatrix()
    lens.updateMatrixWorld()
    const goal = center.clone().project(camera)
    lens.projectionMatrix.elements[8] = -goal.x
    lens.projectionMatrix.elements[9] = -goal.y

    // o rumo do robô na tela é o mesmo que ele teria no chão: assim ele não
    // parece andar de lado
    const at = (view, dx, dz) => {
      const point = new THREE.Vector3(center.x + dx, 0, z + dz).project(view)
      return [point.x * camera.aspect, point.y]
    }
    const slope = (view, dx, dz) => {
      const [a, b] = [at(view, -dx, -dz), at(view, dx, dz)]
      return [b[0] - a[0], b[1] - a[1]]
    }
    const [u, v] = slope(
      camera,
      Math.cos(pose.angle) / 10,
      -Math.sin(pose.angle) / 10
    )
    const [ax, ay] = slope(lens, 0.1, 0)
    const [bx, by] = slope(lens, 0, 0.1)
    const size = ax * by - ay * bx
    const angle = Math.atan2(
      -(ax * v - ay * u) / size,
      (u * by - v * bx) / size
    )
    robot.rotation.y = angle
    // gira em torno do meio do corpo, que é o ponto acertado acima
    robot.position.x = x + middle * Math.cos(angle)
    robot.position.z = z - middle * Math.sin(angle)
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
  // 0 no centro da área, 1 no limite dela, que tem os cantos arredondados
  const level = ({ x, z }) => {
    const deep = z - area.z
    const wide = Math.max(1, area.a - area.slope * deep)
    return (((x - area.skew * z) / wide) ** 4 + (deep / area.b) ** 4) ** 0.25
  }
  // quanto falta girar para apontar para um lugar, pelo lado mais curto
  const aim = ({ x, z }) => {
    const here = spot()
    const turn = Math.atan2(here.z - z, x - here.x) - pose.angle
    return Math.atan2(Math.sin(turn), Math.cos(turn))
  }

  // quanto dá para andar em linha reta, para a frente (1) ou de ré (-1)
  function room(way) {
    const { x, z } = spot()
    const step = 0.5
    let free = 0
    for (let far = step; far < 2 * (area.a + area.b); far += step) {
      const to = {
        x: x + way * far * Math.cos(pose.angle),
        z: z - way * far * Math.sin(pose.angle)
      }
      if (level(to) <= 1) free = far
    }
    return free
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
      const turn = aim({ x: area.skew * area.z, z: area.z })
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
    const RING = 0.92
    const { a, b, skew } = area
    const { x, z } = spot()
    const deep = z - area.z
    const wide = x - skew * z
    const angle = Math.atan2(-deep / b, wide / a)
    const far = Math.hypot(wide / a, deep / b)
    const passed = angle - (act.angle ?? angle)
    act.angle = angle
    if (far > RING / 2)
      act.left -= act.side * Math.atan2(Math.sin(passed), Math.cos(passed))
    if (act.left <= 0) return null
    const lean = Math.min(1.7, Math.max(-0.5, 1 - (RING - far) / (RING * 0.6)))
    // rumo no círculo de raio 1, esticado para o oval
    const course = (at) => {
      const to = at + (act.side * lean * Math.PI) / 2
      return Math.atan2(
        b * Math.sin(to),
        a * Math.cos(to) - skew * b * Math.sin(to)
      )
    }
    const near = (turn) => Math.atan2(Math.sin(turn), Math.cos(turn))
    const miss = near(course(angle) - pose.angle)
    // nas pontas do oval a curva é fechada: diminui a velocidade
    const bend =
      near(course(angle + 0.02) - course(angle - 0.02)) /
      (0.04 *
        RING *
        Math.hypot(
          a * Math.sin(angle) + skew * b * Math.cos(angle),
          b * Math.cos(angle)
        ))
    const cruise = Math.min(act.cruise, 1.8 / Math.abs(bend))
    const go = Math.max(0, Math.cos(miss)) ** 2 * cruise
    return { go, spin: act.side * go * bend + clamp(miss * 3, 2.2) }
  }

  // cada roda gira conforme o caminho que percorre no chão
  function rollWheels(go, turn) {
    wheels.forEach(({ mesh, side }) => {
      mesh.rotation.z -= (go + side * turn * TRACK) / WHEEL
    })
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
      rollWheels(go, turn)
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
    placeCamera()
    renderer.clear()
    renderer.render(scene, camera)
    renderer.render(solid, lens)
    const building = seen && !assembly.done()
    if (visible && (goal || speed || building)) request()
    else before = 0
  }

  function request() {
    if (!frame) frame = requestAnimationFrame(draw)
  }

  function layout() {
    frameFloor(stage.clientWidth, stage.clientHeight)
    // se a área encolheu, o robô não pode ficar fora dela
    const { x, z } = spot()
    const out = Math.max(1, level({ x, z }))
    const to = (z - area.z) / out + area.z
    pose.x += (x - area.skew * z) / out + area.skew * to - x
    pose.z += to - z
  }

  new ResizeObserver(() => {
    const { clientWidth: width, clientHeight: height } = stage
    if (!width || !height) return
    // aqui, e não só no começo: o zoom e a troca de monitor mudam a densidade
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(width, height, false)
    layout()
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

  // para os lados gira o robô, no lugar; para cima e para baixo, a câmera
  function turnView(turn, pitch) {
    const { x, z } = spot()
    pose.angle += turn
    pose.x = x + middle * Math.cos(pose.angle)
    pose.z = z - middle * Math.sin(pose.angle)
    rollWheels(0, turn)
    view.pitch = Math.min(HIGHEST, Math.max(LOWEST, view.pitch + pitch))
    request()
  }

  slider.addEventListener('input', () => {
    layout()
    request()
  })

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

// O chão é a folha quadriculada da página, dobrada: um vinco no fundo, onde ela
// deita, e outro na frente, onde encosta na seção seguinte. Aqui saem só as
// linhas e a sombra; o papel é o fundo de .stage no CSS, para a tinta da página
// ficar entre um e outro.
function buildFloor(THREE) {
  const SIZE = 900
  const size = new THREE.PlaneGeometry(SIZE, SIZE)
  const uniforms = {
    rule: { value: new THREE.Vector3() },
    major: { value: new THREE.Vector3() },
    square: { value: 28 },
    // leva um ponto do chão para o pixel da página: x, y e unidades por pixel
    sheet: { value: new THREE.Vector3(0, 0, 1) },
    // direção do vinco na página
    crease: { value: new THREE.Vector2(1, 0) },
    // onde o chão acaba, no vinco da frente
    front: { value: 0 }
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
        uniform vec3 rule, major, sheet;
        uniform vec2 crease;
        uniform float square, front;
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
          vec2 at = sheet.xy + (crease * ground.x
            + vec2(-crease.y, crease.x) * ground.y) / sheet.z;
          vec2 wide = max(fwidth(at), 1e-3);
          float thin = lines(at, wide, square);
          float bold = lines(at, wide, square * 5.0);
          float ink = 1.0 - (1.0 - thin) * (1.0 - bold);
          ink *= clamp((front - ground.y) / fwidth(ground.y) + 0.5, 0.0, 1.0);
          gl_FragColor = vec4(mix(rule, major, bold / max(ink, 1e-4)), ink);
        }`
    })
  )
  const shade = new THREE.Mesh(size, new THREE.ShadowMaterial())
  shade.material.depthWrite = false
  shade.receiveShadow = true
  shade.position.y = 0.02
  grid.renderOrder = -2
  shade.renderOrder = -1
  grid.rotation.x = -Math.PI / 2
  shade.rotation.x = -Math.PI / 2

  // a linha de tinta da página, repetida sobre o chão na cor que se lê nele
  const ink = stage.querySelector('.floor-ink g')
  const wall = stage.querySelector('.fold-wall')
  const next = stage.querySelector('.fold-next')
  const root = document.documentElement
  const floor = {
    grid,
    shade,
    // as cores vêm do CSS, para seguir o tema
    paint() {
      const style = getComputedStyle(root)
      const read = (name) => {
        const hex = style.getPropertyValue(name).trim().slice(1)
        return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      }
      uniforms.rule.value.set(...read('--floor-rule'))
      uniforms.major.value.set(...read('--floor-major'))
      uniforms.square.value = parseFloat(style.getPropertyValue('--square'))
      shade.material.opacity = root.dataset.theme === 'light' ? 0.3 : 0.4
    },
    // a página pode crescer acima do palco: as linhas são acertadas sempre
    fit({ width, height, drop, tilt, focal, edge, unit, back, rise }) {
      const box = stage.getBoundingClientRect()
      const x = Math.cos(tilt)
      const y = Math.sin(tilt)
      // do meio do quadro até a origem do chão, na perpendicular ao vinco
      const down = focal * Math.tan(LENS) - edge / unit
      uniforms.crease.value.set(x, y)
      uniforms.sheet.value.set(
        box.left + width / 2 - y * down,
        box.top + window.scrollY + height / 2 + x * down,
        unit
      )
      uniforms.front.value = edge
      grid.position.z = SIZE / 2 - back
      shade.position.z = grid.position.z
      // recorte do papel, de vinco a vinco
      const fall = Math.abs(drop) / 2
      const top = Math.max(fall, height / 2 - rise / x) - drop / 2
      const low = height - fall - drop / 2
      const corners = [
        [0, top],
        [width, top + drop],
        [width, low + drop],
        [0, low]
      ]
      stage.style.setProperty(
        '--floor-shape',
        `polygon(${corners.map(([a, b]) => `${a}px ${b}px`).join()})`
      )
      // as paredes vão dos vincos até onde a figura começa e acaba; o degradê,
      // no CSS, as funde com o resto da página
      const [backLeft, backRight, frontRight, frontLeft] = corners
      const above = -stage.offsetTop - 48
      const below = stage.parentElement.offsetHeight - stage.offsetTop
      wall.setAttribute(
        'points',
        [[0, above], [width, above], backRight, backLeft].join(' ')
      )
      next.setAttribute(
        'points',
        [frontLeft, frontRight, [width, below], [0, below]].join(' ')
      )
      const sheet = document.getElementById('sheet').getBoundingClientRect()
      ink.setAttribute(
        'transform',
        `translate(${sheet.left - box.left} ${sheet.top - box.top})`
      )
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
