import { sanitize } from "./utils.js";

const _mountedStyles = new Map();

function parse(raw) {
    const scriptRegex = /<script(?![^>]*\bsrc\b)[^>]*>([\s\S]*?)<\/script>/i;
    const styleRegex = /<style[^>]*>([\s\S]*?)<\/style>/i;
    const titleRegex = /<title[^>]*>([\s\S]*?)<\/title>/i;

    const scriptMatch = raw.match(scriptRegex);
    const styleMatch = raw.match(styleRegex);
    const titleMatch = raw.match(titleRegex);

    const template = raw
        .replace(/<script[^>]*>[\s\S]*?<\/script>/ig, '')
        .replace(/<style[^>]*>[\s\S]*?<\/style>/ig, '')
        .trim();

    return {
        script: scriptMatch?.[1]?.trim() ?? null,
        style: styleMatch?.[1]?.trim() ?? null,
        title: titleMatch?.[1]?.trim() ?? null,
        template,
    };
}

function interpolate(template, ctx) {
    return template.replace(/\{(\w+)\}/g, (_, key) =>
        // removing sanitize to see if it make my life easier
        // key in ctx ? sanitize(String(ctx[key])) : `{${key}}`
        key in ctx ? String(ctx[key]) : `{${key}}`
    );
}

function injectStyle(css) {
    if (_mountedStyles.has(css)) {
        const info = _mountedStyles.get(css);
        info.count++;
        return;
    }

    const el = document.createElement('style');
    el.textContent = css;
    document.head.appendChild(el);
    _mountedStyles.set(css, { count: 1, el });
}

function removeStyle(css) {
    const info = _mountedStyles.get(css);
    if (!info) return;
    info.count--;
    if (info.count <= 0) {
        info.el.remove();
        _mountedStyles.delete(css);
    }
}

const _sfcCache = new Map();

export async function loadSFC(url, container, params = {}) {
    let sfc = _sfcCache.get(url);

    if (!sfc) {
        const res = await fetch(url);
        if (!res.ok) throw new Error('404');

        const raw = await res.text();
        if (raw.trim().toLowerCase().startsWith('<!doctype')) throw new Error('404');

        const { script, style, title, template } = parse(raw);
        let scriptModule = null;

        if (script) {
            const processedScript = script.replace(
                /from\s+(['"])(\/src\/[\s\S]*?)\1/g,
                (match, quote, path) => `from ${quote}${location.origin}${path}${quote}`
            );

            const blob = new Blob([processedScript], { type: 'text/javascript' });
            const blobUrl = URL.createObjectURL(blob);

            try {
                scriptModule = await import(/* @vite-ignore */ blobUrl);
            } finally {
                URL.revokeObjectURL(blobUrl);
            }
        }

        sfc = { scriptModule, style, title, template };
        _sfcCache.set(url, sfc);
    }

    const { scriptModule, style, title, template } = sfc;
    const ctx = { ...params };
    let mounted = null;
    let unmount = null;

    if (scriptModule) {
        if (typeof scriptModule.setup === 'function') await scriptModule.setup(ctx);
        if (typeof scriptModule.mounted === 'function') mounted = scriptModule.mounted;
        if (typeof scriptModule.unmount === 'function') unmount = scriptModule.unmount;
    }

    if (container.__unmountSFC) {
        container.__unmountSFC();
    }

    if (style) injectStyle(style);

    container.innerHTML = interpolate(template, ctx);
    if (title) document.title = interpolate(title, ctx);

    if (mounted) mounted(container, ctx);

    container.__unmountSFC = () => {
        if (unmount) unmount(container, ctx);
        if (style) removeStyle(style);
        container.innerHTML = '';
        delete container.__unmountSFC;
    };

    return container.__unmountSFC;
}
