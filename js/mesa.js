// Mesa redonda dos projetos, vista da borda. Ela gira com a mão e, solta, segue
// no embalo até parar com um projeto na frente.
// Sem JavaScript, a mesma marcação é uma lista.

{
  const table = document.getElementById('table')
  const track = table.querySelector('.entries')
  const canvas = table.querySelector('canvas')
  const pen = canvas.getContext('2d')
  const all = [...track.children]
  const [prev, next] = ['.prev', '.next'].map((name) =>
    table.querySelector(name)
  )
  const pick = document.getElementById('projectPick')
  const seatNumber = document.getElementById('projectSeat')
  const filter = document.getElementById('techFilter')
  const status = document.getElementById('tableStatus')
  const listButton = document.getElementById('listButton')

  const RADIAN = Math.PI / 180
  const STEP = (2 * Math.PI) / all.length // um lugar por projeto: a volta inteira
  const PITCH = 15 * RADIAN // o quanto se olha de cima (o mesmo do CSS)
  const RIM = 0.78 // da dobradiça à borda, em larguras de notebook
  const THICK = 20

  let shown = all
  let now = 0
  let said = 0 // o último projeto anunciado e posto no endereço
  let size = null
  let press = null
  let moved = false
  // posição da mesa, em lugares: com a volta inteira, ela não tem começo nem fim
  let here = 0
  let speed = 0 // lugares por segundo
  let goal = 0 // onde ela vai parar

  const english = () => document.documentElement.lang === 'en'
  const listed = () => table.classList.contains('listed')
  const nameOf = (entry) => entry.querySelector('h3').textContent.trim()
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value))
  // todos juntos fecham o círculo; filtrados, há um primeiro e um último
  const round = () => shown.length === all.length
  const seatOf = (place) => {
    const count = shown.length
    return round()
      ? ((place % count) + count) % count
      : clamp(place, 0, count - 1)
  }
  // distância de um projeto até a frente, pelo lado mais curto
  const awayFrom = (index, place) => {
    const away = index - place
    return round() ? away - all.length * Math.round(away / all.length) : away
  }

  function measure() {
    const width = track.clientWidth
    if (listed() || !width) return paint()
    const slide = shown[0].offsetWidth
    const desk = shown[0].querySelector('.desk')
    const laptop = desk.querySelector('.laptop')
    // tudo se apoia na linha da dobradiça
    const hinge =
      desk.offsetTop + laptop.offsetTop + laptop.offsetHeight * 0.745
    const radius = (slide * 0.98) / Math.sin(STEP)
    const rim = radius + laptop.offsetWidth * RIM
    size = {
      width,
      slide,
      hinge,
      radius,
      rim,
      lens: Math.max(1000, slide * 2.4),
      heights: null
    }
    size.height = spot(0, rim - radius, THICK)[1] + 4
    // o texto de cada projeto começa logo abaixo da borda da mesa
    const below = size.height - desk.offsetTop - desk.offsetHeight
    table.style.setProperty('--below', `${below}px`)
    const ratio = Math.min(devicePixelRatio, 2)
    canvas.width = width * ratio
    canvas.height = size.height * ratio
    canvas.style.height = `${size.height}px`
    pen.setTransform(ratio, 0, 0, ratio, 0, 0)
    table.style.setProperty('--hinge', `${hinge - desk.offsetTop}px`)
    size.heights = shown.map((entry) => entry.offsetHeight)
    paint()
  }

  // ponto do tampo (a origem é a dobradiça da frente) para a tela
  function spot(x, z, y = 0) {
    const { width, hinge, lens } = size
    const deep = z * Math.cos(PITCH) - y * Math.sin(PITCH)
    const down = z * Math.sin(PITCH) + y * Math.cos(PITCH)
    const scale = lens / (lens - deep)
    return [width / 2 + x * scale, hinge + down * scale]
  }

  // as cores só mudam com o tema: não se consulta a página a cada quadro
  let colors = {}
  function color(name) {
    colors[name] ??= getComputedStyle(document.documentElement)
      .getPropertyValue(name)
      .trim()
    return colors[name]
  }

  function paintTop(turn) {
    const { width, height, radius, rim } = size
    const ring = (y) => {
      pen.beginPath()
      for (let i = 0; i <= 180; i += 1) {
        const a = (i / 90) * Math.PI
        pen.lineTo(...spot(Math.sin(a) * rim, Math.cos(a) * rim - radius, y))
      }
      pen.closePath()
    }
    pen.clearRect(0, 0, width, height)
    ring(THICK)
    pen.fillStyle = color('--ink')
    pen.fill()
    ring(0)
    pen.fillStyle = color('--floor')
    pen.fill()
    // o papel quadriculado gira junto com a mesa
    pen.save()
    pen.clip()
    const square = 34
    const lines = Math.ceil(rim / square)
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)]
    const at = (u, v) => spot(u * cos + v * sin, v * cos - u * sin - radius)
    for (const major of [false, true]) {
      pen.beginPath()
      for (let i = -lines; i <= lines; i += 1) {
        if ((i % 5 === 0) !== major) continue
        const u = i * square
        const half = Math.sqrt(Math.max(0, rim * rim - u * u))
        pen.moveTo(...at(u, -half))
        pen.lineTo(...at(u, half))
        pen.moveTo(...at(-half, u))
        pen.lineTo(...at(half, u))
      }
      pen.strokeStyle = color(major ? '--floor-major' : '--floor-rule')
      pen.lineWidth = major ? 1.5 : 1
      pen.stroke()
    }
    pen.restore()
    ring(0)
    pen.strokeStyle = color('--ink')
    pen.lineWidth = 2
    pen.stroke()
  }

  // cada notebook abre uma vez por visita, quando a pessoa chega nele, e
  // continua aberto
  const opened = new Set()
  function setLid(entry, open) {
    entry.querySelector('.laptop').style.setProperty('--open', open.toFixed(3))
  }
  function openLid(entry) {
    if (opened.has(entry)) return
    opened.add(entry)
    if (reduceMotion.matches) return setLid(entry, 1)
    let start = null
    const lift = (time) => {
      start ??= time
      const part = clamp((time - start) / 1000, 0, 1)
      setLid(entry, 1 - (1 - part) ** 3)
      if (part < 1) requestAnimationFrame(lift)
    }
    requestAnimationFrame(lift)
  }
  // a dobradiça já entrou na tela e ainda não passou do topo
  const inView = (y) => y > 80 && y < innerHeight * 0.92

  function paint() {
    if (listed()) {
      shown.forEach((entry) => {
        if (opened.has(entry)) return
        const { top, height } = entry
          .querySelector('.laptop')
          .getBoundingClientRect()
        if (inView(top + height * 0.75)) openLid(entry)
      })
      return
    }
    if (!size) return
    const { slide, radius, lens, hinge, heights } = size
    const close = seatOf(Math.round(here))
    shown.forEach((entry, index) => {
      const desk = entry.querySelector('.desk')
      const card = entry.querySelector('.card')
      const away = awayFrom(index, here)
      const angle = away * STEP
      const x = Math.sin(angle) * radius
      const z = (Math.cos(angle) - 1) * radius
      // o mesmo ponto de fuga para todos, no meio da tela; depois o lugar na
      // mesa e o giro em torno do eixo dela, que está inclinado
      desk.style.transform =
        `perspective(${lens}px) ` +
        `translate3d(${x}px, ${z * Math.sin(PITCH)}px, ${z * Math.cos(PITCH)}px) ` +
        `rotateX(${-PITCH}rad) rotateY(${angle}rad) rotateX(${PITCH}rad)`
      desk.style.visibility = Math.abs(angle) > 1.5 ? 'hidden' : ''
      entry.style.zIndex = 50 - Math.round(Math.abs(away) * 2)
      card.style.transform = `translateX(${away * slide}px)`
      card.style.opacity = clamp(1 - Math.abs(away) * 1.5, 0, 1)
      entry.classList.toggle('side', index !== close)
    })
    paintTop(-here * STEP)
    // girando por vários, a página abaixo se ajusta uma vez só, ao destino
    const front = press ? close : seatOf(goal)
    track.style.height = `${heights[front]}px`
    if (
      !press &&
      close === front &&
      inView(track.getBoundingClientRect().top + hinge)
    ) {
      openLid(shown[close])
    }
    if (close !== now) {
      now = close
      label()
    }
  }

  // a mesa parou: anuncia o projeto da frente e o põe no endereço
  function settle() {
    if (now === said) return
    said = now
    window.history.replaceState(null, '', `#${shown[now].id}`)
    status.textContent = `${nameOf(shown[now])}, ${now + 1} ${english() ? 'of' : 'de'} ${shown.length}`
  }

  /* ---------- movimento ---------- */

  // mola sem balanço: sai da velocidade da mão e chega sem tranco
  let last = null
  let spinning = 0
  let pull = 8
  function spin(time) {
    spinning = 0
    if (press) return
    const t = Math.min(0.05, (time - (last ?? time - 16)) / 1000)
    last = time
    const gap = here - goal
    const push = speed + pull * gap
    const fade = Math.exp(-pull * t)
    here = goal + (gap + push * t) * fade
    speed = (push - pull * (gap + push * t)) * fade
    if (Math.abs(here - goal) < 0.0008 && Math.abs(speed) < 0.01) return stop()
    paint()
    spinning = requestAnimationFrame(spin)
  }
  function stop() {
    here = goal = seatOf(goal)
    speed = 0
    last = null
    paint()
    settle()
  }
  function turnTo(place, instant) {
    goal = round() ? place : clamp(place, 0, shown.length - 1)
    if (listed()) return
    if (instant || reduceMotion.matches) return stop()
    // volta longa gira um pouco mais devagar
    pull = 8.5 - Math.min(3, Math.abs(goal - here) * 0.5)
    if (!spinning) {
      last = null
      spinning = requestAnimationFrame(spin)
    }
  }

  function label() {
    pick.value = shown[now].id
    seatNumber.textContent = `${now + 1}/${shown.length}`
    const ends = !round()
    prev.setAttribute('aria-disabled', String(ends && now === 0))
    next.setAttribute('aria-disabled', String(ends && now === shown.length - 1))
  }

  // toques seguidos somam a partir do destino, não de onde a mesa está passando
  const step = (by) => turnTo(goal + by)
  // até um projeto, pelo lado mais curto
  const go = (index, instant) =>
    turnTo(goal + awayFrom(index, seatOf(goal)), instant)

  /* ---------- escolhas: projeto, tecnologia e lista ---------- */

  function fillPick() {
    pick.replaceChildren(
      ...shown.map((entry) => new Option(nameOf(entry), entry.id))
    )
    label()
  }

  const techs = [...document.querySelectorAll('.tech li[data-uses]')]
  const usesOf = (item) => item.dataset.uses.split(' ')
  function fillFilter() {
    const { value } = filter
    filter.replaceChildren(
      new Option(`${english() ? 'All' : 'Todas'} (${all.length})`, ''),
      ...techs.map((item, index) => {
        const name = item.querySelector('strong').textContent.trim()
        return new Option(`${name} (${usesOf(item).length})`, String(index))
      })
    )
    filter.value = value
  }

  // o filtro fica no endereço (?tech=react): dá para recarregar e mandar o link
  // sempre o nome em português: o link vale nos dois idiomas
  const slug = (item) => {
    const name = item.querySelector('strong')
    return (name.dataset.pt || name.textContent)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
  }
  function keepFilter() {
    const url = new URL(window.location)
    if (filter.value === '') url.searchParams.delete('tech')
    else url.searchParams.set('tech', slug(techs[filter.value]))
    // o projeto do endereço acompanha o que ficou na frente
    if (isProject(url.hash)) url.hash = shown[now].id
    window.history.replaceState(null, '', url)
  }

  function applyFilter(value) {
    const front = shown[now]
    filter.value = value
    const uses = value === '' ? null : usesOf(techs[value])
    all.forEach((entry) => {
      entry.classList.toggle('off', Boolean(uses) && !uses.includes(entry.id))
    })
    shown = all.filter((entry) => !entry.classList.contains('off'))
    now = said = here = goal = Math.max(0, shown.indexOf(front))
    speed = 0
    fillPick()
    measure()
  }

  function show(id) {
    const entry = document.getElementById(id)
    if (!shown.includes(entry)) {
      applyFilter('')
      keepFilter()
    }
    if (listed()) entry.scrollIntoView({ block: 'start' })
    else {
      go(shown.indexOf(entry), true)
      table.scrollIntoView({ block: 'start' })
    }
    // quem usa teclado ou leitor de tela continua no projeto
    const title = entry.querySelector('h3')
    title.tabIndex = -1
    title.focus({ preventScroll: true })
  }

  const isProject = (hash) => all.some((entry) => `#${entry.id}` === hash)
  document.addEventListener('click', (event) => {
    const hash = event.target.closest('a')?.getAttribute('href')
    if (!hash || !isProject(hash)) return
    event.preventDefault()
    window.history.pushState(null, '', hash)
    show(hash.slice(1))
  })
  window.addEventListener('popstate', () => {
    if (isProject(window.location.hash)) show(window.location.hash.slice(1))
  })

  filter.addEventListener('change', () => {
    applyFilter(filter.value)
    keepFilter()
    status.textContent = english()
      ? `Projects shown: ${shown.length}`
      : `Projetos à mostra: ${shown.length}`
  })
  pick.addEventListener('change', () => {
    const index = shown.findIndex((entry) => entry.id === pick.value)
    if (listed()) shown[index].scrollIntoView({ block: 'start' })
    else go(index)
  })
  prev.addEventListener('click', () => step(-1))
  next.addEventListener('click', () => step(1))
  listButton.addEventListener('click', () => {
    const on = table.classList.toggle('listed')
    const text = listButton.firstElementChild
    text.dataset.pt = on ? 'Voltar para a mesa' : 'Ver em lista'
    text.dataset.en = on ? 'Back to the table' : 'See as a list'
    text.textContent = english() ? text.dataset.en : text.dataset.pt
    all.forEach((entry) => {
      entry.style.zIndex = ''
      entry.classList.remove('side')
      entry.querySelector('.card').style.opacity = ''
      entry.querySelector('.card').style.transform = ''
      entry.querySelector('.desk').style.transform = ''
      entry.querySelector('.desk').style.visibility = ''
    })
    track.style.height = ''
    seat()
    measure()
    if (!on) go(now, true)
  })

  // a área que rola recebe o foco: as setas do teclado giram a mesa
  function seat() {
    if (listed()) {
      track.removeAttribute('tabindex')
      track.removeAttribute('role')
      track.removeAttribute('aria-label')
      return
    }
    track.tabIndex = 0
    track.setAttribute('role', 'group')
    track.setAttribute(
      'aria-label',
      english()
        ? 'Project table: use the left and right arrow keys'
        : 'Mesa de projetos: use as setas para a esquerda e para a direita'
    )
  }
  track.addEventListener('keydown', (event) => {
    if (listed() || event.ctrlKey || event.altKey || event.metaKey) return
    if (event.target.closest('video')) return // no vídeo, as setas são dele
    const move = {
      ArrowRight: () => step(1),
      ArrowLeft: () => step(-1),
      Home: () => go(0),
      End: () => go(shown.length - 1)
    }[event.key]
    if (!move) return
    event.preventDefault()
    move()
  })
  // o foco que entra num projeto ao lado traz ele para a frente
  all.forEach((entry) =>
    entry.addEventListener('focusin', () => {
      const index = shown.indexOf(entry)
      if (!listed() && !press && index !== seatOf(goal)) go(index)
    })
  )

  /* ---------- girar com a mão ---------- */

  // com o dedo, a vertical continua sendo a rolagem da página (touch-action)
  track.addEventListener('pointerdown', (event) => {
    moved = false
    if (listed() || event.button || !event.isPrimary) return
    if (event.target.closest('video')) return
    // com o mouse, o texto continua dando para selecionar
    const mouse = event.pointerType === 'mouse'
    if (mouse && !event.target.closest('.desk')) return
    press = {
      id: event.pointerId,
      x: event.clientX,
      from: here,
      seat: Math.round(here),
      trail: [[event.timeStamp, event.clientX]]
    }
  })
  window.addEventListener('pointermove', (event) => {
    if (press?.id !== event.pointerId) return
    const by = event.clientX - press.x
    if (!moved) {
      if (Math.abs(by) < 6) return
      moved = true
      press.x = event.clientX // sem pulo ao começar
      track.classList.add('drag')
    }
    press.trail.push([event.timeStamp, event.clientX])
    here = press.from - (event.clientX - press.x) / size.slide
    if (!round()) {
      // no primeiro e no último, a mesa resiste
      const edge = clamp(here, 0, shown.length - 1)
      here = edge + (here - edge) * 0.3
    }
    repaint()
  })
  const release = (event) => {
    if (press?.id !== event.pointerId) return
    const { from, seat, trail } = press
    press = null
    track.classList.remove('drag')
    if (!moved) return turnTo(goal)
    // velocidade da mão no último décimo de segundo
    const recent = trail.filter(([time]) => event.timeStamp - time < 100)
    const [time, x] = recent[0] ?? [event.timeStamp, event.clientX]
    const lapse = Math.max(16, event.timeStamp - time) / 1000
    const cancelled = event.type === 'pointercancel'
    speed = cancelled
      ? 0
      : clamp((x - event.clientX) / size.slide / lapse, -14, 14)
    // o embalo escolhe o lugar; um gesto curto já passa para o próximo
    let place = Math.round(here + speed * 0.13)
    const way = Math.sign(here - from)
    const meant =
      Math.abs(here - from) > 0.12 && Math.sign(speed || way) === way
    if (!cancelled && meant && place === seat) place += way
    turnTo(place)
  }
  window.addEventListener('pointerup', release)
  window.addEventListener('pointercancel', release)
  // dois dedos para o lado no trackpad, ou Shift com a roda do mouse
  let rest = 0
  track.addEventListener(
    'wheel',
    (event) => {
      const sideways = Math.abs(event.deltaX) > Math.abs(event.deltaY)
      if (listed() || press || event.ctrlKey || !sideways) return
      event.preventDefault()
      const unit = event.deltaMode ? 30 : 1
      const by = (event.deltaX * unit) / size.slide
      cancelAnimationFrame(spinning)
      spinning = 0
      speed = 0
      here += by
      if (!round()) here = clamp(here, 0, shown.length - 1)
      goal = Math.round(here)
      repaint()
      clearTimeout(rest)
      rest = setTimeout(() => turnTo(goal), 90)
    },
    { passive: false }
  )
  track.addEventListener('dragstart', (event) => event.preventDefault())
  track.addEventListener(
    'click',
    (event) => {
      const index = shown.indexOf(event.target.closest('.entry'))
      if (moved) event.preventDefault()
      else if (!listed() && index >= 0 && index !== seatOf(goal)) {
        // notebook ao lado: primeiro vem para a frente
        event.preventDefault()
        go(index)
      }
      moved = false
    },
    true
  )

  /* ---------- quando desenhar ---------- */

  let frame = 0
  const repaint = () => {
    if (frame) return
    frame = requestAnimationFrame(() => {
      frame = 0
      paint()
    })
  }
  window.addEventListener('scroll', repaint, { passive: true })
  reduceMotion.addEventListener('change', repaint)
  new MutationObserver((changes) => {
    if (changes.some(({ attributeName }) => attributeName === 'lang')) {
      fillFilter()
      fillPick()
      seat()
    }
    colors = {}
    repaint()
  }).observe(document.documentElement, {
    attributeFilter: ['lang', 'data-theme']
  })

  document.querySelectorAll('.pile li').forEach((block) => {
    const flank = document.createElement('span')
    flank.className = 'flank'
    flank.ariaHidden = 'true'
    block.append(flank)
  })
  // o corpo do notebook: laterais da base e, na tampa, costas, topo e laterais
  document.querySelectorAll('.laptop').forEach((laptop) => {
    const body = document.createElement('span')
    body.className = 'case'
    body.innerHTML =
      '<i class="back"></i><i class="top"></i><i class="left"></i><i class="right"></i>'
    laptop.querySelector('.deck').innerHTML = '<i></i><i></i>'
    laptop.querySelector('.lid').before(body)
  })
  all.forEach((entry) => setLid(entry, 0))
  table.classList.add('turning')
  table.querySelector('.tools').hidden = false
  fillFilter()
  fillPick()
  seat()
  // tamanho da tela, letra ampliada, "ler mais" aberto: mede de novo
  const sizer = new ResizeObserver(measure)
  ;[table, ...all.map((entry) => entry.querySelector('.card'))].forEach(
    (element) => sizer.observe(element)
  )
  measure()
  const asked = new URLSearchParams(window.location.search).get('tech')
  const wanted = asked ? techs.findIndex((item) => slug(item) === asked) : -1
  if (wanted >= 0) applyFilter(String(wanted))
  if (isProject(window.location.hash)) {
    addEventListener('load', () => show(window.location.hash.slice(1)))
  }

  /* ---------- tecnologias: os projetos de cada uma ---------- */

  techs.forEach((item) => {
    const list = document.createElement('div')
    list.className = 'uses'
    list.hidden = true
    usesOf(item).forEach((id) => {
      const title = document.getElementById(id).querySelector('h3')
      const link = document.createElement('a')
      link.href = `#${id}`
      const { pt, en } = title.dataset
      link.dataset.of = id
      link.textContent = (english() && en) || pt || nameOf(title.parentNode)
      list.append(link)
    })
    // trabalho que não está na mesa: o link vai direto para o código
    const { code } = item.dataset
    if (code) {
      const link = document.createElement('a')
      link.href = `https://github.com/davi-furtado/${code.toLowerCase()}`
      link.target = '_blank'
      link.rel = 'noopener'
      link.textContent = code
      list.append(link)
    }
    const button = document.createElement('button')
    button.type = 'button'
    button.setAttribute('aria-expanded', 'false')
    button.append(...item.childNodes)
    button.addEventListener('click', () => {
      list.hidden = !list.hidden
      button.setAttribute('aria-expanded', String(!list.hidden))
    })
    item.append(button, list)
  })
  new MutationObserver(() => {
    document.querySelectorAll('.uses a[data-of]').forEach((link) => {
      link.textContent = nameOf(document.getElementById(link.dataset.of))
    })
  }).observe(document.documentElement, { attributeFilter: ['lang'] })
}
