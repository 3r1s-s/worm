import { storage } from "/src/scripts/storage.js";
import { timeAgo, sanitize } from "/src/scripts/utils.js";

export default function draftsModal(params, closeThisModal, modalWrapper) {
    modalWrapper.querySelector('#close-modal')?.addEventListener('click', closeThisModal);

    const list = modalWrapper.querySelector('#drafts-list');
    let drafts = [...(params.drafts || [])];

    function render() {
        drafts.sort((a, b) => b.updatedAt - a.updatedAt);

        list.innerHTML = drafts.map(draft => `
            <div class="draft-item" data-id="${draft.id}">
                <div class="draft-meta">
                    <span>${timeAgo(draft.updatedAt)}</span>
                    <button class="draft-delete" data-delete="${draft.id}">
                        <md-icon name="delete" width="16px" height="16px"></md-icon>
                    </button>
                </div>
                <div class="draft-content">${sanitize(draft.text || '') || '<span>No text</span>'}${draft.images?.length ? ` <span>(${draft.images.length} image${draft.images.length > 1 ? 's' : ''})</span>` : ''}</div>
            </div>
        `).join('') || '<div class="draft-empty">No drafts saved.</div>';

        list.querySelectorAll('.draft-item').forEach(el => {
            el.addEventListener('click', (e) => {
                if (e.target.closest('[data-delete]')) return;
                const draft = drafts.find(d => d.id === el.dataset.id);
                if (draft) {
                    params.onSelect?.(draft);
                    closeThisModal();
                }
            });
        });

        list.querySelectorAll('[data-delete]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const id = btn.dataset.delete;
                storage.drafts.delete(id);
                drafts = drafts.filter(d => d.id !== id);
                render();
            });
        });
    }

    render();

    return () => { };
}
