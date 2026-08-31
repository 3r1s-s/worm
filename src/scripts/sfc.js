const _mountedStyles = new Map();

const sfcFiles = import.meta.glob('/src/pages/**/*.sfc');

function interpolate(template, ctx) {
    return template.replace(/\{(\w+)\}/g, (_, key) =>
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
        const loadModule = sfcFiles[url];

        if (!loadModule) {
            throw new Error(`Unknown SFC: ${url}`);
        }

        const module = await loadModule();

        sfc = {
            scriptModule: module,
            style: module.style ?? null,
            title: module.title ?? null,
            template: module.template ?? '',
            widget: module.widget ?? null,
        };
        _sfcCache.set(url, sfc);
    }

    const { scriptModule, style, title, template, widget } = sfc;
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

    let widgetElements = [];
    if (widget) {
        const widgetArea = document.querySelector('.widget-area');
        if (widgetArea) {
            const temp = document.createElement('div');
            temp.innerHTML = interpolate(widget, ctx);
            while (temp.firstChild) {
                const el = temp.firstChild;
                widgetElements.push(el);
                widgetArea.appendChild(el);
            }
        }
    }

    if (mounted) mounted(container, ctx);

    container.__unmountSFC = () => {
        if (unmount) unmount(container, ctx);
        if (style) removeStyle(style);
        widgetElements.forEach(el => el.remove());
        container.innerHTML = '';
        delete container.__unmountSFC;
    };

    return container.__unmountSFC;
}
