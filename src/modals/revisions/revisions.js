import { timeAgo } from "/src/scripts/utils.js";
import { formatPost } from "/src/components/w-post.js";

export default function revisionsModal(params, closeThisModal, modalWrapper) {
    modalWrapper.querySelector('#close-modal')?.addEventListener('click', closeThisModal);

    const list = modalWrapper.querySelector('#revisions-list');
    const revisions = [...(params.revisions || [])].reverse();

    list.innerHTML = revisions.map(rev => `
        <div class="revision-item">
            <div class="revision-meta">
                <span>${timeAgo(rev.time)}</span>
                ${rev.current ? '<span class="revision-badge">Current</span>' : ''}
            </div>
            <div class="revision-content post-content">${formatPost(rev.content || '')}</div>
        </div>
    `).join('') || '<div style="padding: 8px; opacity: 0.6; font-size: 0.9rem;">No revision history.</div>';

    return () => {};
}
