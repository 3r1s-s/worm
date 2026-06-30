import { modals } from "../../components/md-modals.js";
import { toast } from "../../components/md-toast.js";
import { api } from "../../scripts/api.js";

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
    const messageField = root.querySelector('#report-message');

    okBtn.addEventListener('click', async () => {
        const reason = messageField?.value?.trim() || '';

        if (!params.id) {
            toast.show({ text: 'Could not report this item.' });
            return;
        }

        if (params.type === 'comment') {
            toast.show({ text: 'Comment reports are not supported yet.' });
            return;
        }

        okBtn.disabled = true;

        try {
            await api(`/posts/${encodeURIComponent(params.id)}/report`, {
                method: 'POST',
                body: JSON.stringify({
                    type: 'none',
                    reason,
                }),
            });
            toast.show({ text: 'Report sent.' });
            closeThisModal();
        } catch (err) {
            console.error('Failed to report:', err);
            toast.show({ text: err.message || 'Failed to send report.' });
            okBtn.disabled = false;
        }
    });

    const cancelBtn = root.querySelector('#alert-cancel');
    cancelBtn.addEventListener('click', closeThisModal);

    return () => {
    };
}
