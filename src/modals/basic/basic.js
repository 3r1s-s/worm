import { modals } from "../../components/md-modals.js";

export default function basicModal(params, closeThisModal, modalWrapper) {
    console.log(params);
    const root = modalWrapper || document;
    const closeBtn = root.querySelector ? root.querySelector('#close-modal') : document.getElementById('close-modal');
    const openAnotherBtn = root.querySelector ? root.querySelector('#open-another-modal') : document.getElementById('open-another-modal');
    if (closeBtn) closeBtn.addEventListener('click', closeThisModal);
    if (openAnotherBtn) openAnotherBtn.addEventListener('click', () => {
        modals.open('basic', { message: "Hi" });
    });

    return () => {
        console.log('Closing modal');
    };
}
