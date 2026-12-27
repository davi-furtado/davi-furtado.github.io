// Mesa redonda dos projetos, vista da borda. A posição vem sempre da rolagem
// horizontal nativa; aqui só se calcula onde cada notebook e o tampo aparecem.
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
  const STEP = 30 * RADIAN // doze lugares: a volta inteira
  const PITCH = 15 * RADIAN // o quanto se olha de cima (o mesmo do CSS)
  const RIM = 0.62 // da dobradiça à borda, em larguras de notebook
  const THICK = 20

  let shown = all
  let now = 0
  let size = null
  let press = null
  let moved = false
  let walking = false
  let goal = null // para onde a mesa está girando

  const english = () => document.documentElement.lang === 'en'
  const listed = () => table.classList.contains('listed')
  const nameOf = (entry) => entry.querySelector('h3').textContent.trim()
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value))
  const current = () => track.scrollLeft / shown[0].offsetWidth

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
      lens: Math.max(1000, slide * 2.4)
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

  function paintTop(turn) {
    const { width, height, radius, rim } = size
    const style = getComputedStyle(document.documentElement)
    const color = (name) => style.getPropertyValue(name).trim()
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
  // deitada, a tampa mostra a capa; aberta, é uma folha só, sem fatias em 3D
  function setLid(entry, open) {
    const laptop = entry.querySelector('.laptop')
    laptop.style.setProperty('--open', open.toFixed(3))
    laptop.classList.toggle('shut', open < 0.15)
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
    const { slide, radius, lens, hinge } = size
    const here = current()
    const close = clamp(Math.round(here), 0, shown.length - 1)
    shown.forEach((entry, index) => {
      const desk = entry.querySelector('.desk')
      const away = index - here
      const near = Math.min(1, Math.abs(away))
      const angle = away * STEP
      const x = Math.sin(angle) * radius
      const z = (Math.cos(angle) - 1) * radius
      // o mesmo ponto de fuga para todos, no meio da tela; depois o lugar na
      // mesa e o giro em torno do eixo dela, que está inclinado
      desk.style.transform =
        `translateX(${-away * slide}px) perspective(${lens}px) ` +
        `translate3d(${x}px, ${z * Math.sin(PITCH)}px, ${z * Math.cos(PITCH)}px) ` +
        `rotateX(${-PITCH}rad) rotateY(${angle}rad) rotateX(${PITCH}rad)`
      desk.style.visibility = Math.abs(angle) > 1.5 ? 'hidden' : ''
      entry.style.zIndex = 50 - Math.round(Math.abs(away) * 2)
      entry.querySelector('.card').style.opacity = 1 - near
      entry.classList.toggle('side', index !== close)
    })
    paintTop(-here * STEP)
    track.style.height = `${shown[close].offsetHeight}px`
    if (inView(track.getBoundingClientRect().top + hinge)) openLid(shown[close])
    if (goal !== null && Math.abs(here - goal) < 0.02) goal = null
    if (close !== now) arrive(close)
  }

  // outro projeto chegou à frente
  function arrive(index) {
    now = index
    label()
    if (walking) {
      window.history.replaceState(null, '', `#${shown[now].id}`)
      status.textContent = `${nameOf(shown[now])}, ${now + 1} ${english() ? 'of' : 'de'} ${shown.length}`
    }
  }

  function label() {
    pick.value = shown[now].id
    seatNumber.textContent = `${now + 1}/${shown.length}`
    prev.setAttribute('aria-disabled', String(now === 0))
    next.setAttribute('aria-disabled', String(now === shown.length - 1))
  }

  function go(index, behavior) {
    const to = clamp(index, 0, shown.length - 1)
    walking = true
    goal = to
    track.scrollTo({
      left: to * shown[0].offsetWidth,
      behavior: behavior || (reduceMotion.matches ? 'instant' : 'smooth')
    })
  }

  // toques seguidos somam a partir do destino, não de onde a mesa está passando
  const step = (by) => go((goal ?? now) + by)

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
    now = Math.max(0, shown.indexOf(front))
    fillPick()
    measure()
    if (!listed()) go(now, 'instant')
    walking = false
  }

  function show(id) {
    const entry = document.getElementById(id)
    if (!shown.includes(entry)) {
      applyFilter('')
      keepFilter()
    }
    if (listed()) entry.scrollIntoView({ block: 'start' })
    else {
      go(shown.indexOf(entry), 'instant')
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
      entry.querySelector('.desk').style.transform = ''
      entry.querySelector('.desk').style.visibility = ''
    })
    track.style.height = ''
    seat()
    measure()
    if (!on) go(now, 'instant')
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
      if (!listed() && !press && index !== now) go(index)
    })
  )

  /* ---------- arrastar com o mouse ---------- */

  // no toque, a rolagem do próprio navegador resolve
  track.addEventListener('pointerdown', (event) => {
    moved = false
    walking = true
    goal = null
    if (listed() || event.pointerType !== 'mouse' || event.button) return
    if (!event.target.closest('.desk')) return
    press = { x: event.clientX, left: track.scrollLeft, from: now }
  })
  window.addEventListener('pointermove', (event) => {
    if (!press) return
    const by = event.clientX - press.x
    if (!moved && Math.abs(by) < 6) return
    moved = true
    track.classList.add('drag')
    track.scrollLeft = press.left - by
  })
  const release = (event) => {
    if (!press) return
    const { x, from } = press
    press = null
    if (!moved) return
    const by = event.clientX - x
    const steps = Math.max(1, Math.round(Math.abs(by) / shown[0].offsetWidth))
    go(Math.abs(by) > 60 ? from - Math.sign(by) * steps : from)
    setTimeout(() => track.classList.remove('drag'), 500)
  }
  window.addEventListener('pointerup', release)
  window.addEventListener('pointercancel', release)
  track.addEventListener('dragstart', (event) => event.preventDefault())
  track.addEventListener(
    'click',
    (event) => {
      const index = shown.indexOf(event.target.closest('.entry'))
      if (moved) event.preventDefault()
      else if (!listed() && index >= 0 && index !== now) {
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
  track.addEventListener('scroll', repaint, { passive: true })
  track.addEventListener('wheel', () => (goal = null), { passive: true })
  window.addEventListener('scroll', repaint, { passive: true })
  reduceMotion.addEventListener('change', repaint)
  new MutationObserver((changes) => {
    if (changes.some(({ attributeName }) => attributeName === 'lang')) {
      fillFilter()
      fillPick()
      seat()
    }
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
    document.querySelectorAll('.uses a').forEach((link) => {
      link.textContent = nameOf(document.getElementById(link.dataset.of))
    })
  }).observe(document.documentElement, { attributeFilter: ['lang'] })
}
