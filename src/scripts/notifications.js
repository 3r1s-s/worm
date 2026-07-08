import { api } from "./api.js";
import { storage } from "./storage.js";
import { getSocket } from "./socket.js";

let _pollingInterval = null;

export function updateBadge(count) {
    document.querySelectorAll('[data-notification-badge]').forEach(el => {
        el.textContent = count > 99 ? '99+' : count;
        el.style.display = count > 0 ? '' : 'none';
    });

    const icon = document.querySelector('link[rel="icon"]');
    if (!icon) return;
    if (count > 0) {
        icon.href = `../../images/active/icon-active-${count}.png`;
    } else {
        icon.href = `../../images/icon-active.png`;
    }
}

export async function fetchCount() {
    if (!storage.get('session')) return;
    try {
        const data = await api('/messages/count');
        updateBadge(data.count ?? 0);
    } catch (err) { console.error(err); }
}

export async function markAllRead() {
    if (!storage.get('session')) return;
    try {
        const data = await api('/messages/unread');
        const ids = (data.unread || []).map(m => m._id);
        if (ids.length > 0) {
            await api('/messages/mark/read', {
                method: 'POST',
                body: JSON.stringify({ messages: ids }),
            });
        }
    } catch (err) { console.error(err); }
    updateBadge(0);
}

// old
export function startPolling(intervalMs = 60_000) {
    fetchCount();
    clearInterval(_pollingInterval);
    _pollingInterval = setInterval(fetchCount, intervalMs);
}

export function stopPolling() {
    clearInterval(_pollingInterval);
    _pollingInterval = null;
}

export function startSocketCount() {
    fetchCount();
    const socket = getSocket();
    if (socket) {
        socket.on('updateMessageCount', (messageCount) => {
            updateBadge(messageCount);
        });
    } else {
        console.warn("Socket not initialized. Falling back to polling.");
        startPolling();
    }
}