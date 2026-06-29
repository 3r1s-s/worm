export const toast = (() => {
    let container = null;
    let current = null;
    let timer = null;

    function getContainer() {
        if (!container) {
            container = document.createElement('div');
            container.id = 'toast-container';
            document.body.appendChild(container);
        }
        return container;
    }

    function dismiss() {
        clearTimeout(timer);
        if (!current) return;
        const el = current;
        current = null;
        el.classList.remove('open');
        el.addEventListener('transitionend', () => el.remove(), { once: true });
    }

    function show({ text = '', button, closeButton } = {}) {
        if (current) {
            clearTimeout(timer);
            current.remove();
            current = null;
        }

        const el = document.createElement('div');
        el.className = 'md-toast';

        const textEl = document.createElement('span');
        textEl.className = 'md-toast-text';
        textEl.textContent = text;
        el.appendChild(textEl);

        if (button) {
            const btn = document.createElement('button');
            btn.className = 'md-toast-btn';
            btn.innerHTML = `<span>${button.label}</span><md-ripple></md-ripple>`;
            btn.addEventListener('click', () => {
                button.action?.();
                dismiss();
            });
            el.appendChild(btn);
        }

        if (closeButton) {
            const closeBtn = document.createElement('button');
            closeBtn.className = 'md-toast-close-btn';
            closeBtn.innerHTML = '<md-icon name="close"></md-icon><md-ripple></md-ripple>';
            closeBtn.addEventListener('click', dismiss);
            el.appendChild(closeBtn);
        }

        getContainer().appendChild(el);
        current = el;

        requestAnimationFrame(() => {
            requestAnimationFrame(() => el.classList.add('open'));
        });

        timer = setTimeout(dismiss, 4000);
    }

    return { show, dismiss };
})();
