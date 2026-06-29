export default function shortcutsModal(params, closeThisModal, modalWrapper) {
    modalWrapper.querySelector('#close-modal')?.addEventListener('click', closeThisModal);

    const isMac = /mac/i.test(navigator.platform);
    modalWrapper.querySelectorAll('#mod').forEach(el => {
        el.textContent = isMac ? '⌘' : 'Ctrl';
    });

    return () => {};
}
