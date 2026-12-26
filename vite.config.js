import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import site from './site.config.js'
import kk from './src/i18n/kk.js'

const langOf = (ctx) => (ctx.path.startsWith('/kk/') ? 'kk' : 'ru')
const pre = (name, handler) => ({ name, transformIndexHtml: { order: 'pre', handler } })

// Казахская страница: та же разметка из index.html, тексты из словаря src/i18n/kk.js.
// Если для русского текста нет перевода или перевод больше не нужен, сборка останавливается.
const translate = () =>
  pre('translate', (html, ctx) => {
    if (langOf(ctx) === 'ru') return html
    const done = []
    let page = readFileSync(new URL('./index.html', import.meta.url), 'utf8')
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/^\s*\/\/.*$/gm, '')
      .replace('<html lang="ru">', '<html lang="kk">')
      .replace(/(\s*)(<link rel="preload" href="\/src\/fonts\/inter-)cyrillic([^>]*>)/, '$&$1$2kazakh$3')
    const unused = []
    // Сначала длинные строки, чтобы короткие не заменили их часть
    for (const ru of Object.keys(kk).sort((a, b) => b.length - a.length)) {
      const text = ru.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      const before = page
      page = page.replace(new RegExp(`(>\\s*|")${text}(?=\\s*<|")`, 'g'), (_, start) => `${start}\u0001${done.push(kk[ru]) - 1}\u0001`)
      if (page === before) unused.push(ru)
    }
    const missing = page.match(/[^<>"\n]*[а-яё][^<>"\n]*/gi)
    if (missing) throw new Error(`Нет перевода в src/i18n/kk.js:\n${missing.map((s) => s.trim()).join('\n')}`)
    if (unused.length) throw new Error(`Этих текстов больше нет в index.html, проверьте src/i18n/kk.js:\n${unused.join('\n')}`)
    return page.replace(/\u0001(\d+)\u0001/g, (_, i) => done[i])
  })

// Подставляет {{phone}} и другие значения из site.config.js прямо в HTML,
// чтобы ссылки работали даже без JavaScript. Там же рисует квадраты штрафов.
const siteValues = () =>
  pre('site-values', (html, ctx) => {
    const values = site[langOf(ctx)]
    return html
      .replace(/\{\{(\w+)\}\}/g, (_, key) => {
        if (!(key in values)) throw new Error(`В site.config.js нет значения «${key}»`)
        return values[key].replaceAll('&', '&amp;')
      })
      .replace(/(data-squares="(\d+)"[^>]*>)/g, (_, tag, n) => tag + '<i></i>'.repeat(Number(n)))
  })

// Неразрывные пробелы: короткие слова не повисают в конце строки, числа не рвутся.
const nbsp = '\u00a0'
const typograph = () =>
  pre('typograph', (html, ctx) => {
    const [head, body] = html.split(/(?=<body)/)
    // В русском короткий предлог держится за следующее слово, в казахском частица — за предыдущее
    const short =
      langOf(ctx) === 'kk'
        ? (text) => text.replace(/(\S) (?=(?:[мбп][ае]|[дт][ае])(?![а-яёәғқңөұүһі]))/gi, `$1${nbsp}`).replace(/(\d) (?=[а-яәғқңөұүһі])/gi, `$1${nbsp}`)
        : (text) => text.replace(/(?<![а-яё-])([а-яё]{1,2}) (?=\S)/gi, `$1${nbsp}`)
    return (
      head +
      body.replace(/>[^<]+</g, (text) =>
        short(text)
          .replace(/(\d) (?=\d{3}(?!\d)|₸)/g, `$1${nbsp}`)
          .replace(/(\S) —/g, `$1${nbsp}—`),
      )
    )
  })

export default defineConfig({
  base: './', // сайт откроется и в корне домена, и во вложенной папке
  plugins: [translate(), siteValues(), typograph()],
  build: {
    target: ['es2020', 'safari14'],
    assetsInlineLimit: 0,
    rolldownOptions: { input: ['index.html', 'kk/index.html'] },
  },
})
