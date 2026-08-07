// have subpages work recursively
// subpages not exclusive to settings

import { loadSFC } from './sfc.js';
import { storage } from './storage.js';

const BASE_PATH = '';

export const router = globalThis.__wormRouter ??= (() => {
    const routes = [];

    function add(path, renderFn) {
        const paramNames = [];
        const regexPath = path
            .replace(/:([^/]+)/g, (_, key) => {
                paramNames.push(key);
                return '([^/]+)';
            })
            .replace(/\/\*/g, () => {
                paramNames.push('subpage');
                return '(?:/(.*))?';
            })
            .replace(/\//g, '\\/');

        const regex = new RegExp(`^${BASE_PATH}${regexPath}$`);
        routes.push({ regex, paramNames, renderFn });
    }

    function match(path) {
        for (const { regex, paramNames, renderFn } of routes) {
            const match = path.match(regex);
            if (match) {
                const params = {};
                paramNames.forEach((name, i) => {
                    params[name] = match[i + 1] ? decodeURIComponent(match[i + 1]) : '';
                });
                return { renderFn, params };
            }
        }
        return null;
    }

    function navigate(path, push = true) {
        const url = new URL(path, window.location.href);
        const pathname = url.pathname;
        const fullPath = pathname + url.search;

        // fix hashs later
        // if (pathname === window.location.pathname) {
        //     if (push) history.pushState({}, '', fullPath);
        //     _scrollToHash(url.hash);
        //     return;
        // }

        const result = match(pathname);

        if (result) {
            url.searchParams.forEach((value, key) => {
                result.params[key] = value;
            });

            if (push) history.pushState({}, '', fullPath);

            if (typeof result.renderFn === 'string') {
                loadPage(result.renderFn, result.params);
            } else {
                result.renderFn(result.params);
            }

            window.dispatchEvent(new CustomEvent('route-changed', { detail: { path: fullPath } }));

            if (url.hash) {
                _scrollToHash(url.hash);
            } else {
                const main = document.getElementById("main");
                if (main) main.scrollTo(0, 0);
            }
        } else if (notFoundHandler) {
            if (push) history.pushState({}, '', fullPath);
            notFoundHandler();
        } else {
            console.warn(`No route found for ${pathname}`);
        }
    }

    function _scrollToHash(hash) {
        if (!hash) return;
        try {
            const getElement = () => {
                if (!hash.startsWith('#')) return null;
                const id = hash.slice(1);
                let el = document.getElementById(id) || document.getElementsByName(id)[0];
                if (!el) {
                    el = document.getElementById(`wallcomment-${id}`) ||
                        document.getElementById(`comments-${id}`);
                }
                return el;
            };

            let element = getElement();
            if (element) {
                element.scrollIntoView({ behavior: 'smooth' });
                return;
            }

            const observer = new MutationObserver((mutations, obs) => {
                element = getElement();
                if (element) {
                    element.scrollIntoView({ behavior: 'smooth' });
                    obs.disconnect();
                }
            });

            observer.observe(document.body, {
                childList: true,
                subtree: true
            });

            setTimeout(() => {
                observer.disconnect();
            }, 5000);

        } catch (e) {
            console.warn('Invalid hash:', e);
        }
    }

    let notFoundHandler = null;

    function setNotFound(fn) {
        notFoundHandler = fn;
    }

    function back() {
        history.back();
    }

    function forward() {
        history.forward();
    }

    function location() {
        const path = window.location.pathname.replace(BASE_PATH, '') || '/';
        return path + window.location.search + window.location.hash;
    }

    window.addEventListener('popstate', () => {
        const path = window.location.pathname + window.location.search + window.location.hash;
        navigate(path, false);
    });

    window.addEventListener('click', (event) => {
        if (event.button !== 0) return;
        if (event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) return;

        const link = event.composedPath().find(el => el.tagName === 'A');
        if (!link) return;

        if (link.hasAttribute('download') || link.getAttribute('target') === '_blank') return;

        const href = link.getAttribute('href');
        if (!href) return;

        const url = new URL(href, window.location.href);
        const isExternal = url.origin !== window.location.origin;
        if (isExternal) return;

        event.preventDefault();

        if (href.startsWith('#')) {
            history.pushState({}, '', href);
            // does not work
            // _scrollToHash(href);
            return;
        }

        navigate(href);
    });

    return { add, navigate, back, forward, location, setNotFound };
})();

export async function loadPage(pageName, params = {}) {
    const container = document.getElementById("main");
    const progressbar = document.getElementById("page-loading-progressbar");

    const authRequired = ['settings', 'notifications'];
    if (authRequired.includes(pageName) && !storage.get('session')) {
        const currentPath = window.location.pathname + window.location.search + window.location.hash;
        router.navigate(`/login?redirect=${encodeURIComponent(currentPath)}`);
        return;
    }

    let loadingTimeout = setTimeout(() => {
        container.classList.add('loading');
        progressbar.classList.add('loading');
        progressbar.value = 100;
        progressbar.intermediate = true;
    }, 150);

    try {

        const path = `/src/pages/${pageName}/${pageName}.sfc`;

        await loadSFC(path, container, params);

        if (!window.location.hash) container.scrollTo(0, 0);

        clearTimeout(loadingTimeout);
        container.classList.remove('loading');
        progressbar.classList.remove('loading');
        progressbar.value = 0;
        setTimeout(() => { progressbar.intermediate = false; }, 500);

    } catch (err) {
        clearTimeout(loadingTimeout);
        container.classList.remove('loading');
        progressbar.classList.remove('loading');
        progressbar.value = 0;
        setTimeout(() => { progressbar.intermediate = false; }, 500);

        const msg = err?.message?.toLowerCase() || '';
        const isChunkError = msg.includes('dynamically imported module') ||
            msg.includes('failed to fetch') ||
            msg.includes('importing a module script failed');

        if (isChunkError) {
            const reloadKey = `chunk_reload_${pageName}`;
            if (!sessionStorage.getItem(reloadKey)) {
                sessionStorage.setItem(reloadKey, 'true');
                window.location.reload();
                return;
            }
        }

        console.error(`Failed to load page: ${pageName}`, err);
    }
}
