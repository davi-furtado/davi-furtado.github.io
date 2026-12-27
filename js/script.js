const translatable = document.querySelectorAll('[data-pt][data-en]')
const langGroup = document.querySelector('.lang')
const langButtons = [...document.querySelectorAll('.lang button')]
const labels = {
  pt: { group: 'Idioma', newTab: '(abre em nova aba)' },
  en: { group: 'Language', newTab: '(opens in a new tab)' }
}
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

function setLanguage(value) {
  if (!labels[value]) value = 'pt'
  document.documentElement.lang = value === 'pt' ? 'pt-BR' : 'en'
  translatable.forEach((element) => {
    element.textContent = element.dataset[value]
  })
  document.querySelectorAll('[data-alt-pt]').forEach((image) => {
    image.alt = value === 'pt' ? image.dataset.altPt : image.dataset.altEn
  })
  document.querySelectorAll('[data-label-pt]').forEach((element) => {
    const { labelPt, labelEn } = element.dataset
    element.setAttribute('aria-label', value === 'pt' ? labelPt : labelEn)
  })

  // links externos: aviso para leitores de tela. Os notebooks ficam de fora,
  // porque o botão logo abaixo leva ao mesmo endereço
  const external = 'a[target="_blank"]:not([aria-hidden])'
  document.querySelectorAll(external).forEach((link) => {
    let hint = link.querySelector('.visually-hidden')
    if (!hint) {
      hint = document.createElement('span')
      hint.className = 'visually-hidden'
      link.append(hint)
    }
    hint.textContent = ` ${labels[value].newTab}`
  })

  langGroup.setAttribute('aria-label', labels[value].group)
  langButtons.forEach((button) => {
    button.setAttribute(
      'aria-pressed',
      String(button.dataset.language === value)
    )
  })
  document.title =
    value === 'pt'
      ? 'Davi Furtado | Portfólio de desenvolvimento full stack'
      : 'Davi Furtado | Full-stack development portfolio'
  try {
    localStorage.setItem('portfolio-language', value)
  } catch {
    /* armazenamento indisponível */
  }
  const summary = document.querySelector('meta[name="description"]')
  summary.content = summary.dataset[value === 'pt' ? 'contentPt' : 'contentEn']
  nameFilter()
  // o texto muda de tamanho entre idiomas: refaz a linha de tinta
  requestAnimationFrame(buildInk)
}

langButtons.forEach((button) => {
  button.addEventListener('click', () => {
    if (button.getAttribute('aria-pressed') === 'true') return
    setLanguage(button.dataset.language)
    // o endereço acompanha a troca, para o link copiado abrir no mesmo idioma
    const url = new URL(window.location.href)
    if (button.dataset.language === 'en') url.searchParams.set('lang', 'en')
    else url.searchParams.delete('lang')
    window.history.replaceState(null, '', url)
    // o texto trocado surge suave, em vez de piscar
    if (!reduceMotion.matches) {
      sheet.animate(
        { opacity: [0.25, 1] },
        { duration: 350, easing: 'ease-out' }
      )
    }
  })
})

// tema: escuro por padrão, claro por escolha do visitante
const themeButton = document.getElementById('themeButton')
const themeColor = document.querySelector('meta[name="theme-color"]')

// guarda a escolha na hora do toque: a troca visual pode chegar depois
let lightTheme = document.documentElement.dataset.theme === 'light'

function setTheme(light) {
  if (light) document.documentElement.dataset.theme = 'light'
  else delete document.documentElement.dataset.theme
  themeButton.setAttribute('aria-pressed', String(light))
  themeColor.content = light ? '#fbfcff' : '#10162f'
}

// a mudança se abre em círculo a partir do elemento, como tinta no papel;
// sem suporte no navegador ou com movimento reduzido, troca na hora
let spreading = null

