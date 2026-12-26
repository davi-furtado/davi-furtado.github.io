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
  // o texto muda de tamanho entre idiomas: refaz a linha de tinta
  requestAnimationFrame(buildInk)
}

langButtons.forEach((button) => {
  button.addEventListener('click', () => {
    if (button.getAttribute('aria-pressed') === 'true') return
    setLanguage(button.dataset.language)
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
  document
    .startViewTransition(change)
    .ready.then(() => {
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
tabList.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => setMenu(false))
})
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && tabList.classList.contains('open')) {
    setMenu(false)
    menuButton.focus()
  }
})

// aba ativa conforme a seção visível
const tabs = [...document.querySelectorAll('.tab')]
const sectionObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return
      tabs.forEach((tab) => {
        if (tab.getAttribute('href') === `#${entry.target.id}`) {
          tab.setAttribute('aria-current', 'true')
        } else {
          tab.removeAttribute('aria-current')
        }
      })
    })
  },
  { rootMargin: '-45% 0px -50% 0px' }
)
document
  .querySelectorAll('main section[id], footer[id]')
  .forEach((section) => sectionObserver.observe(section))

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
  .querySelectorAll('.entry, .print, .sec-title, .contact h2')
  .forEach((element) => stampObserver.observe(element))

// o nome do botão inclui o projeto: "Ver código, PDFit"
document.querySelectorAll('.entry:not(.soon)').forEach((entry, index) => {
  const title = entry.querySelector('h3')
  title.id = `project-${index}`
  entry.querySelectorAll('.links a').forEach((link, order) => {
    link.id = `${title.id}-link-${order}`
    link.setAttribute('aria-labelledby', `${link.id} ${title.id}`)
  })
})

/* ---------- linha de tinta ---------- */

const sheet = document.getElementById('sheet')
const ink = document.getElementById('ink')
const inkPath = ink.querySelector('.ink-path')
const inkTip = ink.querySelector('.ink-tip')
const SVG = 'http://www.w3.org/2000/svg'
let points = []
let dots = []
let pathLength = 0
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

function pointAtY(targetY) {
  // a curva desce sempre: busca binária pelo comprimento até a altura alvo
  let lo = 0
  let hi = pathLength
  for (let i = 0; i < 24; i += 1) {
    const mid = (lo + hi) / 2
    if (inkPath.getPointAtLength(mid).y < targetY) lo = mid
    else hi = mid
  }
  return lo
}

function updateInk() {
  ticking = false
  openLaptops()
  if (!pathLength) return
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
  const drawn = reduceMotion.matches
    ? pathLength
    : Math.min(pathLength, pointAtY(headY))
  inkPath.style.strokeDashoffset = `${pathLength - drawn}`
  if (remaining < 4) {
    tabs.forEach((tab) => {
      if (tab.getAttribute('href') === '#contact') {
        tab.setAttribute('aria-current', 'true')
      } else {
        tab.removeAttribute('aria-current')
      }
    })
  }
  if (reduceMotion.matches || drawn >= pathLength - 1) {
    inkTip.setAttribute('r', 0)
  } else {
    const tip = inkPath.getPointAtLength(drawn)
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

function openLaptops() {
  const height = window.innerHeight
  laptops.forEach((laptop) => {
    // a base não gira, então serve de referência
    const { bottom } = laptop.getBoundingClientRect()
    const way = (height * 1.02 - bottom) / (height * 0.3)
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
setLanguage(savedLanguage)
// duas pinturas depois, as transições do cabeçalho podem começar
requestAnimationFrame(() =>
  requestAnimationFrame(() => document.documentElement.classList.add('ready'))
)
