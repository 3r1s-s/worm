import { sanitize } from "./utils.js";
import { cacheUser } from "./api.js";

export function listItems(data, keys = ['posts', 'comments', 'users', 'results']) {
    if (Array.isArray(data)) return data;
    if (!data || typeof data !== 'object') return [];

    for (const key of keys) {
        if (Array.isArray(data[key])) return data[key];
    }

    if (data.data && typeof data.data === 'object') {
        return listItems(data.data, keys);
    }

    return [];
}

export function listIsLastPage(data) {
    if (!data || typeof data !== 'object') return false;
    if (typeof data.last === 'boolean') return data.last;
    if (data.data && typeof data.data === 'object') return listIsLastPage(data.data);
    return false;
}

export function userRow(user) {
    const name = sanitize(user?.name || user?.username || '');
    const bio = user?.bio || '';
    cacheUser(name, user);

    return `
        <a class="user-row" href="/@${name}">
            <div class="user-row-pfp">
                <img src="https://api.wasteof.money/users/${name}/picture" class="pfp" alt="">
            </div>
            <div class="user-row-info">
                <div class="user-row-name">@${name}</div>
                <div class="user-row-bio">${bio}</div>
            </div>
            <div class="user-row-banner">
                <img src="https://api.wasteof.money/users/${name}/banner?optimized=true" class="banner" alt="">
            </div>
            <md-ripple></md-ripple>
        </a>
    `;
}

export function createLoadMoreButton(label = 'Load more') {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'post unfocused load-more-post';
    button.dataset.label = label;
    button.style.display = 'none';
    button.innerHTML = `
        <span class="load-more-label">${label}</span>
        <md-ripple></md-ripple>
    `;
    return button;
}

export function setLoadMoreLoading(button, loading) {
    if (!button) return;

    button.disabled = loading;
    button.classList.toggle('loading', loading);
    button.innerHTML = loading
        ? '<md-loader></md-loader>'
        : `<span class="load-more-label">${button.dataset.label || 'Load more'}</span><md-ripple></md-ripple>`;
}

export function findUserInList(users, username) {
    const target = String(username || '').toLowerCase();
    if (!target) return false;

    return users.some(user => {
        const name = typeof user === 'string'
            ? user
            : user?.name || user?.username;
        return String(name || '').toLowerCase() === target;
    });
}
