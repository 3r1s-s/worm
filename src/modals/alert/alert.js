export default function alertModal(params, closeThisModal, modalWrapper) {
    const root = modalWrapper || document;

    const title = root.querySelector('#alert-title');
    if (title) title.innerText = params.title || '';

    const message = root.querySelector('#alert-message');
    if (message) {
        if (params.html) {
            message.innerHTML = params.html;
        } else {
            message.innerText = params.message || '';
        }
    }

    const cancelBtn = root.querySelector('#alert-cancel');
    if (cancelBtn && params.cancel) {
        cancelBtn.textContent = params.cancel;
        cancelBtn.style.display = '';
        cancelBtn.addEventListener('click', closeThisModal);
    }

    const secondaryBtn = root.querySelector('#alert-secondary');
    if (secondaryBtn && params.secondaryLabel) {
        secondaryBtn.textContent = params.secondaryLabel;
        secondaryBtn.style.display = '';
        secondaryBtn.addEventListener('click', () => {
            closeThisModal();
            params.onSecondary?.();
        });
    }

    const okBtn = root.querySelector('#alert-ok');
    if (okBtn) {
        if (params.okLabel) okBtn.textContent = params.okLabel;
        okBtn.addEventListener('click', () => {
            closeThisModal();
            params.onConfirm?.();
        });
    }

    return () => {};
}
