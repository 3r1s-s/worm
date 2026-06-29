import { modals } from "../../components/md-modals.js";

export default function reportModal(params, closeThisModal, modalWrapper) {
    const root = modalWrapper || document;

    const title = root.querySelector('#alert-title');
    if (params.type === 'post') {
        title.innerText = 'Report post';
    } else if (params.type === 'comment') {
        title.innerText = 'Report comment';
    } else {
        title.innerText = 'Report';
    }

    const okBtn = root.querySelector('#alert-ok');
    okBtn.addEventListener('click', () => {
        //report
    });

    const cancelBtn = root.querySelector('#alert-cancel');
    cancelBtn.addEventListener('click', closeThisModal);

    return () => {
    };
}