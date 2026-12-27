// Blocos com o logo de cada tecnologia, empilhados pela nota que ela tem na
// lista. É um extra: tudo o que mostram está em texto logo abaixo.
// Unidade: 1 = o lado de um bloco.

const box = document.querySelector('.blocks')
const stage = box?.querySelector('.blocks-stage')
const canvas = stage?.querySelector('canvas')

if (canvas) {
  // no HTML o palco nasce escondido: sem este arquivo, não sobra um espaço vazio
  box.classList.remove('no-3d')
  // a biblioteca 3D só é baixada quando os blocos estão perto de aparecer
  const near = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return
      near.disconnect()
      start().catch(() => {
        // sem WebGL ou sem conexão: fica só a lista
        box.classList.add('no-3d')
        window.dispatchEvent(new Event('resize'))
      })
    },
    { rootMargin: '500px 0px' }
  )
  near.observe(stage)
}

async function start() {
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
  scene.add(new THREE.HemisphereLight('#ffffff', '#aab2d0', 2.2))
  const sun = new THREE.DirectionalLight('#ffffff', 1.5)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.radius = 4
  sun.shadow.bias = -0.0005
  sun.shadow.normalBias = 0.03
  scene.add(sun, sun.target)

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 80),
    new THREE.ShadowMaterial({ opacity: 0.3 })
  )
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  scene.add(floor)

  /* ---------- blocos ---------- */

  const shape = new THREE.RoundedBoxGeometry(0.96, 0.96, 0.96, 3, 0.1)
  const items = [...document.querySelectorAll('.tech li')]
  const blocks = await Promise.all(
    items.map(async (item, order) => {
      const map = new THREE.CanvasTexture(await paintFace(item))
      map.colorSpace = THREE.SRGBColorSpace
      map.anisotropy = 4
      const mesh = new THREE.Mesh(
        shape,
        new THREE.MeshStandardMaterial({
          map,
          roughness: 0.95,
          transparent: true
        })
      )
      mesh.castShadow = true
      mesh.receiveShadow = true
      scene.add(mesh)
      const block = {
        mesh,
        item,
        level: Number(item.dataset.level),
        home: new THREE.Vector3(),
        speed: new THREE.Vector3(),
        // cada bloco fica um pouco torto, como quem empilhou à mão
        angle: Math.sin(order * 7.3) * 0.13,
        spin: 0,
        shown: 1,
        state: 'waiting',
        delay: 0
      }
      mesh.userData.block = block
      return block
    })
  )

  // uma coluna por nota, de 5 a 1, embaixo da legenda
  let stacks = []
  let column = 1
  let halfHeight = 1

  function arrange(perRow) {
    stacks = []
    for (let level = 5; level >= 1; level -= 1) {
      const group = blocks.filter((block) => block.level === level)
      const width = Math.min(perRow, group.length)
      for (let slot = 0; slot < width; slot += 1) {
        stacks.push({
          level,
          offset: slot - (width - 1) / 2,
          pile: group.filter((_, index) => index % width === slot)
        })
      }
    }
    stacks.forEach((stack) => {
      stack.pile.forEach((block) => {
        block.stack = stack
      })
    })
    settle()
  }

  // onde cada bloco deve estar, conforme a pilha
  function settle() {
    stacks.forEach(({ level, offset, pile }) => {
      pile.forEach((block, height) => {
        const x = (3 - level) * column + offset * 1.06
        block.home.set(x, height + 0.5, 0)
      })
    })
  }

  /* ---------- câmera ---------- */

  const camera = new THREE.PerspectiveCamera(18, 1, 1, 200)
  const PITCH = 0.16

  function resize() {
    const { clientWidth: width, clientHeight: height } = stage
    if (!width || !height) return
    const wide = width > 700
    const perRow = wide ? 3 : 1
    const gap = wide ? 12 : 0
    const pitch = (width + gap) / 5
    const size = wide ? Math.min(54, pitch / 3.6) : Math.min(44, pitch * 0.74)
    column = pitch / size
    halfHeight = height / size / 2
    const distance = halfHeight / Math.tan((camera.fov * Math.PI) / 360)
    // o chão fica perto da borda de baixo do quadro
    const middle = halfHeight - 0.55
    camera.aspect = width / height
    camera.position.set(
      0,
      middle + distance * Math.sin(PITCH),
      distance * Math.cos(PITCH)
    )
    camera.lookAt(0, middle, 0)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()

    const reach = column * 2.5 + 2
    sun.position.set(-6, 22, 14)
    Object.assign(sun.shadow.camera, {
      left: -reach,
      right: reach,
      top: reach,
      bottom: -reach,
      far: 60
    })
    sun.shadow.camera.updateProjectionMatrix()

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(width, height, false)
    arrange(perRow)
    if (still.matches) blocks.forEach(place)
    request()
  }

  /* ---------- movimento ---------- */

  const still = window.matchMedia('(prefers-reduced-motion: reduce)')
  const GRAVITY = 42

  function place(block) {
    block.state = 'resting'
    block.speed.set(0, 0, 0)
    block.spin = 0
    block.mesh.position.copy(block.home)
    block.mesh.rotation.set(0, block.angle, 0)
  }

  // na primeira vez, os blocos caem de cima, os de baixo primeiro
  function drop() {
    if (still.matches) {
      blocks.forEach(place)
      return
    }
    blocks.forEach((block) => {
      block.state = 'waiting'
      block.delay = block.home.y * 0.1 + (5 - block.level) * 0.1
      block.mesh.position.set(block.home.x, halfHeight * 2 + 2, 0)
      block.mesh.rotation.set(0, block.angle, 0)
    })
  }

  function hop(block, force = 9, delay = 0) {
    if (still.matches || block.state !== 'resting') return
    block.state = 'waiting'
    block.delay = delay
    block.speed.set(0, force, 0)
    block.spin = 1
  }

  const pull = new THREE.Vector3()

  // devolve true enquanto o bloco ainda se mexe
  function move(block, seconds) {
    const { mesh, home, speed } = block
    const goal = chosen && chosen !== block.level ? 0.14 : 1
    const fading = !still.matches && Math.abs(goal - block.shown) > 0.01
    if (fading) block.shown += (goal - block.shown) * Math.min(1, seconds * 9)
    else block.shown = goal
    mesh.material.opacity = block.shown
    mesh.castShadow = block.shown > 0.5

    if (block.state === 'waiting') {
      block.delay -= seconds
      if (block.delay <= 0) block.state = 'falling'
      return true
    }
    if (block.state === 'falling') {
      speed.y -= GRAVITY * seconds
      mesh.position.y += speed.y * seconds
      // a volta completa no ar termina junto com o pulo
      if (block.spin > 0) {
        block.spin = Math.max(0, block.spin - seconds * 2.4)
        const turn = 1 - (1 - block.spin) ** 2
        mesh.rotation.y = block.angle + turn * Math.PI * 2
      }
      if (mesh.position.y <= home.y && speed.y < 0) {
        mesh.position.y = home.y
        speed.y *= -0.28
        if (speed.y < 1.1 && !block.spin) place(block)
      }
      return true
    }
    if (block.state === 'resting' && mesh.position.distanceTo(home) < 0.002) {
      return fading
    }

    // preso ao dedo ou voltando para a pilha: uma mola puxa o bloco
    const held = block.state === 'held'
    pull.copy(held ? grip : home).sub(mesh.position)
    // de volta, passa pela frente das outras pilhas antes de encaixar
    if (block.state === 'returning' && Math.hypot(pull.x, pull.y) > 0.6) {
      pull.z = 1.3 - mesh.position.z
    }
    speed.addScaledVector(pull, (held ? 260 : 130) * seconds)
    speed.multiplyScalar(Math.exp(-(held ? 26 : 15) * seconds))
    mesh.position.addScaledVector(speed, seconds)
    mesh.rotation.set(
      -speed.y * 0.03,
      block.angle + speed.x * 0.03,
      -speed.x * 0.03
    )
    if (!held && pull.length() < 0.01 && speed.length() < 0.05) place(block)
    return true
  }

  /* ---------- desenho sob demanda ---------- */

  let visible = false
  let started = false
  let chosen = 0
  let frame = 0
  let before = 0

  function draw(now) {
    frame = 0
    const seconds = before ? Math.min(0.033, (now - before) / 1000) : 0
    before = now
    let busy = false
    blocks.forEach((block) => {
      if (move(block, seconds)) busy = true
    })
    placeTag()
    renderer.render(scene, camera)
    if (visible && busy) request()
    else before = 0
  }

  function request() {
    if (!frame) frame = requestAnimationFrame(draw)
  }

  /* ---------- etiqueta com o nome ---------- */

  const tag = box.querySelector('.block-tag')
  const [tagName, tagStars, tagNote, tagButton] = tag.children
  const spot = new THREE.Vector3()
  let tagged = null
  // depois de um toque, a etiqueta fica aberta, com o botão dos projetos
  let pinned = false
  let timer = 0

  function name(block, wait = 0, pin = false) {
    clearTimeout(timer)
    timer = 0
    tagged = block
    pinned = pin
    tag.classList.toggle('on', Boolean(block))
    if (block) {
      tagName.textContent = block.item.querySelector('strong').textContent
      tagStars.style.setProperty('--n', block.level)
      const { uses } = block.item.dataset
      tagButton.hidden = !pin || !uses
      tagNote.hidden = !pin || Boolean(uses)
      tagNote.textContent = block.item.querySelector('small').textContent
      if (wait) timer = setTimeout(() => name(null), wait)
    }
    request()
  }

  function placeTag() {
    if (!tagged) return
    spot.copy(tagged.mesh.position)
    spot.y += 0.75
    spot.project(camera)
    const { clientWidth: width, clientHeight: height } = stage
    const half = tag.offsetWidth / 2
    const x = ((spot.x + 1) / 2) * width
    const y = ((1 - spot.y) / 2) * height
    const left = Math.min(width - half, Math.max(half, x))
    const top = Math.max(tag.offsetHeight, y)
    tag.style.transform = `translate(${left}px, ${top}px) translate(-50%, -100%)`
  }

  /* ---------- dedo e mouse ---------- */

  const ray = new THREE.Raycaster()
  const pointer = new THREE.Vector2()
  const grip = new THREE.Vector3()
  let press = null

  function aim({ clientX, clientY }) {
    const { left, top, width, height } = stage.getBoundingClientRect()
    pointer.set(
      ((clientX - left) / width) * 2 - 1,
      1 - ((clientY - top) / height) * 2
    )
    ray.setFromCamera(pointer, camera)
  }

  function under(event) {
    aim(event)
    const [hit] = ray.intersectObjects(blocks.map(({ mesh }) => mesh))
    const block = hit?.object.userData.block
    return block && block.shown > 0.5 ? block : null
  }

  // o bloco puxado anda num plano um pouco à frente das pilhas
  function follow(event) {
    aim(event)
    const { origin, direction } = ray.ray
    const depth = 1.5
    grip.copy(origin)
    grip.addScaledVector(direction, (depth - origin.z) / direction.z)
    grip.y = Math.max(0.5, grip.y)
  }

  stage.addEventListener('pointerdown', (event) => {
    if (event.button || press || tag.contains(event.target)) return
    const block = under(event)
    if (!block) return
    press = { block, id: event.pointerId, x: event.clientX, y: event.clientY }
    stage.setPointerCapture(event.pointerId)
  })
  stage.addEventListener('pointermove', (event) => {
    if (!press) {
      if (event.pointerType !== 'mouse' || pinned) return
      const block = under(event)
      stage.style.cursor = block ? 'grab' : ''
      if (block !== tagged) name(block)
      return
    }
    if (event.pointerId !== press.id) return
    const { block, x, y } = press
    if (block.state !== 'held') {
      const across = Math.abs(event.clientX - x)
      const along = Math.abs(event.clientY - y)
      if (Math.hypot(across, along) < 6) return
      // dedo subindo ou descendo é a página rolando
      if (event.pointerType === 'touch' && along > across) return
      // sai da pilha: os de cima descem
      const { pile } = block.stack
      pile.splice(pile.indexOf(block), 1)
      settle()
      pile.forEach((other) => {
        if (other.mesh.position.y > other.home.y + 0.01) other.state = 'falling'
      })
      block.state = 'held'
      block.spin = 0
      stage.style.cursor = 'grabbing'
      name(block)
    }
    follow(event)
    request()
  })

  function letGo(event) {
    if (!press || event.pointerId !== press.id) return
    const { block } = press
    press = null
    stage.style.cursor = ''
    if (block.state === 'held') {
      // volta para o topo da pilha de onde saiu
      block.stack.pile.push(block)
      settle()
      block.state = 'returning'
      if (still.matches) blocks.forEach(place)
      name(block, 1600)
    } else if (event.type === 'pointerup') {
      hop(block)
      name(block, 0, true)
    }
    request()
  }
  stage.addEventListener('pointerup', letGo)
  stage.addEventListener('pointercancel', letGo)
  stage.addEventListener('pointerleave', () => {
    if (!press && !pinned && tagged && !timer) name(null)
  })
  // tocar fora da etiqueta fecha
  document.addEventListener('pointerdown', (event) => {
    if (pinned && !tag.contains(event.target)) name(null)
  })
  // o mesmo caminho da lista: filtra os projetos e leva até eles
  tagButton.addEventListener('click', () => {
    const { item } = tagged
    name(null)
    item.querySelector('button').click()
  })

  // a legenda também vale aqui: a nota escolhida pula e as outras se apagam
  document.addEventListener('skill-level', ({ detail }) => {
    chosen = Number(detail) || 0
    blocks
      .filter(({ level }) => level === chosen)
      .forEach((block, index) => hop(block, 7, index * 0.05))
    request()
  })

  still.addEventListener('change', request)
  canvas.addEventListener('webglcontextrestored', request)

  resize()
  drop()
  new ResizeObserver(resize).observe(stage)
  new IntersectionObserver(
    (entries) => {
      const { isIntersecting, intersectionRatio } = entries.at(-1)
      visible = isIntersecting
      if (intersectionRatio >= 0.35 && !started) started = true
      if (visible && started) request()
    },
    { threshold: [0, 0.35] }
  ).observe(stage)
}

