import { storage } from './storage.js';
import { router } from './router.js';
import { modals } from '../components/md-modals.js';
import { disablePageScroll } from '../main.js';
import { updateBadge, markAllRead } from "/src/scripts/notifications.js";
import { toast } from '../components/md-toast.js';
import { usersList } from './api.js';

let handleKeydownCmd;
let handleClickOutsideCmd;
let handleEnterCmd;
let handleInputCmd;
let selectedIndex = 0;
let currentMatches = [];

export function toggleCmdPalette(open, special = false) {
    const cmd = document.querySelector('.command-palette-outer');
    const input = document.querySelector('.command-palette-input');

    if (open) {
        disablePageScroll(true);
        if (cmd.classList.contains('open')) return;
        cmd.classList.add('open');

        hints();

        handleKeydownCmd = (e) => {
            if (e.key === 'Escape') {
                toggleCmdPalette(false);
                return;
            }

            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                if (currentMatches.length === 0) return;
                e.preventDefault();

                const step = e.key === 'ArrowDown' ? 1 : -1;
                selectedIndex = (selectedIndex + step + currentMatches.length) % currentMatches.length;
                updateSelection();

                document.querySelectorAll('.cmd-result')[selectedIndex]?.scrollIntoView({ block: 'nearest' });
            }
        };

        handleClickOutsideCmd = (e) => {
            if (!document.querySelector('.command-palette').contains(e.target)) {
                toggleCmdPalette(false);
            }
        };

        handleInputCmd = () => {
            populateResults(input.value);
        };

        handleEnterCmd = (e) => {
            if (e.key !== 'Enter') return;

            const value = input.value.trim();
            if (!value) return;

            const { provider, query } = resolve(value);
            const selected = currentMatches[selectedIndex];

            if (selected && provider.select) {
                provider.select(selected);
            } else {
                provider.submit?.(query);
            }

            toggleCmdPalette(false);
        };

        document.addEventListener('keydown', handleKeydownCmd);
        setTimeout(() => document.addEventListener('click', handleClickOutsideCmd), 0);
        input.addEventListener('keydown', handleEnterCmd);
        input.addEventListener('input', handleInputCmd);

        input.focus();
        if (input.value !== '') {
            input.select();
        }
        if (special) {
            input.value = '>';
        }
        populateResults(input.value);
    } else {
        disablePageScroll(false);
        cmd.classList.remove('open');

        if (input.value === '>') {
            input.value = '';
        }

        document.removeEventListener('keydown', handleKeydownCmd);
        document.removeEventListener('click', handleClickOutsideCmd);
        const inputEl = document.querySelector('.command-palette-input');
        if (inputEl) {
            inputEl.removeEventListener('keydown', handleEnterCmd);
            inputEl.removeEventListener('input', handleInputCmd);
        }
        const list = document.querySelector('#cmd-result-list');
        if (list) list.innerHTML = '';
        currentMatches = [];
    }
}

const commands = [
    {
        label: 'New Post',
        action: () => {
            modals.open('newpost');
        }
    },
    {
        label: 'Mark notifications as read',
        action: async () => {
            await markAllRead();
            toast.show({ text: 'Notifications marked as read.' });
        }
    },
    {
        label: 'Settings',
        action: () => {
            router.navigate('/settings');
        }
    },
    {
        label: 'Home',
        action: () => {
            router.navigate('/');
        }
    },
    {
        label: 'Explore',
        action: () => {
            router.navigate('/explore');
        }
    },
    {
        label: 'Notifications',
        action: () => {
            router.navigate('/notifications');
        }
    },
    {
        label: 'Profile',
        action: () => {
            router.navigate('/@' + storage.get('user'));
        }
    }
];

const routes = [
    "/",
    "/explore",
    "/settings",
    "/notifications",
    "/login",
    "/debug",
    "/acknowledgements",
    "/search"
];

/*
 * Each prefix is one entry here. All of them are optional except `prefix`:
 *   search(query)  -> results to list, query is already trimmed + lowercased
 *   render(result) -> a string or a DOM node shown in the list row
 *   select(result) -> run when a listed result is clicked / entered
 *   submit(query)  -> run on enter when nothing is highlighted, query is trimmed
 * The hint bar builds itself from the prefixes below, so adding one here is enough.
 * and of course you can hide the hint as well
 */
