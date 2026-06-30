import { storage } from "./storage.js";
import { router } from "./router.js";

function normalizeUsername(username) {
    return String(username || '').trim().toLowerCase();
}

function normalizeAccount(account) {
    const username = normalizeUsername(account?.username);
    const token = account?.token;

    if (!username || !token) return null;

    return {
        username,
        token,
        addedAt: account.addedAt || Date.now()
    };
}

function writeAccounts(accounts) {
    storage.set('accounts', accounts);
}

async function revokeToken(token) {
    if (!token) return;

    try {
        await fetch('https://api.wasteof.money/session', {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': token
            }
        });
    } catch (err) {
        console.warn('Failed to revoke session.', err);
    }
}

export function getAccounts() {
    const rawAccounts = storage.get('accounts');

    if (!Array.isArray(rawAccounts)) return [];

    const seen = new Set();
    const accounts = [];

    rawAccounts.forEach((account) => {
        const normalized = normalizeAccount(account);
        if (!normalized || seen.has(normalized.username)) return;

        seen.add(normalized.username);
        accounts.push(normalized);
    });

    if (accounts.length !== rawAccounts.length) {
        writeAccounts(accounts);
    }

    return accounts;
}

export function getActiveUsername() {
    return normalizeUsername(storage.get('user'));
}

export function isActiveAccount(username) {
    return normalizeUsername(username) === getActiveUsername();
}

export function saveAccount(username, token) {
    const normalizedUsername = normalizeUsername(username);
    if (!normalizedUsername || !token) return null;

    const accounts = getAccounts();
    const existing = accounts.find((account) => account.username === normalizedUsername);

    if (existing) {
        existing.token = token;
    } else {
        accounts.push({
            username: normalizedUsername,
            token,
            addedAt: Date.now()
        });
    }

    writeAccounts(accounts);

    return accounts.find((account) => account.username === normalizedUsername) || null;
}

export function clearActiveSession() {
    storage.delete('token');
    storage.delete('user');
    storage.delete('session');
}

export function activateAccount(username) {
    const normalizedUsername = normalizeUsername(username);
    const account = getAccounts().find((entry) => entry.username === normalizedUsername);

    if (!account) return false;

    storage.set('token', account.token);
    storage.set('user', account.username);
    storage.set('session', true);

    return true;
}

export async function removeAccount(username) {
    const normalizedUsername = normalizeUsername(username);
    const wasActive = isActiveAccount(normalizedUsername);
    const accounts = getAccounts();
    const account = accounts.find((entry) => entry.username === normalizedUsername);
    const token = account?.token || (wasActive ? storage.get('token') : null);

    await revokeToken(token);

    writeAccounts(accounts.filter((entry) => entry.username !== normalizedUsername));

    if (wasActive) {
        clearActiveSession();
        setTimeout(() => {
            router.navigate('/login');
            window.location.reload();
        }, 200);
    }

    return wasActive;
}
