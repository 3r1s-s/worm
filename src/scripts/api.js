import { storage } from "./storage.js";
import { haptic } from "./haptics.js";
import { modals } from "../components/md-modals.js";
import { router } from "./router.js";
import { activateAccount, clearActiveSession, removeAccount, saveAccount } from "./accounts.js";

export const postCache = {}; // { id: { data: {...}, comments: [...] } }
export const loveCache = {}; // { id: true/false }
export const usersList = {}; // { username: "", id: "" , ... }

export const manageCache = (() => {
    return {
        add(id, data) {
            if (!postCache[id]) {
                postCache[id] = { data, comments: [] };
            } else {
                postCache[id].data = data;
            }
        },
        get(id) {
            return postCache[id] || null;
        },
        love(id, state) {
            if (state !== undefined) {
                loveCache[id] = state;
            }
            return loveCache[id];
        },
        comment(id, comment) {
            if (!postCache[id]) {
                postCache[id] = { data: null, comments: [] };
            }
            postCache[id].comments.push(comment);
        },
        getComments(id) {
            return postCache[id]?.comments || [];
        },
        clear() {
            Object.keys(postCache).forEach(key => delete postCache[key]);
            Object.keys(loveCache).forEach(key => delete loveCache[key]);
        }
    };
})();

export function apiSWR(endpoint, options = {}, onUpdate, onError) {
    let cancelled = false;
    api(endpoint, options)
        .then(data => { if (!cancelled) onUpdate(data); })
        .catch(err => { if (!cancelled) onError?.(err); });
    return () => { cancelled = true; };
}

export async function authenticate(user, pass) {
    const username = user.toLowerCase();
    const res = await fetch('https://api.wasteof.money/session', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            username,
            password: pass
        })
    });
    const data = await res.json();
    if (data.token) {
        return { username, token: data.token };
    } else if (data.error) {
        throw new Error(data.error);
    }

    throw new Error("Login failed.");
}

export async function login(user, pass) {
    const account = await authenticate(user, pass);

    console.log("Logged in!");
    saveAccount(account.username, account.token);
    activateAccount(account.username);

    setTimeout(() => {
        const params = new URLSearchParams(window.location.search);
        const redirect = params.get('redirect') || '/';
        router.navigate(redirect);
        window.location.reload();
    }, 200);
    return true;
}

export async function logout() {
    const username = storage.get('user');

    if (username) {
        await removeAccount(username);
        return;
    }

    clearActiveSession();

    setTimeout(() => {
        router.navigate('/login');
        window.location.reload();
    }, 200);
}

export async function api(endpoint, options = {}, url = 'https://api.wasteof.money') {
    const token = storage.get('token');
    const headers = {
        'Content-Type': 'application/json',
        ...options.headers,
    };

    if (token) {
        headers['Authorization'] = token;
    }

    const response = await fetch(`${url}${endpoint}`, { ...options, headers });
    const data = await response.json();

    if (!response.ok || data.error) {
        throw new Error(data.error || `API Error: ${response.status}`);
    }

    return data;
}

export async function check() {
    return await api('/').catch(() => { });
}

export async function lovePost(id) {
    if (!storage.get('session')) {
        modals.open('alert', {
            title: 'Sign in required',
            message: 'You need to be signed in to love posts.',
            okLabel: 'Log In',
            cancel: 'Cancel',
            onConfirm: () => {
                const currentPath = window.location.pathname + window.location.search + window.location.hash;
                router.navigate(`/login?redirect=${encodeURIComponent(currentPath)}`);
            }
        });
        return;
    }

    const loved = !(loveCache[id] ?? false);
    loveCache[id] = loved;

    document.querySelectorAll(`.post-loves[data-id="${id}"]`).forEach(el => {
        el.classList.toggle('loved', loved);
        const countEl = el.querySelector('.count');
        if (countEl) countEl.textContent = Number(countEl.textContent) + (loved ? 1 : -1);
    });

    haptic();

    api(`/posts/${id}/loves`, { method: 'POST' }).catch(() => {
        loveCache[id] = !loved;
        document.querySelectorAll(`.post-loves[data-id="${id}"]`).forEach(el => {
            el.classList.toggle('loved', !loved);
            const countEl = el.querySelector('.count');
            if (countEl) countEl.textContent = Number(countEl.textContent) + (loved ? -1 : 1);
        });
    });
}

const _lovePromises = {};

export async function checkLoveState(id) {
    if (!storage.get('session')) return;
    if (loveCache[id] !== undefined) return;

    if (_lovePromises[id]) {
        await _lovePromises[id];
        return;
    }

    _lovePromises[id] = (async () => {
        const username = storage.get('user');
        const loved = await api(`/posts/${id}/loves/${username}`);
        loveCache[id] = loved;

        if (loved) {
            document.querySelectorAll(`.post-loves[data-id="${id}"]`).forEach(el => {
                el.classList.add('loved');
            });
        }
    })();
    await _lovePromises[id];
    delete _lovePromises[id];
}

export function cacheUser(username, data) {
    if (!username) return;
    const lowerName = username.toLowerCase();

    if (typeof data === 'string') {
        usersList[lowerName] = { ...usersList[lowerName], id: data };
    } else {
        usersList[lowerName] = { ...usersList[lowerName], ...data };
    }
}

const _userPromises = {};

export async function getUser(username) {
    if (!username) return null;
    const lowerName = username.toLowerCase();

    if (usersList[lowerName] && usersList[lowerName].id) {
        return usersList[lowerName];
    }

    if (_userPromises[lowerName]) {
        return await _userPromises[lowerName];
    }

    _userPromises[lowerName] = (async () => {
        try {
            const data = await api(`/users/${lowerName}`);
            cacheUser(lowerName, data);
            return usersList[lowerName];
        } catch (err) {
            console.error(`Failed to fetch user: ${lowerName}`, err);
            return null;
        } finally {
            delete _userPromises[lowerName];
        }
    })();

    return await _userPromises[lowerName];
}