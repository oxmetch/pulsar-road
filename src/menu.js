// Меню на телефоне и планшете. <dialog> сам держит фокус внутри и закрывается по Esc.
export function initMenu() {
  const menu = document.querySelector('.menu')
  const openButton = document.querySelector('.menu-open')
  const closeButton = menu.querySelector('.menu-close')
  if (!menu.showModal) return

  const desktop = window.matchMedia('(min-width: 992px)')
  let timer

  function open(instant) {
    clearTimeout(timer)
    menu.classList.toggle('is-instant', instant)
    menu.showModal()
    document.documentElement.style.overflow = 'hidden'
    menu.getBoundingClientRect() // чтобы переход начался с закрытого состояния
    menu.classList.add('is-open')
  }

  function close(instant) {
    menu.classList.toggle('is-instant', instant)
    menu.classList.remove('is-open')
    document.documentElement.style.overflow = ''
    clearTimeout(timer)
    if (instant) menu.close()
    else timer = setTimeout(() => menu.close(), 150)
  }

  openButton.addEventListener('click', (e) => open(e.detail === 0))
  closeButton.addEventListener('click', (e) => close(e.detail === 0))
  menu.addEventListener('cancel', (e) => {
    e.preventDefault()
    close(true)
  })
  menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => close(true)))
  desktop.addEventListener('change', () => menu.open && close(true))
}