// desenha a face do bloco: cor de caderno, borda de caneta e o logo no meio
async function paintFace(item) {
  const SIZE = 256
  const face = document.createElement('canvas')
  face.width = SIZE
  face.height = SIZE
  const pen = face.getContext('2d')
  pen.fillStyle = '#a3b8ff'
  pen.fillRect(0, 0, SIZE, SIZE)
  pen.fillStyle = '#0d1433'
  pen.beginPath()
  pen.roundRect(17, 17, SIZE - 34, SIZE - 34, 26)
  pen.fill()

  const icon = item.querySelector('img')
  if (!icon) {
    const { tag } = item.querySelector('.no-icon').dataset
    await document.fonts.load('700 78px "Atkinson Hyperlegible Next"', tag)
    pen.fillStyle = '#e8ecfb'
    pen.font = '700 78px "Atkinson Hyperlegible Next", sans-serif'
    pen.textAlign = 'center'
    pen.textBaseline = 'middle'
    pen.fillText(tag, SIZE / 2, SIZE / 2 + 5)
    return face
  }
  // o Firefox só desenha um SVG em canvas se ele disser a largura e a altura
  const answer = await fetch(icon.src)
  const svg = new DOMParser().parseFromString(
    await answer.text(),
    'image/svg+xml'
  )
  svg.documentElement.setAttribute('width', SIZE)
  svg.documentElement.setAttribute('height', SIZE)
  const logo = new Image()
  const source = new XMLSerializer().serializeToString(svg)
  logo.src = `data:image/svg+xml,${encodeURIComponent(source)}`
  await logo.decode()
  pen.drawImage(logo, 56, 56, SIZE - 112, SIZE - 112)
  return face
}
