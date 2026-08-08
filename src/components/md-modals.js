import { disablePageScroll } from '../main.js';

// close lower modals when another opens does not appear to work

const modalHtml = import.meta.glob('/src/modals/*/*.html', {
    query: '?raw',
    import: 'default',
    eager: true
});

const modalScripts = import.meta.glob('/src/modals/*/*.js');

export const modals = (() => {
    let stack = [];

    const FOCUSABLE = [
        'a[href]',
        'button:not([disabled])',
        'input:not([disabled])',
        'textarea:not([disabled])',
        'select:not([disabled])',
        'md-button:not([disabled])',
        'md-icon-button:not([disabled])',
        '[tabindex]:not([tabindex="-1"])',
    ].join(', ');

    function getFocusable(container) {
        return Array.from(container.querySelectorAll(FOCUSABLE))
            .filter(el => el.offsetParent !== null);
    }

    function focusModal(wrapper) {
        const first = wrapper.querySelector('textarea, input') || getFocusable(wrapper)[0];
        if (first) {
            first.focus();
        } else {
            wrapper.setAttribute('tabindex', '-1');
            wrapper.focus();
        }
    }

    function restoreFocus(entry) {
        try { entry.previousFocus?.focus(); } catch { }
    }

    function getModalOuter() {
        let modalOuter = document.getElementById('modal-outer');
        if (!modalOuter) {
            modalOuter = document.createElement('div');
            modalOuter.id = 'modal-outer';
            document.body.appendChild(modalOuter);
        }
        return modalOuter;
    }

    async function open(modalName, params = {}) {
        const id = crypto.randomUUID();
        const previousFocus = document.activeElement;
        const modalOuter = getModalOuter();

        const modalWrapper = document.createElement('div');
        modalWrapper.className = 'modal-wrapper';
        modalWrapper.id = `modal-${id}`;
        modalWrapper.style.zIndex = 1000 + stack.length;
        modalWrapper.dismissible = params?.dismissible !== false;

        modalWrapper.addEventListener('click', (e) => {
            if (e.target === modalWrapper && modalWrapper.dismissible) {
                closeSpecific(id);
            }
        });

        try {
            const html = modalHtml[`/src/modals/${modalName}/${modalName}.html`];

            if (!html) {
                throw new Error(`Modal "${modalName}" has no HTML.`);
            }

            const loader = modalScripts[`/src/modals/${modalName}/${modalName}.js`];

            const module = loader
                ? await loader()
                : { default: null };

            modalWrapper.innerHTML = html;
            modalOuter.appendChild(modalWrapper);

            let cleanupFn = null;
            if (module.default) {
                const closeThisModal = () => closeSpecific(id);
                cleanupFn = module.default(params, closeThisModal, modalWrapper);
            }
            stack.push({ id, modalName, params, element: modalWrapper, cleanupFn, previousFocus });

            if (stack.length === 1) document.body.style.overflow = 'hidden';

            stack.slice(0, -1).forEach((m) => m.element.classList.remove('open'));

            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    modalWrapper.classList.add('open');
                    focusModal(modalWrapper);
                });
            });

            disablePageScroll(true);
        } catch (err) {
            const msg = err?.message?.toLowerCase() || '';
            const isChunkError = msg.includes('dynamically imported module') ||
                msg.includes('failed to fetch') ||
                msg.includes('importing a module script failed') ||
                msg.includes('loading chunk');

            if (isChunkError) {
                const reloadKey = `modal_chunk_reload_${modalName}`;
                if (!sessionStorage.getItem(reloadKey)) {
                    sessionStorage.setItem(reloadKey, 'true');
                    try {
                        const cleanParams = {};
                        for (const [k, v] of Object.entries(params || {})) {
                            if (typeof v !== 'function' && !(v instanceof HTMLElement)) {
                                cleanParams[k] = v;
                            }
                        }
                        sessionStorage.setItem('pending_modal', JSON.stringify({ modalName, params: cleanParams }));
                    } catch { }
                    window.location.reload();
                    return;
                }
            }

            console.error(`Failed to load modal: ${modalName}`, err);
            modalWrapper.remove();
        }
    }

    function closeLast() {
        if (stack.length === 0) return;

        const topModal = stack.pop();

        if (typeof topModal.cleanupFn === 'function') {
            topModal.cleanupFn();
        }

        topModal.element.classList.remove('open');
        topModal.element.addEventListener('transitionend', (e) => {
            if (e.target === topModal.element) {
                topModal.element.remove();
            }
        });

        if (stack.length > 0) {
            requestAnimationFrame(() => {
                if (stack.length > 0) {
                    stack[stack.length - 1].element.classList.add('open');
                    focusModal(stack[stack.length - 1].element);
                }
            });
        } else {
            document.body.style.overflow = '';
            disablePageScroll(false);
            restoreFocus(topModal);
        }
    }

    function closeSpecific(id) {
        const index = stack.findIndex(m => m.id === id);
        if (index === -1) return;

        const modalToClose = stack[index];

        if (typeof modalToClose.cleanupFn === 'function') {
            modalToClose.cleanupFn();
        }

        const wasOpen = modalToClose.element.classList.contains('open');
        modalToClose.element.classList.remove('open');

        if (wasOpen) {
            modalToClose.element.addEventListener('transitionend', (e) => {
                if (e.target === modalToClose.element) {
                    modalToClose.element.remove();
                }
            });
        } else {
            modalToClose.element.remove();
        }

        stack.splice(index, 1);

        if (stack.length > 0) {
            requestAnimationFrame(() => {
                if (stack.length > 0) {
                    stack[stack.length - 1].element.classList.add('open');
                    focusModal(stack[stack.length - 1].element);
                }
            });
        } else {
            document.body.style.overflow = '';
            disablePageScroll(false);
            restoreFocus(modalToClose);
        }
    }

    async function replaceLast(modalName, params = {}) {
        closeLast();
        await open(modalName, params);
    }

    function closeAll() {
        while (stack.length > 0) {
            closeLast();
        }
    }

    document.addEventListener('keydown', (e) => {
        if (stack.length === 0) return;
        const top = stack[stack.length - 1];

        if (e.key === 'Escape') {
            closeLast();
            return;
        }

        if (e.key === 'Tab') {
            const focusable = getFocusable(top.element);
            if (focusable.length === 0) { e.preventDefault(); return; }

            const first = focusable[0];
            const last = focusable[focusable.length - 1];

            if (e.shiftKey) {
                if (document.activeElement === first || document.activeElement === top.element) {
                    e.preventDefault();
                    last.focus();
                }
            } else {
                if (document.activeElement === last) {
                    e.preventDefault();
                    first.focus();
                }
            }
        }
    });

    return {
        open,
        closeLast,
        replaceLast,
        closeAll
    };
})();
