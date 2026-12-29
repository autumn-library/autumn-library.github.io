/**
 * Документация для LLM: оглавление llms.txt и кнопки markdown-версии страницы.
 *
 * vitepress-plugin-llms строит оглавление, склеивая сайдбары всех маршрутов
 * подряд. Для людей разделы различаются адресом страницы, а в общем файле
 * одинаковые разделы повторялись бы, продукт нельзя было бы отличить от его API,
 * а индексные страницы разделов потерялись бы.
 */

import type { DefaultTheme, MarkdownRenderer } from 'vitepress'
import { copyOrDownloadAsMarkdownButtons } from 'vitepress-plugin-llms'

const API_ROUTE = '/api/';
const SINGLE_PAGE_ROUTE = '/single-page/';

/** Модуль vitepress-plugin-llms и выражение в нём, вычисляющее имя скачиваемого файла. */
const BUTTONS_MODULE = 'vitepress-plugin-llms/dist/vitepress-components/composables/copy-or-download-as-markdown-buttons.js';
const ENCODED_FILENAME = 'markdownPageURL.split("/").pop() ?? "page.md"';

/**
 * Собирает из сайдбаров всех маршрутов единое оглавление: сначала autumn,
 * затем остальные продукты, затем API.
 *
 * @param repositories имена репозиториев в порядке repositories.json
 */
export function buildLlmsSidebar(sidebar: DefaultTheme.SidebarMulti, repositories: string[]): DefaultTheme.SidebarItem[] {
    const routes = Object.keys(sidebar)
        .filter(route => !route.startsWith(SINGLE_PAGE_ROUTE))
        .sort((a, b) => getRouteOrder(a, repositories) - getRouteOrder(b, repositories));

    const sections = new Map<string, DefaultTheme.SidebarItem>();

    for (const route of routes) {
        const routeSidebar = sidebar[route];
        const items = Array.isArray(routeSidebar) ? routeSidebar : routeSidebar.items;

        for (const item of items) {
            const section = moveIndexPageToItems(item);
            if (route.startsWith(API_ROUTE)) {
                section.text = `API ${section.text}`;
            }

            // Разделы autumn доступны сразу по нескольким маршрутам
            const key = JSON.stringify(section);
            if (!sections.has(key)) sections.set(key, section);
        }
    }

    return [...sections.values()];
}

/** Добавляет под заголовок страницы кнопки для работы с её markdown-версией. */
export function markdownButtons(md: MarkdownRenderer): void {
    const renderWithoutButtons = md.renderer.render;
    md.use(copyOrDownloadAsMarkdownButtons);
    const renderWithButtons = md.renderer.render;

    md.renderer.render = function (tokens, options, env) {
        // У одностраничной документации нет markdown-версии, кнопкам нечего открывать
        const isSinglePage = `/${env?.relativePath}`.startsWith(SINGLE_PAGE_ROUTE);
        const render = isSinglePage ? renderWithoutButtons : renderWithButtons;

        return render.call(this, tokens, options, env);
    };
}

/**
 * Vite-плагин: сохраняет кириллицу в именах файлов, которые скачивает кнопка.
 *
 * vitepress-plugin-llms берёт имя файла из закодированного адреса страницы
 * (`%D0%9A...md`) и не даёт его настроить, поэтому правится код самого плагина.
 */
export function readableDownloadNames() {
    return {
        name: 'readable-download-names',
        transform(code: string, id: string): string | undefined {
            const file = id.replaceAll('\\', '/').split('?')[0];
            if (!file.endsWith(BUTTONS_MODULE)) return;

            if (!code.includes(ENCODED_FILENAME)) {
                throw new Error(
                    'Код vitepress-plugin-llms изменился: проверьте имена скачиваемых файлов с кириллицей ' +
                    'и обновите или удалите readableDownloadNames в llms.ts'
                );
            }

            return code.replace(ENCODED_FILENAME, `decodeURIComponent(${ENCODED_FILENAME})`);
        }
    };
}

function getRouteOrder(route: string, repositories: string[]): number {
    const isApi = route.startsWith(API_ROUTE);
    const name = route.slice(isApi ? API_ROUTE.length : 1).replace(/\/$/, '');

    // Маршруты вне списка (`/`, `/getting-started/`) относятся к самому autumn
    // и получают индекс -1, то есть идут первыми.
    const position = repositories.indexOf(name);

    return isApi ? repositories.length + position : position;
}

/** Плагин не выводит ссылку самого раздела, поэтому она становится его первым пунктом. */
function moveIndexPageToItems({ link, items, ...section }: DefaultTheme.SidebarItem): DefaultTheme.SidebarItem {
    if (!items) return { ...section, link };

    const indexPage = link ? [{ text: section.text, link }] : [];

    return { ...section, items: [...indexPage, ...items.map(moveIndexPageToItems)] };
}