const providers = [
    {
        prefix: '>',
        search: (query) => commands.filter(c => c.label.toLowerCase().includes(query)),
        render: (command) => command.label,
        select: (command) => command.action()
    },
    {
        prefix: '@',
        search: (query) => cachedUsers().filter(u => u.name.toLowerCase().includes(query)).slice(0, 10),
        render: (user) => renderUser(user),
        select: (user) => router.navigate(`/@${user.name}`),
        submit: (query) => query && router.navigate(`/@${query}`)
    },
    {
        prefix: '#',
        hint: 'Searching for posts',
        submit: (query) => query && router.navigate(`/search?q=${encodeURIComponent(query)}&type=posts`)
    },
    {
        prefix: '!',
        hint: 'Searching for users',
        submit: (query) => query && router.navigate(`/search?q=${encodeURIComponent(query)}&type=users`)
    },
    {
        prefix: '/',
        search: (query) => routes.filter(r => r.toLowerCase().includes(query)),
        render: (route) => route,
        select: (route) => router.navigate(route),
        hide: true
    }
];

const defaultProvider = {
    submit: (query) => router.navigate(`/search?q=${encodeURIComponent(query)}`)
};

function resolve(value) {
    const trimmed = value.trim();
    const provider = providers.find(p => trimmed.startsWith(p.prefix));

    if (!provider) return { provider: defaultProvider, query: trimmed };
    return { provider, query: trimmed.slice(provider.prefix.length).trim() };
}

function cachedUsers() {
    return Object.entries(usersList).map(([name, user]) => ({ ...user, name: user.name || name }));
}

function renderUser(user) {
    const row = document.createElement('div');
    row.classList.add('cmd-result-user');

    const picture = document.createElement('img');
    picture.classList.add('cmd-result-pfp');
    picture.src = `https://api.wasteof.money/users/${user.name}/picture`;

    const name = document.createElement('span');
    name.textContent = `@${user.name}`;

    row.append(picture, name);
    return row;
}

function updateSelection() {
    const results = document.querySelectorAll('.cmd-result');
    results.forEach((el, index) => {
        el.classList.toggle('selected', index === selectedIndex);
    });
}

function populateResults(value) {
    const area = document.querySelector('.cmd-result-area');
    const list = document.querySelector('#cmd-result-list');
    if (!area || !list) return;

    const { provider, query } = resolve(value);

    currentMatches = provider.search ? provider.search(query.toLowerCase()) : [];
    selectedIndex = 0;

    list.innerHTML = '';

    if (currentMatches.length === 0 && provider.hint) {
        area.classList.remove('hidden');
        const hint = document.createElement('div');
        hint.classList.add('cmd-hint-label');
        hint.textContent = provider.hint;
        list.appendChild(hint);
        return;
    }

    area.classList.toggle('hidden', currentMatches.length === 0);

    currentMatches.forEach((match, index) => {
        const div = document.createElement('div');
        div.classList.add('cmd-result');
        div.classList.toggle('selected', index === selectedIndex);

        const content = provider.render ? provider.render(match) : String(match);
        if (content instanceof Node) {
            div.appendChild(content);
        } else {
            div.textContent = content;
        }

        div.addEventListener('mousemove', () => {
            if (selectedIndex !== index) {
                selectedIndex = index;
                updateSelection();
            }
        });
        div.addEventListener('click', () => {
            provider.select?.(match);
            toggleCmdPalette(false);
        });

        list.appendChild(div);
    });
}

function hints() {
    const h = document.querySelector('.cmd-hints');
    if (!h) return;

    const prefixes = providers
        .filter(p => !p.hide)
        .map(p => `<span class="accent">${p.prefix.replace('>', '&gt;')}</span>`)
        .join('');

    h.innerHTML = `
        <div class="hint-icon">
            <md-icon name="logo" height="18" width="18"></md-icon>
        </div>
        <div class="hint-text">
            <span>TIP: start searches with</span>
            ${prefixes}
            <span>to narrow your search.</span>
        </div>
    `
}