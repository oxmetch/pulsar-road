import { defineConfig } from 'vite'
import site from './site.config.js'

// Подставляет {{phone}} и другие значения из site.config.js прямо в HTML,
// чтобы ссылки работали даже без JavaScript. Там же рисует квадраты штрафов.
const siteValues = () => ({
  name: 'site-values',
  transformIndexHtml: {
    order: 'pre',
    handler: (html) =>
      html.replace(/\{\{(\w+)\}\}/g, (_, key) => {
        if (!(key in site)) throw new Error(`В site.config.js нет значения «${key}»`)
        return site[key].replaceAll('&', '&amp;')
      }).replace(/(data-squares="(\d+)"[^>]*>)/g, (_, tag, n) => tag + '<i></i>'.repeat(Number(n))),
  },
})

// Неразрывные пробелы: короткие слова не повисают в конце строки, числа не рвутся.
const nbsp = '\u00a0'
const typograph = () => ({
  name: 'typograph',
  transformIndexHtml: {
    order: 'pre',
    handler: (html) => {
      const [head, body] = html.split(/(?=<body)/)
      return (
        head +
        body.replace(/>[^<]+</g, (text) =>
          text
            .replace(/(?<![а-яё-])([а-яё]{1,2}) (?=\S)/gi, `$1${nbsp}`)
            .replace(/(\d) (?=\d{3}(?!\d)|₸)/g, `$1${nbsp}`)
            .replace(/(\S) —/g, `$1${nbsp}—`),
        )
      )
    },
  },
})

export default defineConfig({
  base: './', // сайт откроется и в корне домена, и во вложенной папке
  plugins: [siteValues(), typograph()],
  build: { target: ['es2020', 'safari14'], assetsInlineLimit: 0 },
})