function spreadFrom(element, change) {
  if (!document.startViewTransition || reduceMotion.matches) {
    change()
    return
  }
  const box = element.getBoundingClientRect()
  const x = box.left + box.width / 2
  const y = box.top + box.height / 2
  const radius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  )
  const transition = document.startViewTransition(change)
  spreading = transition
  transition.finished.finally(() => {
    if (spreading === transition) spreading = null
  })
  transition.ready
    .then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0 at ${x}px ${y}px)`,
            `circle(${radius}px at ${x}px ${y}px)`
          ]
        },
        {
          duration: 550,
          easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
          pseudoElement: '::view-transition-new(root)'
        }
      )
    })
    .catch(() => {
      /* transição interrompida por outro toque: o tema já mudou */
    })
}

// enquanto a tinta se espalha, o navegador entrega todo clique ao <html>:
// encerra a animação e repassa o clique ao que está embaixo dele
document.addEventListener('click', (event) => {
  if (!spreading || event.target !== document.documentElement) return
  const { clientX, clientY } = event
  const { finished } = spreading
  spreading.skipTransition()
  finished.then(() => {
    const target = document.elementFromPoint(clientX, clientY)
    target?.closest('a, button')?.click()
  })
})

themeButton.addEventListener('click', () => {
  lightTheme = !lightTheme
  const light = lightTheme
  spreadFrom(themeButton, () => setTheme(light))
  try {
    localStorage.setItem('portfolio-theme', light ? 'light' : 'dark')
  } catch {
    /* armazenamento indisponível */
  }
})
setTheme(lightTheme)

// menu das abas em telas pequenas
const menuButton = document.getElementById('menuButton')
const tabList = document.getElementById('tabList')
function setMenu(open) {
  tabList.classList.toggle('open', open)
  menuButton.setAttribute('aria-expanded', String(open))
}
menuButton.addEventListener('click', () => {
  setMenu(!tabList.classList.contains('open'))
})
// a folha do menu cobre a página: tocar fora fecha
document.addEventListener('click', (event) => {
  if (!event.target.closest('.tabs')) setMenu(false)
})
// quem sai do cabeçalho com Tab não deixa a folha aberta sobre a página
document.querySelector('.tabs').addEventListener('focusout', (event) => {
  const next = event.relatedTarget
  if (next && !event.currentTarget.contains(next)) setMenu(false)
})
tabList.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => setMenu(false))
})
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && tabList.classList.contains('open')) {
    setMenu(false)
    menuButton.focus()
  }
})

// aba ativa: a última seção que já passou da linha de leitura; no fim da
// página, sempre a última
const tabs = [...document.querySelectorAll('.tab')]
const sections = [...document.querySelectorAll('main section[id], footer[id]')]
let marked = null

function sectionInView(remaining) {
  if (remaining < 4) return sections.at(-1)
  const line = window.innerHeight * 0.475
  return sections.findLast(
    (section) => section.getBoundingClientRect().top <= line
  )
}

function markTab(section) {
  if (section === marked) return
  marked = section
  tabs.forEach((tab) => {
    if (tab.hash === `#${section?.id}`) tab.setAttribute('aria-current', 'true')
    else tab.removeAttribute('aria-current')
  })
}

// carimbos e marca-texto entram uma vez, quando a tinta chega
const stampObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return
      entry.target.classList.add('in')
      stampObserver.unobserve(entry.target)
    })
  },
  { rootMargin: '0px 0px -12% 0px', threshold: 0.15 }
)
document
  .querySelectorAll('.entry, .print, .sec-title, .contact h2, .tech')
  .forEach((element) => stampObserver.observe(element))

// o nome do botão inclui o projeto: "Ver código, PDFit"
document
  .querySelectorAll('.entry:not(.soon), .print')
  .forEach((entry, index) => {
    const title = entry.querySelector('h3')
    title.id = `project-${index}`
    entry.querySelectorAll('.links a').forEach((link, order) => {
      link.id = `${title.id}-link-${order}`
      link.setAttribute('aria-labelledby', `${link.id} ${title.id}`)
    })
  })

/* ---------- estrelas ---------- */

// sem JavaScript as notas e as tecnologias são texto; aqui viram botões
function intoButton(item) {
  const button = document.createElement('button')
  button.type = 'button'
  button.append(...item.childNodes)
  item.append(button)
  return button
}

const skills = [...document.querySelectorAll('.tech li')]
const scaleStatus = document.getElementById('scaleStatus')
const levels = [...document.querySelectorAll('.scale li')].map((item) => {
  const button = intoButton(item)
  button.setAttribute('aria-pressed', 'false')
  button.addEventListener('click', () => {
    const on = button.getAttribute('aria-pressed') === 'true'
    showLevel(on ? null : item.dataset.level)
  })
  return { button, level: item.dataset.level }
})

// tocar de novo na mesma nota volta a mostrar tudo
function showLevel(level) {
  // os blocos em 3D acompanham a escolha (js/blocks.js)
  document.dispatchEvent(new CustomEvent('skill-level', { detail: level }))
  levels.forEach(({ button, level: own }) => {
    button.setAttribute('aria-pressed', String(own === level))
  })
  skills.forEach((item) => {
    item.classList.toggle('off', Boolean(level) && item.dataset.level !== level)
  })
  document.querySelectorAll('.tech > div').forEach((group) => {
    group.classList.toggle('off', !group.querySelector('li:not(.off)'))
  })
  const shown = skills.filter((item) => !item.matches('.off')).length
  const english = document.documentElement.lang === 'en'
  scaleStatus.textContent = english
    ? `Technologies shown: ${shown}`
    : `Tecnologias à mostra: ${shown}`
  buildInk()
}

