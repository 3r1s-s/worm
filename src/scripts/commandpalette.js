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

export function toggleCmdPalette(open, special = false) {
    const cmd = document.querySelector('.command-palette-outer');
    const input = document.querySelector('.command-palette-input');

    if (open) {
        disablePageScroll(true);
        if (cmd.classList.contains('open')) return;
        cmd.classList.add('open');

        console.log(usersList);

        hints();

        handleKeydownCmd = (e) => {
            if (e.key === 'Escape') {
                toggleCmdPalette(false);
                return;
            }

            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                const val = input.value.trim();
                let matching = [];
                if (val.startsWith('>')) {
                    const searchCmd = val.slice(1).trim().toLowerCase();
                    matching = commands.filter(c => c.label.toLowerCase().includes(searchCmd));
                } else if (val.startsWith('@')) {
                    const searchUser = val.slice(1).trim().toLowerCase();
                    if (searchUser) {
                        matching = Object.values(usersList).filter(u => u.username.toLowerCase().includes(searchUser));
                    } else {
                        matching = Object.values(usersList).slice(0, 10);
                    }
                }

                if (matching.length > 0) {
                    e.preventDefault();
                    if (e.key === 'ArrowDown') {
                        selectedIndex = (selectedIndex + 1) % matching.length;
                    } else {
                        selectedIndex = (selectedIndex - 1 + matching.length) % matching.length;
                    }
                    updateSelection();

                    const items = document.querySelectorAll('.cmd-result');
                    const selectedItem = items[selectedIndex];
                    selectedItem?.scrollIntoView({ block: 'nearest' });
                }
            }
        };

        handleClickOutsideCmd = (e) => {
            if (!document.querySelector('.command-palette').contains(e.target)) {
                toggleCmdPalette(false);
            }
        };

        handleInputCmd = (e) => {
            populateResults(input.value);
        };

        handleEnterCmd = (e) => {
            if (e.key === 'Enter') {
                const val = input.value.trim();
                if (!val) return;

                if (val.startsWith('>')) {
                    const searchCmd = val.slice(1).trim().toLowerCase();
                    const matching = commands.filter(c => c.label.toLowerCase().includes(searchCmd));
                    if (matching.length > 0 && selectedIndex < matching.length) {
                        matching[selectedIndex].action();
                    }
                    toggleCmdPalette(false);
                    return;
                } else if (val.startsWith('@')) {
                    const searchUser = val.slice(1).trim().toLowerCase();
                    let matching = [];
                    if (searchUser) {
                        matching = Object.values(usersList).filter(u => u.name.toLowerCase().includes(searchUser));
                    } else {
                        matching = Object.values(usersList).slice(0, 10);
                    }
                    if (matching.length > 0 && selectedIndex < matching.length) {
                        router.navigate(`/@${matching[selectedIndex].name}`);
                        toggleCmdPalette(false);
                        return;
                    }
                }

                if (val[0] === '!') {
                    const q = val.slice(1).trim();
                    if (q) {
                        router.navigate(`/search?q=${encodeURIComponent(q)}&type=users`);
                    }
                } else if (val[0] === '#') {
                    const q = val.slice(1).trim();
                    if (q) {
                        router.navigate(`/search?q=${encodeURIComponent(q)}&type=posts`);
                    }
                } else if (val[0] === '/') {
                    const q = val.slice(1).trim();
                    if (q) {
                        router.navigate(`/${q}`);
                    }
                } else if (val[0] === '@') {
                    const user = val.slice(1);
                    if (user) {
                        router.navigate(`/@${user}`);
                    }
                } else {
                    router.navigate(`/search?q=${encodeURIComponent(val)}`);
                }

                toggleCmdPalette(false);
            }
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

function updateSelection() {
    const results = document.querySelectorAll('.cmd-result');
    results.forEach((el, index) => {
        el.classList.toggle('selected', index === selectedIndex);
    });
}

function populateResults(query) {
    const results = document.querySelector('.cmd-result-area');
    const list = document.querySelector('#cmd-result-list');
    if (!results) return;

    list.innerHTML = '';
    results.classList.add('hidden');

    const trimmed = query.trim();
    if (trimmed.startsWith('>')) {
        results.classList.remove('hidden');
        const searchCmd = trimmed.slice(1).trim().toLowerCase();
        const matching = commands.filter(c => c.label.toLowerCase().includes(searchCmd));

        selectedIndex = 0;

        matching.forEach((command, index) => {
            const div = document.createElement('div');
            div.classList.add('cmd-result');
            if (index === selectedIndex) {
                div.classList.add('selected');
            }
            div.textContent = command.label;
            div.addEventListener('mousemove', () => {
                if (selectedIndex !== index) {
                    selectedIndex = index;
                    updateSelection();
                }
            });
            div.addEventListener('click', () => {
                command.action();
                toggleCmdPalette(false);
            });
            list.appendChild(div);
        });
    } else if (trimmed.startsWith('@')) {
        results.classList.remove('hidden');
        const searchUser = trimmed.slice(1).trim().toLowerCase();

        let matching = [];
        if (searchUser) {
            matching = Object.values(usersList).filter(u => u.name.toLowerCase().includes(searchUser));
        } else {
            matching = Object.values(usersList).slice(0, 10);
        }

        selectedIndex = 0;

        matching.forEach((user, index) => {
            const div = document.createElement('div');
            div.classList.add('cmd-result');
            if (index === selectedIndex) {
                div.classList.add('selected');
            }
            div.innerHTML = `
                <div style="display: flex; align-items: center; gap: 8px;">
                    <img src="https://api.wasteof.money/users/${user.name}/picture" style="width: 24px; height: 24px; border-radius: 50%;">
                    <span>@${user.name}</span>
                </div>
            `;
            div.addEventListener('mousemove', () => {
                if (selectedIndex !== index) {
                    selectedIndex = index;
                    updateSelection();
                }
            });
            div.addEventListener('click', () => {
                router.navigate(`/@${user.name}`);
                toggleCmdPalette(false);
            });
            list.appendChild(div);
        });
    } else {
        selectedIndex = 0;
    }
}

function hints() {
    const h = document.querySelector('.cmd-hints');
    if (!h) return;

    h.innerHTML = `
        <div class="hint-icon">
            <md-icon name="logo" height="18" width="18"></md-icon>                
        </div>
        <div class="hint-text">
            <span>TIP: start searches with</span>
            <span class="accent">></span>
            <span class="accent">@</span>
            <span class="accent">#</span>
            <span class="accent">!</span>
            <span class="accent">/</span>
            <span>to narrow your search.</span>
        </div>
    `
}