// Modelo 3D do robô da MOTORHEAD, montado com medidas tiradas das fotos.
// Unidade: 1 = um furo de peça LEGO Technic (8 mm). +X é a frente do robô.

const box = document.querySelector('.robot')
const stage = box?.querySelector('.stage')
const canvas = stage?.querySelector('canvas')
const power = box?.querySelector('.power')

// raio da arena, com a borda
const EDGE = 27.4

if (canvas) {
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
  // leva junto a versão deste arquivo, para o navegador não misturar cópias
  const { search } = new URL(import.meta.url)
  const THREE = await import(`../src/js/three.js${search}`)

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true
  })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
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
  const { robot, wheels } = buildRobot(THREE)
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
  const TRACK = 7.6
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

  // anda sozinho, menos para quem pede menos movimento no aparelho
  let on = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let seen = false
  let held = false
  let speed = 0
  let timer = 0
  const REST = 4000
  const EASE = 0.35
  const moving = () => on && seen && !held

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
    if (speed === goal) label()
    if (visible && (goal || speed)) request()
    else before = 0
  }

  function request() {
    if (!frame) frame = requestAnimationFrame(draw)
  }

  new ResizeObserver(() => {
    const { clientWidth: width, clientHeight: height } = stage
    if (!width || !height) return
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

  function label() {
    const active = moving()
    power.dataset.pt = active ? 'Parar o robô' : 'Ligar o robô'
    power.dataset.en = active ? 'Stop the robot' : 'Start the robot'
    power.textContent = document.documentElement.lang.startsWith('pt')
      ? power.dataset.pt
      : power.dataset.en
  }

  power.addEventListener('click', () => {
    on = !moving()
    seen = true
    held = false
    clearTimeout(timer)
    label()
    request()
  })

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

  power.disabled = false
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

function buildRobot(THREE) {
  const plastic = (color, roughness = 0.42) =>
    new THREE.MeshStandardMaterial({ color, roughness })
  const black = plastic('#1d1f25')
  const white = plastic('#f2f2ec')
  const teal = plastic('#0a9298')
  const blue = plastic('#1464cf')
  const grey = plastic('#9aa1a3')
  const cable = plastic('#d9d5c0', 0.7)
  const rubber = plastic('#17181b', 0.85)
  const metal = new THREE.MeshStandardMaterial({
    color: '#6d6a63',
    roughness: 0.5,
    metalness: 0.5
  })

  const robot = new THREE.Group()

  function add(parent, geometry, material, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    mesh.castShadow = true
    mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }

  const block = (w, h, d, r = 0.18) =>
    new THREE.RoundedBoxGeometry(w, h, d, 3, r)

  const hole = (x, y, radius) => {
    const path = new THREE.Path()
    path.absarc(x, y, radius, 0, Math.PI * 2, true)
    return path
  }

  const extrude = (shape, depth, bevel = 0.05) => {
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: depth - 2 * bevel,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelOffset: -bevel,
      bevelSegments: 2,
      curveSegments: 10
    })
    geometry.translate(0, 0, -depth / 2 + bevel)
    return geometry
  }

  // viga Technic: pontas redondas, furos na lateral, centrada na origem
  const beams = {}
  function beam(count) {
    if (beams[count]) return beams[count]
    const end = (count - 1) / 2
    const shape = new THREE.Shape()
    shape.absarc(end, 0, 0.48, -Math.PI / 2, Math.PI / 2, false)
    shape.absarc(-end, 0, 0.48, Math.PI / 2, Math.PI * 1.5, false)
    for (let i = 0; i < count; i += 1) shape.holes.push(hole(i - end, 0, 0.3))
    beams[count] = extrude(shape, 0.97)
    return beams[count]
  }

  // viga entre dois pontos do perfil lateral, espelhada nos dois lados
  function link(count, [x1, y1], [x2, y2], z, material = black) {
    ;[-z, z].forEach((side) => {
      const mesh = add(
        robot,
        beam(count),
        material,
        (x1 + x2) / 2,
        (y1 + y2) / 2,
        side
      )
      mesh.rotation.z = Math.atan2(y2 - y1, x2 - x1)
    })
  }

  const pinShape = new THREE.CylinderGeometry(0.29, 0.29, 0.2, 14)
  function pin(parent, x, y, z, material = blue) {
    add(parent, pinShape, material, x, y, z).rotation.x = Math.PI / 2
  }

  /* ---------- rampas ---------- */

  // origem na ponta da rampa; -X sobe por ela
  function ramp(x, y, slope, facing) {
    const group = new THREE.Group()
    group.position.set(x, y, 0)
    group.rotation.set(0, facing > 0 ? 0 : Math.PI, -slope, 'YXZ')
    robot.add(group)
    return group
  }

  // painel branco: largo em cima, afinando até a ponta
  function panels(group, top, wide) {
    ;[-1, 1].forEach((side) => {
      const shape = new THREE.Shape()
      const at = (px, pz) => [px, side * pz]
      shape.moveTo(...at(-top, 6.05))
      shape.lineTo(...at(-0.7, 6.05))
      shape.lineTo(...at(0.2, 6.7))
      shape.lineTo(...at(-0.4, 7.3))
      shape.lineTo(...at(-top + 1, wide))
      shape.quadraticCurveTo(...at(-top, wide), ...at(-top, wide - 0.9))
      shape.closePath()
      const mesh = add(group, extrude(shape, 0.8, 0.16), white, 0, 0.1, 0)
      mesh.rotation.x = Math.PI / 2
      const eye = add(
        group,
        new THREE.CylinderGeometry(0.42, 0.42, 0.1, 18),
        black,
        -top + 1.3,
        0.5,
        -side * (wide - 1.2)
      )
      eye.receiveShadow = false
    })
  }

  const front = ramp(11, 0.62, 0.6, 1)
  for (let z = -3; z <= 3; z += 1) add(front, beam(7), teal, -6.6, 0, z)
  ;[-4, -3, -2].forEach((z) => add(front, beam(3), teal, -1.5, 0, z))
  // as duas peças em cruz da ponta
  const cross = new THREE.Shape()
  const arm = 0.48
  ;[
    [-1.48, -arm],
    [-arm, -arm],
    [-arm, -1.48],
    [arm, -1.48],
    [arm, -arm],
    [1.48, -arm],
    [1.48, arm],
    [arm, arm],
    [arm, 1.48],
    [-arm, 1.48],
    [-arm, arm],
    [-1.48, arm]
  ].forEach(([px, py], i) => cross[i ? 'lineTo' : 'moveTo'](px, py))
  ;[
    [0, 0],
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1]
  ].forEach(([px, py]) => cross.holes.push(hole(px, py, 0.3)))
  const crossGeometry = extrude(cross, 0.9)
  ;[0.05, 3.08].forEach((z) => {
    add(front, block(2.7, 0.4, 2.7, 0.1), black, -1.5, -0.3, z)
    add(front, crossGeometry, teal, -1.5, 0.05, z).rotation.x = Math.PI / 2
  })
  ;[-1, 1].forEach((side) => {
    add(front, beam(8), black, -6.4, -0.15, side * 4)
    add(front, beam(12), black, -5.6, 0.05, side * 5.1)
  })
  panels(front, 9.8, 8.5)

  const rear = ramp(-13.4, 0.62, 0.92, -1)
  for (let z = -3; z <= 3; z += 1) add(rear, beam(7), teal, -3.4, 0, z)
  ;[-5.1, -4, 4, 5.1].forEach((z) => add(rear, beam(9), black, -4.2, 0, z))
  panels(rear, 9.6, 8.7)
  const bar = add(rear, beam(15), black, -9, 0.7, 0)
  bar.rotation.set(Math.PI / 2, 0, Math.PI / 2)
  ;[-5, 5].forEach((z) => {
    pin(rear, -9, 1.2, z)
    rear.children[rear.children.length - 1].rotation.x = 0
  })
  ;[-7.6, -6.6].forEach((x) => {
    add(rear, beam(11), black, x, 0.5, 0).rotation.y = Math.PI / 2
  })

  /* ---------- corpo ---------- */

  link(9, [-4.6, 8.4], [3.4, 8.4], 4.5)
  link(11, [-6.6, 7.42], [3.4, 7.42], 4.5)
  link(12, [-9, 6.44], [2, 6.44], 4.5)
  link(9, [-6, 7.42], [2, 7.42], 3.5)
  ;[-8.2, -7.2].forEach((x) =>
    [-5.02, 5.02].forEach((z) => pin(robot, x + 0.2, 6.44, z))
  )

  // arco de cima
  link(3, [-4.4, 9.1], [-3.3, 10.6], 4.4)
  link(4, [-3.3, 10.6], [-0.4, 10.9], 4.4)
  link(6, [-0.4, 10.9], [3.5, 7.8], 4.4)
  ;[
    [-3.7, 10],
    [2, 9],
    [2.75, 8.4]
  ].forEach(([x, y]) => [-4.93, 4.93].forEach((z) => pin(robot, x, y, z)))
  link(4, [-0.8, 9], [-0.8, 12], 2.2, teal)
  ;[-6.2, -0.9].forEach((x) => {
    add(robot, beam(9), black, x, 8.4, 0).rotation.y = Math.PI / 2
  })

  // central e motores
  add(robot, block(8, 2.8, 6.8, 0.3), grey, -3.1, 4.1, 0)
  add(robot, block(7.8, 0.9, 6.8, 0.3), white, -3.1, 5.8, 0)
  add(robot, block(8.06, 0.22, 6.86, 0.08), teal, -3.1, 5.4, 0)
  ;[-4.7, 4.7].forEach((z) => {
    add(robot, block(5.4, 3, 2.4, 0.4), grey, 0.8, 3.7, z)
  })
  const axle = add(
    robot,
    new THREE.CylinderGeometry(0.3, 0.3, 18, 12),
    black,
    0,
    3.5,
    0
  )
  axle.rotation.x = Math.PI / 2

  // rodinha de apoio atrás
  add(robot, block(2, 1.4, 2.4, 0.3), black, -8.2, 2.5, 0)
  add(robot, new THREE.SphereGeometry(1, 24, 16), metal, -8.2, 1, 0)
  link(4, [-9, 2.7], [-6, 2.7], 1.7)

  /* ---------- sensor de distância, os "olhos" ---------- */

  const head = new THREE.Group()
  head.position.set(2.2, 10.1, 0)
  robot.add(head)
  add(head, block(1.6, 2.5, 7.6, 0.2), black, -0.9, 0, 0)
  add(head, block(1.7, 2.3, 7.4, 0.32), white, 0.5, 0, 0)
  add(head, block(0.3, 0.9, 4, 0.1), black, 1.26, 0.15, 0)
  ;[-2.2, 2.2].forEach((z) => {
    const ring = add(
      head,
      new THREE.CylinderGeometry(0.92, 0.92, 0.34, 32),
      black,
      1.26,
      0,
      z
    )
    const net = add(
      head,
      new THREE.CylinderGeometry(0.66, 0.66, 0.1, 32),
      metal,
      1.42,
      0,
      z
    )
    ring.rotation.z = Math.PI / 2
    net.rotation.z = Math.PI / 2
  })
  // viga embaixo do sensor, com os furos virados para a frente
  const chin = add(robot, beam(7), black, 2.9, 8.45, 0)
  chin.rotation.y = Math.PI / 2
  const sticker = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 1.9),
    new THREE.MeshStandardMaterial({
      map: chipTexture(THREE),
      transparent: true,
      roughness: 0.6
    })
  )
  sticker.rotation.set(-Math.PI / 2, 0, Math.PI / 2)
  sticker.position.set(0.3, 1.17, 0)
  head.add(sticker)

  /* ---------- cabos ---------- */

  function ribbon(points) {
    const path = new THREE.CatmullRomCurve3(
      points.map((point) => new THREE.Vector3(...point))
    )
    ;[-0.45, -0.15, 0.15, 0.45].forEach((offset) => {
      const wire = add(robot, new THREE.TubeGeometry(path, 48, 0.16, 6), cable)
      wire.position.z = offset
    })
  }
  ribbon([
    [-6.6, 4.4, 4.2],
    [-9.4, 4.3, 4.9],
    [-9.2, 3.6, 5.6],
    [-7, 4.6, 5.9],
    [-4.8, 7.3, 6],
    [-3.7, 7.4, 5.9],
    [-3.7, 5.6, 5.4]
  ])
  ribbon([
    [-6.4, 6.6, -2.6],
    [-6, 9.1, -2.4],
    [-4.6, 9.6, -1.6],
    [-3.4, 8.2, -0.4],
    [-1.6, 8.4, 0.6],
    [0.6, 10, 0.6]
  ])

  /* ---------- rodas ---------- */

  const profile = [
    [2.8, -0.85],
    [3.25, -0.85],
    [3.45, -0.6],
    [3.5, -0.2],
    [3.5, 0.2],
    [3.45, 0.6],
    [3.25, 0.85],
    [2.8, 0.85],
    [2.8, -0.85]
  ].map(([r, h]) => new THREE.Vector2(r, h))
  const tyre = new THREE.LatheGeometry(profile, 56)
  tyre.rotateX(Math.PI / 2)

  // aro com quatro raios vazados
  const rim = new THREE.Shape()
  rim.absarc(0, 0, 2.82, 0, Math.PI * 2, false)
  for (let i = 0; i < 4; i += 1) {
    const middle = Math.PI / 4 + (i * Math.PI) / 2
    const gap = new THREE.Path()
    gap.absarc(0, 0, 2.5, middle + 0.52, middle - 0.52, true)
    gap.absarc(0, 0, 1.35, middle - 0.36, middle + 0.36, false)
    gap.closePath()
    rim.holes.push(gap)
  }
  const rimGeometry = extrude(rim, 1.3)

  const wheels = []
  ;[-1, 1].forEach((sign) => {
    const mesh = new THREE.Group()
    mesh.position.set(0, 3.5, sign * 7.6)
    robot.add(mesh)
    ;[-0.88, 0.88].forEach((z) => {
      add(mesh, tyre, rubber, 0, 0, z)
      add(mesh, rimGeometry, black, 0, 0, z)
    })
    for (let i = 0; i < 4; i += 1) {
      const angle = (i * Math.PI) / 2
      const x = 1.95 * Math.cos(angle)
      const y = 1.95 * Math.sin(angle)
      pin(mesh, x, y, sign * 1.5)
    }
    pin(mesh, 0, 0, sign * 1.5, grey)
    // girando para a esquerda, a roda do lado +Z (direita) anda mais
    wheels.push({ mesh, side: sign })
  })

  return { robot, wheels }
}

// adesivo de chip colado em cima do sensor
function chipTexture(THREE) {
  const size = 128
  const picture = document.createElement('canvas')
  picture.width = size
  picture.height = size
  const pen = picture.getContext('2d')
  pen.strokeStyle = '#20222b'
  pen.lineWidth = 6
  ;[44, 64, 84].forEach((at, i) => {
    const reach = i === 1 ? 14 : 24
    pen.beginPath()
    pen.moveTo(at, reach)
    pen.lineTo(at, size - reach)
    pen.moveTo(12, at)
    pen.lineTo(size - 12, at)
    pen.stroke()
    ;[reach, size - reach].forEach((y) => {
      pen.beginPath()
      pen.arc(at, y, 6, 0, Math.PI * 2)
      pen.fillStyle = '#0a9298'
      pen.fill()
      pen.stroke()
    })
  })
  pen.fillStyle = '#d5d8dc'
  pen.fillRect(34, 34, 60, 60)
  pen.strokeRect(34, 34, 60, 60)
  pen.fillStyle = '#4b2f8f'
  pen.fillRect(48, 46, 32, 36)
  pen.strokeRect(48, 46, 32, 36)
  const texture = new THREE.CanvasTexture(picture)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}
