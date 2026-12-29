import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

import { createMarkdownRenderer } from 'vitepress'

import { buildLlmsSidebar, markdownButtons } from '../llms.ts'

function section(text: string, link: string = '') {
    return { text, link, collapsed: false, items: [{ text: 'Страница', link: `/${text}/page.md` }] }
}

function titles(sidebar: { text?: string }[]) {
    return sidebar.map(item => item.text)
}

describe('markdownButtons', () => {

    async function render(relativePath: string) {
        const md = await createMarkdownRenderer('docs', { config: markdownButtons })
        return md.renderAsync('# Заголовок\n\nТекст\n', { relativePath })
    }

    it('добавляет кнопки сразу под заголовок страницы', async () => {
        assert.match(await render('extends/usage.md'), /<\/h1>\s*<CopyOrDownloadAsMarkdownButtons \/>\s*<p>Текст/)
    })

    it('не добавляет кнопки на одностраничную документацию: у неё нет markdown-версии', async () => {
        const html = await render('single-page/api/extends.md')

        assert.match(html, /<h1/)
        assert.doesNotMatch(html, /CopyOrDownloadAsMarkdownButtons/)
    })

})

describe('buildLlmsSidebar', () => {

    it('исключает одностраничную документацию', () => {
        const sidebar = buildLlmsSidebar({
            '/single-page/extends': [section('single')],
            '/single-page/api/extends': [section('single-api')],
            '/extends/': [section('extends')],
        }, ['extends'])

        assert.deepEqual(titles(sidebar), ['extends'])
    })

    it('не повторяет разделы, доступные по нескольким маршрутам', () => {
        const sidebar = buildLlmsSidebar({
            '/getting-started/': [section('Начало работы')],
            '/framework-elements/': [section('Начало работы')],
            '/': [section('Начало работы')],
        }, ['autumn'])

        assert.deepEqual(titles(sidebar), ['Начало работы'])
    })

    it('отличает раздел API от раздела продукта', () => {
        const sidebar = buildLlmsSidebar({
            '/extends/': [section('extends')],
            '/api/extends/': [section('extends')],
        }, ['extends'])

        assert.deepEqual(titles(sidebar), ['extends', 'API extends'])
    })

    it('ставит autumn первым, затем продукты и API в порядке repositories.json', () => {
        const sidebar = buildLlmsSidebar({
            '/api/autumn-cli/': [section('autumn-cli')],
            '/autumn-cli/': [section('autumn-cli')],
            '/api/autumn/': [section('autumn')],
            '/api/winow/': [section('winow')],
            '/winow/': [section('winow')],
            '/': [section('Начало работы')],
        }, ['autumn', 'winow', 'autumn-cli'])

        assert.deepEqual(titles(sidebar), [
            'Начало работы', 'winow', 'autumn-cli', 'API autumn', 'API winow', 'API autumn-cli'
        ])
    })

    it('добавляет индексную страницу раздела первым пунктом', () => {
        const [extendsSection] = buildLlmsSidebar({
            '/extends/': [section('extends', '/extends/index.md')],
        }, ['extends'])

        assert.deepEqual(extendsSection.items, [
            { text: 'extends', link: '/extends/index.md' },
            { text: 'Страница', link: '/extends/page.md' },
        ])
    })

    it('добавляет индексную страницу раздела без других страниц', () => {
        const [winow] = buildLlmsSidebar({
            '/winow/': [{ text: 'winow', link: '/winow/index.md', items: [] }],
        }, ['winow'])

        assert.deepEqual(winow.items, [{ text: 'winow', link: '/winow/index.md' }])
    })

    it('добавляет индексные страницы вложенных разделов', () => {
        const [runner] = buildLlmsSidebar({
            '/runner/': [{ text: 'runner', items: [section('migration', '/runner/migration/index.md')] }],
        }, ['runner'])

        assert.deepEqual(runner.items?.[0].items?.[0], { text: 'migration', link: '/runner/migration/index.md' })
    })

    it('не оставляет пустых ссылок у разделов', () => {
        const [extendsSection] = buildLlmsSidebar({ '/extends/': [section('extends')] }, ['extends'])

        assert.equal(extendsSection.link, undefined)
    })

    it('не меняет исходный сайдбар', () => {
        const source = { '/api/extends/': [section('extends', '/api/extends/index.md')] }
        const before = structuredClone(source)

        buildLlmsSidebar(source, ['extends'])

        assert.deepEqual(source, before)
    })

})
