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
  // altura do meio do robô
  const HEIGHT = 5
  const view = { pitch: HOME }
  // onde o meio do corpo pode andar: todo o chão que aparece na tela, menos o
  // tamanho do robô. `a` e `b` são as metades da largura e do fundo, `z`, o meio
  // do fundo, `slope`, quanto o chão visível se estreita para a frente, e `skew`,
  // quanto ele corre para o lado com a folha vista de lado
  const area = { a: 10, b: 9, z: 0, slope: 0, skew: 0, x: 0 }
  // o meio dessa área, a cada distância do fundo
  const midway = (z) => area.x + area.skew * z
  // distância de descanso da câmera e onde ficam os vincos do fundo e da frente:
  // o chão tem sempre o mesmo tamanho, de qualquer altura que se olhe
  let rest = 90
  let back = 30
  let edge = 40

  // `slope` é a queda do vinco na tela, em pixels por pixel: é o que se vê ao
  // olhar a folha de lado, com o canto mais perto embaixo. `focal` são os pixels
  // da lente e `across`, a meia largura do quadro em unidades de distância
  const paper = { width: 1, height: 1, focal: 1, across: 1, slope: 0 }
  const slider = document.getElementById('foldTilt')
  // quanto a câmera anda em volta da folha para o vinco ter essa queda; de cima,
  // o mesmo passo inclina mais
  const aside = (pitch) =>
    Math.atan(paper.slope / Math.sin(Math.max(pitch, HOME)))
  // até onde o chão aparece, para cada unidade de distância: no canto de baixo
  // que está mais perto (-1) ou no de cima que está mais longe (1)
  function reach(pitch, up) {
    const turn = aside(pitch)
    const u = -up * Math.sign(paper.slope) * paper.across
    const v = up * Math.tan(LENS)
    const fall = Math.sin(pitch) - v * Math.cos(pitch)
    if (fall <= 0) return Infinity
    const far =
      Math.cos(turn) * Math.cos(pitch) +
      u * Math.sin(turn) +
      v * Math.cos(turn) * Math.sin(pitch)
    const z = Math.cos(turn) * Math.cos(pitch) - (Math.sin(pitch) / fall) * far
    return -up * z
  }

  // vista mais de cima, a câmera se afasta para o chão caber inteiro
  const distanceAt = (pitch) =>
    Math.max(rest, edge / reach(pitch, -1), (back * 0.8) / reach(pitch, 1))

  // escolhe a distância e a área do robô para o tamanho do quadro
  function frameFloor(width, height) {
    // no zero, a folha é vista de frente
    const amount = slider.value / 45
    const drop = amount * Math.min(110, Math.max(44, width * 0.075))
    const focal = height / 2 / Math.tan(LENS)
    const across = width / 2 / focal
    Object.assign(paper, { width, height, focal, across, slope: drop / width })
    camera.aspect = width / height
    camera.fov = (LENS * 360) / Math.PI
    camera.updateProjectionMatrix()
    const along = Math.cos(HOME)
    rest = Math.max(
      (GIRTH + 10.5) / reach(HOME, -1),
      (GIRTH + 12) / across + 10 * along
    )
    // no ângulo inicial, a parede ocupa o quarto de cima do quadro
    const down = HOME - Math.atan(0.5 * Math.tan(LENS))
    back = rest * (Math.sin(HOME) / Math.tan(down) - along)
    back = Math.min(back, rest * reach(HOME, 1))
    const far = back - GIRTH - 1
    edge = rest * reach(HOME, -1)
    const near = edge - GIRTH - 1
    area.b = (far + near) / 2
    area.z = (near - far) / 2
    // para os lados, o robô vai até onde a vista de agora mostra. De cima, o
    // alto dele fica mais perto da câmera e parece mais aberto
    const { pitch } = view
    const turn = aside(pitch)
    const slant = Math.cos(pitch)
    const rise = Math.max(0, Math.sin(pitch) - Math.sin(HOME))
    const away = distanceAt(pitch) - 2 * HEIGHT * rise
    // os lados do quadro, riscados no chão: x = start + tilt * z
    const [left, right] = [-1, 1].map((side) => {
      const size = Math.cos(turn) + side * across * slant * Math.sin(turn)
      return {
        start: (side * (across * away - GIRTH - 1)) / size,
        tilt: (Math.sin(turn) - side * across * slant * Math.cos(turn)) / size
      }
    })
    area.x = (left.start + right.start) / 2
    area.skew = (left.tilt + right.tilt) / 2
    area.slope = (left.tilt - right.tilt) / 2
    area.a = (right.start - left.start) / 2 - area.slope * area.z
  }

  function placeCamera() {
    const { pitch } = view
    const distance = distanceAt(pitch)
    const turn = aside(pitch)
    const along = distance * Math.cos(pitch)
    camera.position.set(
      along * Math.sin(turn),
      distance * Math.sin(pitch),
      along * Math.cos(turn)
    )
    camera.lookAt(0, 0, 0)
    // muito de cima, o vinco do fundo para no alto do quadro
    floor.fit({
      ...paper,
      pitch,
      turn,
      distance,
      edge,
      back: Math.min(back, distance * reach(pitch, 1))
    })
    camera.updateMatrixWorld()
    placeLens()
  }

  // A câmera do chão tem muita abertura, o que entortaria o robô perto das
  // bordas. A dele fica no mesmo lugar, mas aponta para ele: a imagem
  // sai sem distorção e é só levada para o ponto certo do quadro.
  const lens = new THREE.PerspectiveCamera(26, 1, 1, 700)
  function placeLens() {
    const { x, z } = spot()
    const center = new THREE.Vector3(x, HEIGHT, z)
    const away = center.distanceTo(camera.position)
    const depth = camera.position.clone().sub(center)
    const ahead = depth.dot(camera.getWorldDirection(new THREE.Vector3()))
    lens.position.copy(camera.position)
    lens.lookAt(center)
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
  // a área conta com o robô em qualquer direção. Virado para um lado, ele ocupa
  // menos do que a ponta mais longe: é o que ainda sobra para chegar à borda
  const slack = (angle) => {
    const [along, across] = [Math.cos(angle), Math.sin(angle)].map(Math.abs)
    return {
      x: GIRTH - half.x * along - half.z * across,
      z: GIRTH - half.x * across - half.z * along
    }
  }
  // 0 no centro da área, 1 no limite dela, que tem os cantos arredondados
  const level = ({ x, z }, spare = slack(pose.angle)) => {
    const deep = z - area.z
    const wide = Math.max(1, area.a - area.slope * deep) + spare.x
    return (
      (((x - midway(z)) / wide) ** 6 + (deep / (area.b + spare.z)) ** 6) **
      (1 / 6)
    )
  }
  // puxa o robô de volta quando ele, ao girar, passaria da borda
  function stayInside() {
    const { x, z } = spot()
    const out = Math.max(1, level({ x, z }))
    const to = (z - area.z) / out + area.z
    pose.x += (x - midway(z)) / out + midway(to) - x
    pose.z += to - z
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
      const turn = aim({ x: midway(area.z), z: area.z })
      deck.push(way > 0 ? 'front' : 'back')
      return spin(way > 0 ? turn : turn - Math.sign(turn || 1) * Math.PI)
    }
    const left = free * between(0.85, 1)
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

  // de volta ao ponto de partida: vai até lá, de frente ou de ré, o que girar
  // menos, e no fim vira para quem olha
  const HOME_ACT = { kind: 'home', time: 15 }
  const HUB = {
    x: middle * Math.cos(FACING),
    z: -middle * Math.sin(FACING)
  }
  const IDLE = { kind: 'pause', time: Infinity }
  const wrap = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle))
  function headHome() {
    // conta pelo eixo das rodas, que não sai do lugar no giro final
    const x = HUB.x - pose.x
    const z = HUB.z - pose.z
    const far = Math.hypot(x, z)
    const turn = wrap(Math.atan2(-z, x) - pose.angle)
    act.way ??= Math.abs(turn) > Math.PI / 2 ? -1 : 1
    const miss = act.way > 0 ? turn : wrap(turn - Math.PI)
    // chegou, ou acabou de passar do ponto
    if (far < 0.15 || (far < 1 && Math.cos(miss) < 0)) act.there = true
    if (act.there) {
      const left = wrap(FACING - pose.angle)
      if (Math.abs(left) < 0.02) return null
      return { go: 0, spin: clamp(left * 4, 2.4) }
    }
    // freia a tempo de parar em cima dele
    const go =
      Math.max(0, Math.cos(miss)) ** 6 * Math.min(14, Math.sqrt(20 * far))
    return { go: act.way * go, spin: clamp(miss * 5, 2.6) }
  }

  // velocidade e giro que a manobra pede agora; sem resposta, ela acabou
  function wish(slice) {
    act.time -= slice
    if (act.time <= 0) return null
    if (act.kind === 'pause') return { go: 0, spin: 0 }
    if (act.kind === 'home') return headHome()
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
    // na volta ele anda de lado para a borda: passa rente a ela. No fim, entra
    // um pouco, para ter onde girar
    const { skew } = area
    const beside = act.left > 0 ? GIRTH - half.z - 0.5 : 0
    const [a, b] = [area.a + beside, area.b + beside]
    const RING = act.left > 0 ? 0.97 : 0.75
    const { x, z } = spot()
    const deep = z - area.z
    const wide = x - midway(z)
    const angle = Math.atan2(-deep / b, wide / a)
    const far = Math.hypot(wide / a, deep / b)
    const passed = angle - (act.angle ?? angle)
    act.angle = angle
    if (act.left > 0 && far > RING / 2)
      act.left -= act.side * Math.atan2(Math.sin(passed), Math.cos(passed))
    if (act.left <= 0 && level({ x, z }, { x: 0, z: 0 }) < 0.9) return null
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

  // no modo controlado, quem dirige é o visitante: cada tecla ou botão que ele
  // segura, com a direção que pede
  let driving = false
  const pressed = new Map()
  function steer() {
    const on = (way) => [...pressed.values()].includes(way)
    const go = on('front') - on('back')
    // esquerda é anti-horário e direita, horário; de ré, os lados se invertem
    const spin = (on('left') - on('right')) * (go < 0 ? -1 : 1)
    return { go: 14 * go, spin: 2.4 * spin }
  }

  function advance(seconds) {
    let left = seconds
    while (left > 0) {
      const slice = Math.min(left, 1 / 120)
      left -= slice
      const steered = driving && act.kind !== 'home'
      let want = steered ? steer() : wish(slice)
      if (!want) {
        act = driving ? IDLE : choose()
        want = wish(slice)
      }
      // perto do limite, freia antes de chegar nele
      const reach = level(spot(want.go * 0.35))
      // a volta já acompanha a borda
      if ((steered || act.kind !== 'lap') && reach > level(spot())) {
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
      stayInside()
      rollWheels(go, turn)
    }
    robot.position.set(pose.x, 0, pose.z)
    robot.rotation.y = pose.angle
    // a luz acompanha o robô: a sombra fica nítida em qualquer ponto do chão
    sun.target.position.copy(robot.position)
    sun.position.copy(robot.position).add(SUN)
  }

  /* ---------- liga e desliga ---------- */

  // anda sozinho por padrão; para quem pede menos movimento, começa no modo
  // controlado, parado
  const still = window.matchMedia('(prefers-reduced-motion: reduce)')
  let seen = false
  let held = false
  let speed = 0
  let timer = 0
  const REST = 2500
  const EASE = 0.35
  const moving = () =>
    seen &&
    assembly.done() &&
    (driving
      ? pressed.size || pace.go || pace.spin || act.kind === 'home'
      : !held)
  // só na primeira vez que o robô aparece; sem animação, já vem montado
  if (still.matches) assembly.finish()

  const modes = box.querySelectorAll('[data-mode]')
  const panel = box.querySelector('.robot-panel')
  function setMode(mode) {
    driving = mode === 'drive'
    letGo()
    act = { kind: 'pause', time: 0.5 }
    modes[0].parentElement.classList.toggle('driving', driving)
    for (const button of modes)
      button.setAttribute('aria-pressed', button.dataset.mode === mode)
    panel.classList.toggle('driving', driving)
    box.querySelector('.when-auto').hidden = driving
    box.querySelector('.when-drive').hidden = !driving
    request()
  }

  // `source` é a tecla ou o botão: dá para segurar mais de um
  function press(source, way) {
    if (!driving) return
    act = IDLE
    pressed.set(source, way)
    show()
  }
  function letGo(source) {
    if (source) pressed.delete(source)
    else pressed.clear()
    show()
  }
  const pads = box.querySelectorAll('[data-drive]')
  function show() {
    const ways = [...pressed.values()]
    // com a ré e a frente juntas, ele não sai do lugar: vale o sentido normal
    panel.classList.toggle(
      'reverse',
      ways.includes('back') && !ways.includes('front')
    )
    for (const pad of pads)
      pad.classList.toggle('held', ways.includes(pad.dataset.drive))
    request()
  }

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
    // quem dirige espera resposta na hora
    const change = driving ? 1 : seconds / EASE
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
    stayInside()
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
    layout()
    request()
  }

  for (const button of modes)
    button.addEventListener('click', ({ detail }) => {
      setMode(button.dataset.mode)
      // com o mouse, as teclas já valem sem outro clique
      if (detail) stage.focus({ preventScroll: true })
    })

  document.getElementById('robotHome').addEventListener('click', (event) => {
    if (event.detail) stage.focus({ preventScroll: true })
    clearTimeout(timer)
    held = false
    if (still.matches) {
      // sem animação, já aparece no lugar
      Object.assign(pose, HUB, { angle: FACING })
      Object.assign(pace, { go: 0, spin: 0 })
      act = IDLE
    } else act = { ...HOME_ACT }
    request()
  })

  const KEYS = {
    ArrowUp: 'front',
    ArrowDown: 'back',
    ArrowLeft: 'left',
    ArrowRight: 'right',
    KeyW: 'front',
    KeyS: 'back',
    KeyA: 'left',
    KeyD: 'right'
  }
  box.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    // num botão, o espaço é do botão; fora do robô, rola a página
    if (event.code === 'Space' && event.target === stage) {
      event.preventDefault()
      if (!event.repeat) setMode(driving ? 'auto' : 'drive')
      return
    }
    if (!driving) return
    // no controle da câmera, as setas são dele
    if (event.target === slider) return
    const pad = event.target.closest('[data-drive]')
    const push = pad && ['Enter', 'Space'].includes(event.code)
    const way = push ? pad.dataset.drive : KEYS[event.code]
    if (!way) return
    event.preventDefault()
    press(event.code, way)
  })
  window.addEventListener('keyup', ({ code }) => {
    if (pressed.has(code)) letGo(code)
  })
  // quem troca de janela com a tecla apertada não a solta aqui
  window.addEventListener('blur', () => letGo())
  for (const pad of pads) {
    pad.addEventListener('pointerdown', (event) => {
      if (event.button) return
      pad.setPointerCapture(event.pointerId)
      press(event.pointerId, pad.dataset.drive)
    })
    pad.addEventListener('lostpointercapture', ({ pointerId }) =>
      letGo(pointerId)
    )
    // o clique não tira o foco do robô, para o teclado continuar valendo
    pad.addEventListener('mousedown', (event) => {
      event.preventDefault()
      stage.focus({ preventScroll: true })
    })
    pad.addEventListener('contextmenu', (event) => event.preventDefault())
  }

  still.addEventListener('change', () => {
    if (still.matches) setMode('drive')
  })

  // arrastando, a bolinha gruda de 5 em 5, e o centro puxa de mais longe; pelo
  // teclado, que já anda de um em um, dá para parar em qualquer valor
  const NOTCH = 5
  const PULL = 4
  const track = slider.parentElement
  const bubble = track.querySelector('.tilt-value')
  let typed = false
  let bubbleTimer = 0
  function showTilt() {
    const value = Number(slider.value)
    const amount = Math.abs(value)
    const english = document.documentElement.lang === 'en'
    const side =
      value < 0
        ? english
          ? 'to the left'
          : 'para a esquerda'
        : english
          ? 'to the right'
          : 'para a direita'
    slider.setAttribute(
      'aria-valuetext',
      value ? `${amount}% ${side}` : english ? 'Center' : 'Centro'
    )
    bubble.textContent = `${value < 0 ? '◂ ' : ''}${amount}%${value > 0 ? ' ▸' : ''}`
    track.style.setProperty('--at', (value + 100) / 200)
    track.classList.toggle('centered', value === 0)
  }
  // o balão aparece enquanto alguém mexe e some logo depois
  function openBubble() {
    clearTimeout(bubbleTimer)
    track.parentElement.classList.add('moving')
  }
  function closeBubble() {
    clearTimeout(bubbleTimer)
    bubbleTimer = setTimeout(
      () => track.parentElement.classList.remove('moving'),
      900
    )
  }
  slider.addEventListener('pointerdown', () => {
    typed = false
    openBubble()
  })
  slider.addEventListener('keydown', () => (typed = true))
  for (const end of ['change', 'pointerup', 'pointercancel', 'blur'])
    slider.addEventListener(end, closeBubble)
  showTilt()

  slider.addEventListener('input', () => {
    if (!typed) {
      const near = Math.round(slider.value / NOTCH) * NOTCH
      slider.value = Math.abs(slider.value) <= PULL ? 0 : near
    }
    showTilt()
    openBubble()
    layout()
    request()
  })

  // o tema troca as cores da folha
  new MutationObserver(() => {
    floor.paint()
    request()
  }).observe(document.documentElement, { attributeFilter: ['data-theme'] })
  new MutationObserver(showTilt).observe(document.documentElement, {
    attributeFilter: ['lang']
  })

  // no celular, a vertical só move a câmera depois de um leve giro do robô: no
  // mesmo gesto ou nos seguintes, enquanto ele não volta a andar. Fora disso,
  // ou com a câmera no limite, o gesto rola a página. Quem decide é o site, já
  // no primeiro movimento: cada navegador resolve isso de um jeito.
  let finger = null
  let awake = 0 // até quando a vertical continua sendo da câmera
  stage.addEventListener(
    'touchstart',
    ({ touches, timeStamp }) => {
      const [{ clientX: x, clientY: y }] = touches
      finger = { x, y, awake: timeStamp < awake, mine: null }
      if (touches.length > 1) finger.mine = false
    },
    { passive: true }
  )
  stage.addEventListener(
    'touchmove',
    (event) => {
      if (!finger) return
      const across = event.touches[0].clientX - finger.x
      const down = event.touches[0].clientY - finger.y
      if (finger.mine === null) {
        const room = down > 0 ? view.pitch < HIGHEST : view.pitch > LOWEST
        finger.mine =
          Math.abs(across) > Math.abs(down) * 0.6 || (finger.awake && room)
      }
      if (finger.mine && event.cancelable) event.preventDefault()
    },
    { passive: false }
  )
  const lift = ({ touches, timeStamp }) => {
    if (finger?.mine) awake = timeStamp + REST
    if (!touches.length) finger = null
  }
  stage.addEventListener('touchend', lift)
  stage.addEventListener('touchcancel', lift)

  let last = null
  stage.addEventListener('pointerdown', (event) => {
    if (event.button) return
    last = { x: event.clientX, y: event.clientY }
    stage.setPointerCapture(event.pointerId)
    hold()
  })
  stage.addEventListener('pointermove', (event) => {
    if (!last) return
    const { x, y } = last
    last = { x: event.clientX, y: event.clientY }
    if (event.pointerType === 'touch' && !finger?.mine) return
    turnView((event.clientX - x) * 0.01, (event.clientY - y) * 0.006)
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
    if (driving) return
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

  if (still.matches) setMode('drive')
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
    // no vinco, x do chão vira x da página: (a·x + b) / (1 - c·x) + d
    crease: { value: [1, 0, 0, 0] },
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
        uniform vec4 crease;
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
          // cada linha sai do ponto do vinco onde a da página chega
          float across = (crease.x * ground.x + crease.y)
            / max(1.0 - crease.z * ground.x, 0.05) + crease.w;
          vec2 at = vec2(across, sheet.y + (ground.y - front) / sheet.z);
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
  const wallFade = document.getElementById('wallFade')
  const nextFade = document.getElementById('nextFade')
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
    fit({ width, height, focal, pitch, turn, distance, edge, back }) {
      const box = stage.getBoundingClientRect()
      const [cos, sin] = [Math.cos(turn), Math.sin(turn)]
      const [flat, steep] = [Math.cos(pitch), Math.sin(pitch)]
      // ponto do chão para pixel do quadro
      const at = (x, z) => {
        const deep = distance - (x * sin + z * cos) * flat
        const side = x * cos - z * sin
        const up = -(x * sin + z * cos) * steep
        return [
          width / 2 + (focal * side) / deep,
          height / 2 - (focal * up) / deep
        ]
      }
      // altura de uma linha do chão nos dois lados do quadro
      const sides = (z) => {
        const [a, b] = [at(-5, z), at(5, z)]
        const slope = (b[1] - a[1]) / (b[0] - a[0])
        return [0, width].map((x) => a[1] + (x - a[0]) * slope)
      }
      const depth = distance - edge * cos * flat
      uniforms.crease.value = [
        (focal * cos) / depth,
        (-focal * edge * sin) / depth,
        (sin * flat) / depth,
        box.left + width / 2
      ]
      uniforms.sheet.value.set(
        0,
        box.top + window.scrollY + at(0, edge)[1],
        depth / focal
      )
      uniforms.front.value = edge
      grid.position.z = SIZE / 2 - back
      shade.position.z = grid.position.z
      // recorte do papel, de vinco a vinco
      const [backLeft, backRight] = sides(-back)
      const [frontLeft, frontRight] = sides(edge)
      const shape = (...corners) =>
        corners.map(([a, b]) => `${a}px ${b}px`).join()
      stage.style.setProperty(
        '--floor-shape',
        `polygon(${shape([0, backLeft], [width, backRight], [width, frontRight], [0, frontLeft])})`
      )
      // as paredes vão dos vincos até onde a figura começa e acaba. O degradê
      // acompanha o vinco: some na mesma distância dele, de ponta a ponta
      const above = -stage.offsetTop - 48
      const below = stage.parentElement.offsetHeight - stage.offsetTop
      const paint = (wall, fade, left, right, end) => {
        wall.setAttribute(
          'points',
          [
            [0, end],
            [width, end],
            [width, right],
            [0, left]
          ].join(' ')
        )
        const slope = (right - left) / width
        const length =
          end < left ? end - Math.min(left, right) : end - Math.max(left, right)
        // de um ponto do vinco, na perpendicular a ele
        const size = 1 + slope * slope
        fade.setAttribute('x1', 0)
        fade.setAttribute('y1', left)
        fade.setAttribute('x2', (-slope * length) / size)
        fade.setAttribute('y2', left + length / size)
      }
      paint(wall, wallFade, backLeft, backRight, above)
      paint(next, nextFade, frontLeft, frontRight, below)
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

const BUILD = 2.5 // segundos até a última peça encaixar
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