const projects = [...document.querySelectorAll('.entry[data-project]')]
const projectFilter = document.getElementById('projectFilter')
let chosenSkill = null

function nameFilter() {
  if (!chosenSkill) return
  const name = chosenSkill.querySelector('strong').textContent
  projectFilter.querySelector('strong').textContent = name
}

function showProjects(skill) {
  chosenSkill = skill
  const uses = skill?.dataset.uses.split(' ')
  projects.forEach((project) => {
    const { project: name } = project.dataset
    project.classList.toggle('off', Boolean(uses) && !uses.includes(name))
  })
  document.querySelector('.entry.soon').classList.toggle('off', Boolean(uses))
  projectFilter.hidden = !uses
  nameFilter()
  buildInk()
}

skills
  .filter((item) => item.dataset.uses)
  .forEach((item) => {
    intoButton(item).addEventListener('click', () => {
      showProjects(item)
      projectFilter.focus({ preventScroll: true })
      document.getElementById('projects').scrollIntoView()
    })
  })
projectFilter.querySelector('button').addEventListener('click', () => {
  showProjects(null)
  document.querySelector('.entry .links a').focus({ preventScroll: true })
})

/* ---------- salvar em PDF ---------- */

// a janela de impressão do navegador tem a opção de salvar em PDF
const savePdf = document.getElementById('savePdf')
savePdf.hidden = typeof window.print !== 'function'
savePdf.addEventListener('click', () => window.print())

/* ---------- linha de tinta ---------- */

const sheet = document.getElementById('sheet')
const ink = document.getElementById('ink')
const inkPath = ink.querySelector('.ink-path')
const inkTip = ink.querySelector('.ink-tip')
const SVG = 'http://www.w3.org/2000/svg'
let points = []
let dots = []
let pathLength = 0
// comprimento da linha até cada ponto de `points`
let reach = []
let ticking = false

function curveThrough(pts) {
  if (pts.length < 2) return ''
  let d = `M ${pts[0].x} ${pts[0].y}`
  for (let i = 0; i < pts.length - 1; i += 1) {
    const p0 = pts[i - 1] || pts[i]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[i + 2] || p2
    const c1x = p1.x + (p2.x - p0.x) / 6
    const c1y = p1.y + (p2.y - p0.y) / 6
    const c2x = p2.x - (p3.x - p1.x) / 6
    const c2y = p2.y - (p3.y - p1.y) / 6
    d += ` C ${c1x} ${c1y} ${c2x} ${c2y} ${p2.x} ${p2.y}`
  }
  return d
}

function buildInk() {
  const sheetBox = sheet.getBoundingClientRect()
  const top = sheetBox.top + window.scrollY
  const left = sheetBox.left + window.scrollX
  const wrap = document.querySelector('.wrap')
  const gutterX = wrap.getBoundingClientRect().left + window.scrollX - left + 14
  // mesma largura em que o CSS estreita a margem da folha
  const narrow = window.matchMedia('(max-width: 38.75em)').matches
  const amp = narrow ? 4 : 16

  // o balanço depende só da altura: a linha fica suave com qualquer espaçamento
  const inkX = (y) => gutterX + amp * Math.sin(y / 260)

  // cada ponto fica no centro da primeira linha do título
  const nodes = [...document.querySelectorAll('[data-ink]')]
    .map((element) => {
      const title = element.querySelector('h3') || element
      const lineHeight = parseFloat(getComputedStyle(title).lineHeight)
      const box = title.getBoundingClientRect()
      return { y: box.top + window.scrollY - top + lineHeight / 2 }
    })
    .sort((a, b) => a.y - b.y)

  // entradas na mesma linha da grade compartilham um só ponto na margem
  const marks = []
  nodes.forEach(({ y }) => {
    const last = marks[marks.length - 1]
    if (last && y - last.y < 60) return
    marks.push({ x: inkX(y), y })
  })

  // a linha passa por amostras regulares da mesma curva e termina no último ponto
  const start = 6
  const end = marks[marks.length - 1].y
  const steps = Math.ceil((end - start) / 80)
  points = Array.from({ length: steps + 1 }, (_, i) => {
    const y = start + ((end - start) * i) / steps
    return { x: inkX(y), y }
  })

  ink.setAttribute('width', sheetBox.width)
  ink.setAttribute('height', sheetBox.height)
  inkPath.setAttribute('d', curveThrough(points))
  pathLength = inkPath.getTotalLength()
  reach = [0]
  for (let i = 1; i < points.length; i += 1) {
    const { x, y } = points[i - 1]
    reach[i] = reach[i - 1] + Math.hypot(points[i].x - x, points[i].y - y)
  }
  inkPath.style.strokeDasharray = `${pathLength}`

  ink.querySelectorAll('.ink-dot').forEach((dot) => dot.remove())
  dots = marks.map((point) => {
    const dot = document.createElementNS(SVG, 'circle')
    dot.setAttribute('class', 'ink-dot')
    dot.setAttribute('cx', point.x)
    dot.setAttribute('cy', point.y)
    dot.setAttribute('r', 6)
    ink.insertBefore(dot, inkTip)
    return { dot, y: point.y }
  })
  updateInk()
}

