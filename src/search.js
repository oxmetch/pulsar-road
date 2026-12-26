// Поиск примет: четыре отметки, приближение трёх снимков к одному месту, счётчик.
import { gsap, easeMove, reduced } from './motion.js'
import { t } from './i18n/script.js'

// x, y — центр приближения; fx, fy, fw, fh — рамка. Всё в долях снимка, поэтому
// три снимка всегда смотрят в одну и ту же точку на любой ширине экрана.
const FEATURES = {
  scratch: { label: t.scratch, zoom: 2.2, x: 0.425, y: 0.522, fx: 0.425, fy: 0.522, fw: 0.168, fh: 0.128 },
  sticker: { label: t.sticker, zoom: 2.8, x: 0.52, y: 0.55, fx: 0.52, fy: 0.55, fw: 0.056, fh: 0.08 },
  cargo: { label: t.cargo, zoom: 2.2, x: 0.68, y: 0.42, fx: 0.677, fy: 0.415, fw: 0.15, fh: 0.24 },
  wheel: { label: t.wheel, zoom: 2.2, x: 0.469, y: 0.7525, fx: 0.469, fy: 0.7525, fw: 0.172, fh: 0.229, unseen: true },
}
const TOTAL = Object.keys(FEATURES).length

export function initSearch({ onShowResult }) {
  const root = document.querySelector('.search')
  const shots = gsap.utils.toArray('[data-shot]', root).map((el) => ({
    el,
    stage: el.querySelector('.shot__stage'),
    img: el.querySelector('.shot__img'),
    frame: el.querySelector('.shot__frame'),
  }))
  const main = shots[0]
  const marksBox = root.querySelector('.marks')
  const marks = gsap.utils.toArray('.mark', root)
  const lines = gsap.utils.toArray('.marks__lines', root)
  const dashed = root.querySelector('.shot__dashed')
  const label = root.querySelector('.shot__label')
  const labelText = label.querySelector('b')
  const squares = gsap.utils.toArray('.counter__squares i', root)
  const counterText = root.querySelector('.counter__text')
  const outButton = root.querySelector('[data-zoom-out]')
  const resultButton = root.querySelector('[data-show-result]')

  const found = new Set()
  let zoomed = null
  let timeline = null
  // Уже 992 обе кнопки стоят на одном месте, и высота блока не меняется
  const oneSlot = window.matchMedia('(max-width: 991px)')

  // Слой под движение держим только на время движения: иначе крупный план мутнее
  const images = shots.map((s) => s.img)
  const layers = (on) => gsap.set(images, { willChange: on ? 'transform' : 'auto' })

  // ── Геометрия ──
  // Сдвиг снимка, чтобы примета встала в центр окна, а края снимка не показались
  function target({ el, stage }, f) {
    const W = el.clientWidth
    const H = el.clientHeight
    const w = stage.offsetWidth
    const h = stage.offsetHeight
    const left = stage.offsetLeft
    const x = gsap.utils.clamp(W - left - w * f.zoom, -left, W / 2 - left - f.x * w * f.zoom)
    const y = gsap.utils.clamp(H - h * f.zoom, 0, H / 2 - f.y * h * f.zoom)
    return {
      image: { x, y, scale: f.zoom },
      frame: {
        left: left + x + (f.fx - f.fw / 2) * w * f.zoom,
        top: y + (f.fy - f.fh / 2) * h * f.zoom,
        width: f.fw * w * f.zoom,
        height: f.fh * h * f.zoom,
      },
    }
  }

  // ── Счётчик ──
  function renderCounter() {
    let i = 0
    found.forEach((key) => {
      if (!FEATURES[key].unseen) squares[i++].classList.add('is-found')
    })
    // Колесо всегда занимает последний квадрат: оно не найдено, а «не видно»
    squares[TOTAL - 1].classList.toggle('is-unseen', found.has('wheel'))
    const text = t.found(i, TOTAL)
    if (counterText.textContent !== text) counterText.textContent = text
    marks.forEach((mark) => {
      const key = mark.dataset.feature
      if (!found.has(key)) return
      mark.setAttribute('aria-label', `${FEATURES[key].label}. ${t.again}`)
    })
    // А7. Кнопка появляется один раз, когда найдены две приметы
    if (i >= 2 && resultButton.hidden) {
      resultButton.hidden = false
      gsap.from(resultButton, { opacity: 0, y: reduced() ? 0 : 12, duration: 0.24, clearProps: 'all' })
    }
  }

  const openMarks = () =>
    marks.forEach((mark) => {
      if (!found.has(mark.dataset.feature)) return
      mark.classList.add(FEATURES[mark.dataset.feature].unseen ? 'is-unseen' : 'is-found')
    })

  // ── А5. Приближение ──
  function zoomIn(mark, instant) {
    const key = mark.dataset.feature
    const f = FEATURES[key]
    const frames = f.unseen ? [] : shots.map((s) => s.frame)
    zoomed = key
    found.add(key)
    stopPulse()
    timeline?.kill()
    gsap.set(resultButton, { clearProps: 'opacity,transform' })
    root.classList.add('is-zoomed')
    marksBox.inert = true
    main.el.classList.add('is-zoomed')
    label.classList.toggle('is-unseen', Boolean(f.unseen))
    labelText.textContent = f.label

    const places = shots.map((shot) => target(shot, f))
    if (f.unseen) gsap.set(dashed, places[0].frame)
    else shots.forEach((shot, i) => gsap.set(shot.frame, places[i].frame))

    timeline = gsap.timeline({ defaults: { duration: 0.2 } })
    const others = [...marks.filter((m) => m !== mark), ...lines]
    if (reduced()) {
      // Без движения: сразу показываем крупный план
      shots.forEach((shot, i) => gsap.set(shot.img, places[i].image))
      timeline
        .set([marks, lines], { autoAlpha: 0 })
        .call(renderCounter)
        .fromTo([f.unseen ? dashed : frames, label], { autoAlpha: 0 }, { autoAlpha: 1, scale: 1 })
    } else {
      const ring = mark.querySelector('.mark__ring')
      timeline
        .to(others, { autoAlpha: 0, duration: 0.12 }, 0)
        .fromTo(ring, { opacity: 0.7, scale: 1 }, { opacity: 0, scale: 1.6, duration: 0.24 }, 0)
        .to(mark, { autoAlpha: 0, duration: 0.12 }, 0.06)
      // Снимки отзываются сразу, без паузы после нажатия
      layers(true)
      shots.forEach((shot, i) =>
        timeline.to(shot.img, { ...places[i].image, duration: 0.4, ease: easeMove }, 0),
      )
      timeline.call(layers, [false], 0.4)
      timeline.fromTo(
        f.unseen ? dashed : frames,
        { autoAlpha: 0, scale: f.unseen ? 1 : 1.25 },
        { autoAlpha: 1, scale: 1, stagger: 0.04 },
        0.32,
      )
      timeline
        .call(renderCounter, null, 0.42)
        .fromTo(label, { autoAlpha: 0, scale: 0.95 }, { autoAlpha: 1, scale: 1 }, 0.42)
      if (instant) timeline.progress(1)
    }

    outButton.hidden = false
    outButton.focus({ preventScroll: true })
  }

  // Назад ко всей фуре: быстрее, чем приближение. Можно прервать на полпути.
  function zoomOut(instant) {
    if (!zoomed) return
    const key = zoomed
    zoomed = null
    const keepFocus = root.contains(document.activeElement)
    timeline?.kill()
    renderCounter()
    main.el.classList.remove('is-zoomed')
    root.classList.remove('is-zoomed')
    if (!reduced()) layers(true)
    timeline = gsap.timeline()
    timeline
      .to([shots.map((s) => s.frame), dashed, label], { autoAlpha: 0, duration: 0.12 }, 0)
      .to(images, { x: 0, y: 0, scale: 1, duration: 0.3, ease: easeMove }, 0)
      .call(layers, [false], 0.3)
      .to([marks, lines], { autoAlpha: 1, duration: 0.2 }, 0.3)
      .call(openMarks, null, 0.35)
      // Отметка снова видна, возвращаем на неё фокус
      .call(() => {
        if (keepFocus) marks.find((m) => m.dataset.feature === key).focus({ preventScroll: true })
      }, null, 0.36)
    if (oneSlot.matches && !resultButton.hidden) {
      timeline.fromTo(resultButton, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.2, clearProps: 'opacity,transform' }, 0.15)
    }
    marksBox.inert = false
    outButton.hidden = true
    if (instant || reduced()) timeline.progress(1)
    else timeline.call(remind, null, 0.5)
  }

  // ── А4. Отметки по очереди подсказывают, что на них можно нажать ──
  // Два круга, меньше пяти секунд, и стоп. После каждой приметы один раз напоминаем об оставшихся.
  let pulse = null
  const wave = (list, options) => {
    const tl = gsap.timeline(options)
    list.forEach((mark, i) =>
      tl.fromTo(
        mark.querySelector('.mark__ring'),
        { opacity: 0.8, scale: 1 },
        { opacity: 0, scale: 1.6, duration: 1.2, immediateRender: false },
        i * 0.3,
      ),
    )
    return tl
  }
  function stopPulse() {
    pulse?.scrollTrigger?.kill()
    pulse?.kill()
    gsap.set('.mark__ring', { opacity: 0 })
  }
  function remind() {
    stopPulse()
    pulse = wave(marks.filter((m) => !found.has(m.dataset.feature)))
  }
  if (!reduced()) {
    pulse = wave(marks, {
      repeat: 1,
      repeatDelay: 0.2,
      scrollTrigger: { trigger: main.el, start: 'top 60%', end: 'bottom 10%', toggleActions: 'play pause resume pause' },
    })
  }

  // ── События ──
  // detail === 0 значит нажатие с клавиатуры: такие действия не анимируем
  marks.forEach((mark) =>
    mark.addEventListener('click', (e) => {
      e.stopPropagation()
      if (!zoomed) zoomIn(mark, e.detail === 0)
    }),
  )
  main.el.addEventListener('click', () => zoomOut())
  outButton.addEventListener('click', (e) => zoomOut(e.detail === 0))
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && zoomed) zoomOut(true)
  })
  resultButton.addEventListener('click', (e) => {
    e.preventDefault()
    onShowResult()
  })

  // При повороте экрана держим примету в центре
  const keepInPlace = () => {
    if (!zoomed) return
    timeline?.progress(1)
    const f = FEATURES[zoomed]
    shots.forEach((shot, i) => {
      const place = target(shot, f)
      gsap.set(shot.img, place.image)
      if (!f.unseen) gsap.set(shot.frame, place.frame)
      else if (i === 0) gsap.set(dashed, place.frame)
    })
  }
  window.addEventListener('resize', keepInPlace)

  // Крупные снимки подгружаем заранее, когда блок уже близко: тогда приближение не мутное
  new IntersectionObserver(
    ([entry], observer) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      shots.forEach(({ stage, img }) => {
        const image = img.querySelector('img')
        const sizes = `${Math.round(stage.offsetWidth * 2.2)}px`
        // Сначала тихо грузим крупную копию и только потом меняем: иначе Safari
        // на время загрузки показывает пустое место
        const big = new Image()
        big.sizes = sizes
        big.srcset = image.srcset
        big.decode().then(() => {
          image.sizes = sizes
        }, () => {})
      })
    },
    { rootMargin: '400px' },
  ).observe(root)
}
