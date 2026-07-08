export default function promptModal(params, closeThisModal, modalWrapper) {
    const root = modalWrapper;

    const specialBtn = root.querySelector('#prompt-special');

    if (specialBtn) {
        if (params.specialLabel) {
            specialBtn.textContent = params.specialLabel;
            specialBtn.style.display = '';
            specialBtn.onclick = () => {
                closeThisModal();
                params.onSpecial?.();
            };
        } else {
            specialBtn.style.display = 'none';
        }
    }

    const title = root.querySelector('#prompt-title');
    if (title && params.title) title.textContent = params.title;

    const input = root.querySelector('#prompt-input');
    if (input) {
        if (params.placeholder) input.placeholder = params.placeholder;
        requestAnimationFrame(() => input.focus());
    }

    const cancelBtn = root.querySelector('#prompt-cancel');
    cancelBtn?.addEventListener('click', () => {
        params.onCancel?.();
        closeThisModal();
    });

    const confirmBtn = root.querySelector('#prompt-confirm');
    if (params.confirmLabel) confirmBtn.textContent = params.confirmLabel;

    function confirm() {
        const value = input?.value?.trim();
        if (!value) return;
        params.onConfirm?.(value);
        closeThisModal();
    }

    confirmBtn?.addEventListener('click', confirm);
    input?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); confirm(); }
    });

    return () => { };
}