// onde a caneta está quando chega a uma altura. Os pontos são igualmente
// espaçados: a conta é direta e não consulta o SVG a cada quadro
function inkAt(targetY) {
  const last = points.length - 1
  const step = points[1].y - points[0].y
  const at = Math.min(last, Math.max(0, (targetY - points[0].y) / step))
  const i = Math.min(last - 1, Math.floor(at))
  const mix = (from, to) => from + (to - from) * (at - i)
  return {
    length: (mix(reach[i], reach[i + 1]) / reach[last]) * pathLength,
    x: mix(points[i].x, points[i + 1].x),
    y: mix(points[i].y, points[i + 1].y)
  }
}

function updateInk() {
  ticking = false
  // primeiro todas as medidas, depois todas as mudanças
  const bottoms = laptops.map((laptop) => laptop.getBoundingClientRect().bottom)
  const sheetTop = sheet.getBoundingClientRect().top + window.scrollY
  // perto do fim da página a caneta desce até o rodapé, para a linha fechar no contato
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight
  const remaining = Math.max(0, maxScroll - window.scrollY)
  const closing = 1 - Math.min(1, remaining / (window.innerHeight * 0.6))
  // no topo a tinta já chega aos primeiros projetos; depois acompanha a rolagem
  const opening = Math.max(0, 1 - window.scrollY / 400)
  const headY =
    window.scrollY +
    window.innerHeight * (0.62 + 0.4 * closing + 0.3 * opening) -
    sheetTop
  const section = sectionInView(remaining)

  openLaptops(bottoms)
  markTab(section)
  if (!pathLength) return
  const tip = inkAt(headY)
  const drawn = reduceMotion.matches ? pathLength : tip.length
  inkPath.style.strokeDashoffset = `${pathLength - drawn}`
  if (reduceMotion.matches || drawn >= pathLength - 1) {
    inkTip.setAttribute('r', 0)
  } else {
    inkTip.setAttribute('cx', tip.x)
    inkTip.setAttribute('cy', tip.y)
    inkTip.setAttribute('r', 5)
  }
  dots.forEach(({ dot, y }) => {
    dot.classList.toggle('on', reduceMotion.matches || y <= headY)
  })
}

/* ---------- notebooks ---------- */

// a tampa acompanha a rolagem: começa a abrir quando o notebook entra na tela
const laptops = [...document.querySelectorAll('.laptop')]

function openLaptops(bottoms) {
  const height = window.innerHeight
  laptops.forEach((laptop, index) => {
    // a base não gira, então serve de referência
    const way = (height * 1.02 - bottoms[index]) / (height * 0.3)
    const open = reduceMotion.matches ? 1 : Math.min(1, Math.max(0, way))
    laptop.style.setProperty('--open', open.toFixed(3))
  })
}

function requestUpdate() {
  if (ticking) return
  ticking = true
  requestAnimationFrame(updateInk)
}

window.addEventListener('scroll', requestUpdate, { passive: true })
window.addEventListener('resize', () => requestAnimationFrame(buildInk))
reduceMotion.addEventListener('change', buildInk)
if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(buildInk)
}
window.addEventListener('load', buildInk)

let savedLanguage = 'pt'
try {
  savedLanguage = localStorage.getItem('portfolio-language') || 'pt'
} catch {
  /* armazenamento indisponível */
}
// `?lang=en` no endereço vale mais que a escolha guardada
const { searchParams } = new URL(window.location.href)
setLanguage(searchParams.get('lang') || savedLanguage)
// duas pinturas depois, as transições do cabeçalho podem começar
requestAnimationFrame(() =>
  requestAnimationFrame(() => document.documentElement.classList.add('ready'))
)
