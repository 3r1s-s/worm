import { authenticate } from "../../scripts/api.js";
import {
    activateAccount,
    getAccounts,
    isActiveAccount,
    removeAccount,
    saveAccount
} from "../../scripts/accounts.js";
import { modals } from "../../components/md-modals.js";

export default function manageAccountsModal(params, closeThisModal, modalWrapper) {
    const root = modalWrapper || document;
    const title = root.querySelector('#manage-accounts-title');
    const closeBtn = root.querySelector('#manage-accounts-close');
    const listView = root.querySelector('#manage-accounts-list-view');
    const addView = root.querySelector('#manage-account-add-view');
    const list = root.querySelector('#manage-accounts-list');
    const backBtn = root.querySelector('#manage-accounts-back');
    const addBtn = root.querySelector('#manage-accounts-add');
    const submitBtn = root.querySelector('#manage-accounts-submit');
    const usernameInput = root.querySelector('#manage-account-username');
    const passwordInput = root.querySelector('#manage-account-password');
    const errorEl = root.querySelector('#manage-account-error');

    let mode = params?.mode === 'add' ? 'add' : 'list';

    function setMode(nextMode) {
        mode = nextMode;
        const adding = mode === 'add';

        title.textContent = adding ? 'Add account' : 'Manage accounts';
        listView.style.display = adding ? 'none' : '';
        addView.style.display = adding ? '' : 'none';
        backBtn.style.display = adding ? '' : 'none';
        addBtn.style.display = adding ? 'none' : '';
        submitBtn.style.display = adding ? '' : 'none';

        if (adding) {
            errorEl.textContent = '';
            requestAnimationFrame(() => usernameInput.focus());
        } else {
            renderAccounts();
        }
    }

    function renderAccounts() {
        list.innerHTML = '';

        const accounts = getAccounts();
        if (accounts.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'manage-account-empty';
            empty.textContent = 'No saved accounts.';
            list.appendChild(empty);
            return;
        }

        accounts.forEach((account) => {
            const active = isActiveAccount(account.username);
            const row = document.createElement('div');
            row.className = `manage-account-row${active ? ' active' : ''}`;

            const avatar = document.createElement('div');
            avatar.className = 'manage-account-avatar';

            const img = document.createElement('img');
            img.src = `https://api.wasteof.money/users/${account.username}/picture`;
            img.alt = account.username;
            avatar.appendChild(img);

            const info = document.createElement('div');
            info.className = 'manage-account-info';

            const name = document.createElement('span');
            name.className = 'manage-account-name';
            name.textContent = `@${account.username}`;
            info.appendChild(name);

            const state = document.createElement('span');
            state.className = 'manage-account-state';
            state.textContent = active ? 'Current account' : 'Saved account';
            info.appendChild(state);

            const switchBtn = document.createElement('md-button');
            switchBtn.setAttribute('variant', active ? 'text' : 'tonal');
            if (active) switchBtn.setAttribute('disabled', '');
            switchBtn.textContent = active ? 'Active' : 'Switch';
            switchBtn.addEventListener('click', () => {
                if (active) return;
                activateAccount(account.username);
                window.location.reload();
            });

            const removeBtn = document.createElement('md-icon-button');
            const removeIcon = document.createElement('md-icon');
            removeIcon.setAttribute('name', 'delete');
            removeBtn.appendChild(removeIcon);
            removeBtn.setAttribute('variant', 'filled');
            removeBtn.addEventListener('click', () => confirmRemove(account.username));

            row.append(avatar, info, switchBtn, removeBtn);
            list.appendChild(row);
        });
    }

    function confirmRemove(username) {
        modals.open('alert', {
            title: 'Remove account',
            message: `Remove @${username} from this device?`,
            cancel: 'Cancel',
            okLabel: 'Remove',
            onConfirm: async () => {
                const removedActive = await removeAccount(username);
                if (!removedActive) renderAccounts();
            }
        });
    }

    async function submitAddAccount() {
        if (submitBtn.hasAttribute('disabled')) return;

        const username = usernameInput.value.trim();
        const password = passwordInput.value;

        if (!username || !password) {
            errorEl.textContent = 'Please enter username and password.';
            return;
        }

        errorEl.textContent = '';
        submitBtn.setAttribute('disabled', '');
        await modals.open('working', { label: 'Logging in...', dismissible: false });

        try {
            const account = await authenticate(username, password);
            saveAccount(account.username, account.token);
            activateAccount(account.username);
            modals.closeLast();
            closeThisModal();
            window.location.reload();
        } catch (err) {
            modals.closeLast();
            errorEl.textContent = err.message || 'Login failed.';
            submitBtn.removeAttribute('disabled');
        }
    }

    closeBtn.addEventListener('click', closeThisModal);
    addBtn.addEventListener('click', () => setMode('add'));
    backBtn.addEventListener('click', () => setMode('list'));
    submitBtn.addEventListener('click', submitAddAccount);
    addView.addEventListener('submit', (e) => {
        e.preventDefault();
        submitAddAccount();
    });

    setMode(mode);

    return () => { };
}
