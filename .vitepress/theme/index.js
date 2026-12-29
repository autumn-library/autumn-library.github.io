// https://vitepress.dev/guide/custom-theme
import { h } from 'vue'
import DefaultTheme from 'vitepress/theme'
import CopyOrDownloadAsMarkdownButtons from 'vitepress-plugin-llms/vitepress-components/CopyOrDownloadAsMarkdownButtons.vue'
import './style.css'

/** @type {import('vitepress').Theme} */
export default {
  extends: DefaultTheme,
  Layout: () => {


    return h(DefaultTheme.Layout, null, {
      
    })
  },
  enhanceApp({ app, router, siteData }) {
    // Плагин не передаёт showDownload, а Vue приводит отсутствующий boolean-проп к false,
    // поэтому без явного значения кнопка скачивания не отображается.
    app.component('CopyOrDownloadAsMarkdownButtons', () => h(CopyOrDownloadAsMarkdownButtons, { showDownload: true }))
  }
}
