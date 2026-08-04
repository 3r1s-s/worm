import { router, loadPage } from './scripts/router.js';

// components
import './components/md-input.js';
import './components/md-checkbox.js';
import './components/md-filter-chip.js';
import './components/md-button.js';
import './components/md-icon-button.js';
import './components/md-fab.js';
import './components/md-loader.js';
import './components/md-icon.js';
import './components/md-switch.js';
import './components/md-progressbar.js';
import './components/md-slider.js';
import './components/md-ripple.js';
import './components/md-field.js';

import { modals } from './components/md-modals.js';
import { toast } from './components/md-toast.js';
import { sidebar } from './components/w-sidebar.js';
import { tabBar } from './components/w-tab-bar.js';
import './components/w-titlebar.js';

import { check, api, lovePost } from './scripts/api.js';
import { markAllRead, startSocketCount } from './scripts/notifications.js';
import { storage } from './scripts/storage.js';
import { haptic } from './scripts/haptics.js';
import { contextMenu } from './scripts/context.js';
import { initSocket } from './scripts/socket.js';
import { activateAccount, getAccounts, isActiveAccount } from './scripts/accounts.js';
import { setFollowButtonState } from './scripts/utils.js';
import { applyTheme } from './scripts/theme.js';

export const splash = document.querySelector('.splash');
export const app = document.getElementById('app');

router.add("/", "home");
router.add("/explore", "explore");
router.add("/settings", "settings");
router.add("/posts/:id", "post");
router.add("/notifications", "notifications");
router.add("/search/*", "search");
router.add("/@:username/followers", params => loadPage("follows", { ...params, type: "followers" }));
router.add("/@:username/following", params => loadPage("follows", { ...params, type: "following" }));
router.add("/@:username/wall", "wall");
router.add("/@:username/*", "profile");
router.add("/users/:username", "users"); // legacy url
router.add("/login", "login");
router.add("/debug", "debug");
router.add("/acknowledgements", "acknowledgements");

router.setNotFound(() => loadPage("404"));

router.navigate(router.location(), false);

const domain = `https://worm.eris.cafe`;

function init() {
    splash.innerHTML = `<div class="splash-logo"><md-icon name="logo" width="128" height="128"></md-icon></div>`

    sidebar.setup();
    tabBar.setup();
    document.getElementById('sidebar-left').innerHTML = sidebar.render();
    sidebar.mounted(document.getElementById('sidebar-left'));
    document.getElementById('mobile-tab-bar').innerHTML = tabBar.render();
    tabBar.mounted(document.getElementById('mobile-tab-bar'));

    const fab = document.createElement('md-fab');
    fab.innerHTML = '<md-icon name="edit"></md-icon>';
    fab.classList.add('post-fab');
    fab.style = "position: fixed !important;bottom: calc(env(safe-area-inset-bottom) + var(--tab-bar-height) + 16px);right: 16px;"
    fab.size = 'regular';
    fab.variant = 'primary';
    fab.dataset.action = "newpost"; //remove later
    // open compose page/flyover
    // easing 0.34, 0.80, 0.34, 1.00
    app.appendChild(fab);

    applyTheme();

    if (storage.get('session')) {
        initSocket();
        startSocketCount();
    } else {
        if (window.location.pathname !== '/login') {
            modals.open('alert', {
                title: 'Welcome to Worm!',
                message: 'Log in to join the wasting of money.',
                okLabel: 'Log In',
                cancel: 'Later!',
                onConfirm: () => {
                    const currentPath = window.location.pathname + window.location.search + window.location.hash;
                    router.navigate(`/login?redirect=${encodeURIComponent(currentPath)}`);
                }
            });
        }
    }

    check().then(res => {
        if (res.ok) {
            splash.classList.remove('open');
            setTimeout(() => {
                splash.classList.add('hidden');
            }, 200);
        }
    }).catch(() => { });

    const pendingModalRaw = sessionStorage.getItem('pending_modal');
    if (pendingModalRaw) {
        sessionStorage.removeItem('pending_modal');
        try {
            const { modalName, params } = JSON.parse(pendingModalRaw);
            modals.open(modalName, params);
        } catch { }
    }

    window.addEventListener("error", handleChunkError, true);
    window.addEventListener("unhandledrejection", handleChunkError);

    function handleChunkError(event) {
        const message = String(
            event.message ??
            event.error?.message ??
            event.reason?.message ??
            event.reason ??
            ""
        );

        if (
            /Loading chunk .* failed/i.test(message) ||
            message.includes("dynamically imported module") ||
            message.includes("module script")
        ) {
            location.reload();
        }
    }
}

document.addEventListener('click', async e => {
    const button = e.target.closest('[data-action]');

    if (!button) return;
    e.stopPropagation();

    if (button.matches('[aria-disabled="true"], .disabled')) {
        e.preventDefault();
        return;
    }

    const action = button.dataset.action;
    const id = button.dataset.id;

    const requireAuth = (msg) => {
        if (!storage.get('session')) {
            modals.open('alert', {
                title: 'Log in required',
                message: msg,
                okLabel: 'Log In',
                cancel: 'Cancel',
                onConfirm: () => {
                    const currentPath = window.location.pathname + window.location.search + window.location.hash;
                    router.navigate(`/login?redirect=${encodeURIComponent(currentPath)}`);
                }
            });
            return false;
        }
        return true;
    };

    switch (action) {
        case 'love': {
            lovePost(id);
            break;
        }

        case 'repost':
            if (!requireAuth('You need to be signed in to repost.')) break;
            modals.open("newpost", { repostId: id });
            break;

        case 'comment': {
            if (!requireAuth('You need to be signed in to comment.')) break;
            const postId = button.dataset.id || button.dataset.post;
            const parentId = button.dataset.parent || null;
            let parentPreview = null;
            if (parentId) {
                const commentEl = button.closest('.post.comment');
                parentPreview = {
                    author: button.dataset.author || '',
                    contentHtml: commentEl?.querySelector('.post-content')?.innerHTML || '',
                };
            }
            modals.open("newpost", { postId, parentId, parentPreview });
            break;
        }

        case 'wall-comment': {
            if (!requireAuth('You need to be signed in to write on walls.')) break;
            const wallUsername = button.dataset.wall;
            const parentId = button.dataset.parent || null;
            if (!wallUsername) break;

            let parentPreview = null;
            if (parentId) {
                const commentEl = button.closest('.post.comment');
                parentPreview = {
                    author: button.dataset.author || '',
                    contentHtml: commentEl?.querySelector('.post-content')?.innerHTML || '',
                };
            }
            modals.open("newpost", { wallUsername, parentId, parentPreview });
            break;
        }

        case 'profile-wall':
            e.preventDefault();
            router.navigate(`/@${id}/wall`);
            break;

        case 'profile':
            e.preventDefault();
            router.navigate(`/@${id}`);
            break;

        case 'tag':
            e.preventDefault();
            router.navigate(`/search?q=%23${id}`);
            break;

        case 'newpost':
            if (!requireAuth('You need to be signed in to post.')) break;
            modals.open("newpost", {});
            break;

        case 'edit-profile':
            if (!requireAuth('You need to be signed in to edit your profile.')) break;
            router.navigate('/settings');
            break;

        case 'follow':
        case 'unfollow': {
            if (!requireAuth('You need to be signed in to follow users.')) break;

            const username = button.dataset.id;
            if (!username) break;

            const nextFollowing = action === 'follow';
            const text = button.querySelector('.follow-text');
            const followersEl = document.getElementById('followers');
            const previous = {
                action,
                text: text?.innerText,
                following: button.classList.contains('following'),
                count: followersEl ? Number(followersEl.innerText) || 0 : null,
            };

            button.disabled = true;
            setFollowButtonState(button, nextFollowing);
            if (followersEl && previous.count !== null) {
                followersEl.innerText = Math.max(0, previous.count + (nextFollowing ? 1 : -1));
            }

            try {
                await api(`/users/${encodeURIComponent(username)}/followers`, { method: 'POST' });
                haptic();
            } catch (err) {
                button.dataset.action = previous.action;
                button.classList.toggle('following', previous.following);
                if (text && previous.text) text.innerText = previous.text;
                if (followersEl && previous.count !== null) followersEl.innerText = previous.count;
                toast.show({ text: 'Failed to update follow.' });
            } finally {
                button.disabled = false;
            }
            break;
        }

        default: console.log('unknown action', action, id)
    }
});

document.addEventListener('click', e => {
    const post = e.target.closest('.post.unfocused[id]');

    if (!post) return;
    if (e.target.closest('a, .post-action, .mention, .hashtag')) return;
    router.navigate(`/posts/${post.id}`);
});

document.addEventListener('click', e => {
    const mention = e.target.closest('a[data-action="profile"]');

    if (!mention) return;
    e.preventDefault();
    router.navigate(`/@${mention.dataset.id}`);
});

window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);

document.addEventListener('keydown', e => {
    const mod = e.ctrlKey || e.metaKey;
    if (!mod) return;

    if (e.key === '/') {
        e.preventDefault();
        modals.open('shortcuts');
    }

    if (e.key === 'Escape') {
        e.preventDefault();
        markAllRead().then(() => {
            toast.show({ text: 'Notifications marked as read.' });
        });
    }
});

// context menus

contextMenu.register('post-context', (e, el) => {
    const id = el.dataset.id;
    const isOwner = el.dataset.owner === storage.get('user');
    const isPinned = el.dataset.pinned === 'true';
    const postUrl = `https://wasteof.money/posts/${id}`;

    const common = [
        {
            label: 'Copy link',
            icon: "copy",
            action: () => {
                const url = `${domain}/posts/${id}`;
                navigator.clipboard.writeText(url);

                toast.show({ text: 'Link copied' });
            }
        },
        {
            label: 'Share',
            icon: "share",
            action: () => {
                try {
                    navigator.share({ title: 'Post', url: window.location.href });
                } catch {
                    modals.open('alert', { title: 'Error', message: 'Failed to share post' });
                }
            }
        },
        {
            label: 'View on wasteof.money',
            icon: "new_tab",
            action: () => window.open(`${postUrl}?from=worm&redirect=false`, '_blank')
        },
        "separator",
    ];

    if (isOwner) {
        return [
            ...common,
            {
                label: 'Edit',
                icon: 'edit',
                action: async () => {
                    const post = await api('/posts/' + id).catch(() => null);
                    modals.open('newpost', { editId: id, editContent: post?.content || '' });
                }
            },
            {
                label: isPinned ? 'Unpin' : 'Pin',
                icon: 'pin',
                action: () => {
                    modals.open('alert', {
                        title: isPinned ? 'Unpin post' : 'Pin post',
                        message: isPinned
                            ? 'Unpin this post from your profile?'
                            : 'Pin this post to your profile?',
                        cancel: 'Cancel',
                        okLabel: isPinned ? 'Unpin' : 'Pin',
                        onConfirm: async () => {
                            try {
                                await api(`/posts/${id}/${isPinned ? 'unpin' : 'pin'}`, { method: 'POST' });
                                toast.show({ text: isPinned ? 'Post unpinned.' : 'Post pinned.' });
                            } catch {
                                toast.show({ text: 'Failed to update pin.' });
                            }
                        },
                    });
                }
            },
            {
                label: 'Delete',
                icon: 'delete',
                danger: true,
                action: () => {
                    modals.open('alert', {
                        title: 'Delete post',
                        message: 'This cannot be undone.',
                        cancel: 'Cancel',
                        okLabel: 'Delete',
                        onConfirm: async () => {
                            try {
                                await api(`/posts/${id}`, { method: 'DELETE' });
                                router.navigate('/');
                                toast.show({ text: 'Post deleted.' });
                            } catch {
                                toast.show({ text: 'Failed to delete post.' });
                            }
                        },
                    });
                }
            },
        ];
    }

    return [
        ...common,
        {
            label: 'Report',
            icon: "flag",
            danger: true,
            action: () => modals.open('report', { id, type: 'post' })
        },
    ];
});

contextMenu.register('comment-context', (e, el) => {
    // we will need to fix support for #comments-<id> anchors in the future
    return [
        {
            label: 'Copy link',
            icon: "copy",
            action: () => {
                const postid = el.dataset.post;
                const url = `${domain}/posts/${postid}#${el.dataset.id}`;
                navigator.clipboard.writeText(url);

                toast.show({ text: 'Link copied' });
            }
        },
        {
            label: 'Share',
            icon: "share",
            action: () => {
                const postid = el.dataset.post;
                const url = `${domain}/posts/${postid}`;
                try {
                    navigator.share({
                        title: 'Comment',
                        url: url
                    });
                } catch {
                    modals.open('alert', { title: 'Error', message: 'Failed to share comment' });
                }
            }
        },
        {
            label: 'View on wasteof.money',
            icon: "new_tab",
            action: () => {
                const id = el.dataset.id;
                const postid = el.dataset.post;
                const url = `https://wasteof.money/posts/${postid}?from=worm&redirect=false#comments-${id}`;
                window.open(url, '_blank');
            }
        },
        "separator",
        {
            label: 'Report',
            icon: "flag",
            danger: true,
            action: () => {
                modals.open('report', {
                    id: el.dataset.id,
                    type: 'comment'
                });
            }
        }
    ];
});

contextMenu.register('wall-comment-context', (e, el) => {
    const id = el.dataset.id;
    const wall = el.dataset.wall;
    const owner = el.dataset.owner;
    const canDelete = owner === storage.get('user') || wall === storage.get('user');
    // same here with hash anchors
    const common = [
        {
            label: 'Copy link',
            icon: "copy",
            action: () => {
                const url = `${domain}/@${wall}/wall#${id}`;
                navigator.clipboard.writeText(url);

                toast.show({ text: 'Link copied' });
            }
        },
        {
            label: 'Share',
            icon: "share",
            action: () => {
                const url = `${domain}/@${wall}/wall`;
                navigator.share({
                    title: 'Wall comment',
                    url: url
                });
            }
        },
        {
            label: 'View on wasteof.money',
            icon: "new_tab",
            action: () => {
                const url = `https://wasteof.money/users/${wall}/wall?from=worm&redirect=false#comments-${id}`;
                window.open(url, '_blank');
            }
        },
        "separator",
        {
            label: 'Report',
            icon: "flag",
            danger: true,
            action: () => {
                modals.open('report', {
                    id,
                    type: 'comment'
                });
            }
        }
    ];

    if (!canDelete) return common;

    return [
        ...common,
        {
            label: 'Delete',
            icon: 'delete',
            danger: true,
            action: () => {
                modals.open('alert', {
                    title: 'Delete wall comment',
                    message: 'This cannot be undone.',
                    cancel: 'Cancel',
                    okLabel: 'Delete',
                    onConfirm: async () => {
                        try {
                            await api(`/comments/${encodeURIComponent(id)}`, { method: 'DELETE' });
                            document.getElementById(`wallcomment-${id}`)?.remove();
                            toast.show({ text: 'Wall comment deleted.' });
                        } catch {
                            toast.show({ text: 'Failed to delete wall comment.' });
                        }
                    },
                });
            }
        },
    ];
});

contextMenu.register('profile-context', (e, el) => {
    const username = el.dataset.id;
    return [
        {
            label: 'Copy link',
            icon: "copy",
            action: () => {
                const url = `${domain}/@${username}`;
                navigator.clipboard.writeText(url);

                toast.show({ text: 'Link copied' });
            }
        },
        {
            label: 'Share',
            icon: "share",
            action: () => {
                const url = `${domain}/@${username}`;
                try {
                    navigator.share({
                        title: `@${username}`,
                        url: url
                    });
                } catch (err) {
                    modals.open('alert', {
                        title: 'Error',
                        message: 'Failed to share profile'
                    });
                }
            }
        },
        {
            label: 'View on wasteof.money',
            icon: "new_tab",
            action: () => {
                const url = `https://wasteof.money/users/${username}?from=worm&redirect=false`;
                window.open(url, '_blank');
            }
        },
        "separator",
        {
            label: 'Report',
            icon: "flag",
            danger: true,
            disabled: true,
            action: () => {
                modals.open('report', {
                    id: username
                });
            }
        },
        {
            label: 'Block',
            icon: "block",
            danger: true,
            disabled: true,
            action: () => {
                modals.open('report', {
                    id: username
                });
            }
        },
    ];
});

contextMenu.register('accounts', (e, el) => {
    const username = el.dataset.id;
    const accountItems = getAccounts()
        .filter((account) => !isActiveAccount(account.username))
        .map((account) => ({
            label: `@${account.username}`,
            pfp: `https://api.wasteof.money/users/${account.username}/picture`,
            iconAlt: account.username,
            action: () => {
                activateAccount(account.username);
                window.location.reload();
            }
        }));

    return [
        {
            type: 'html',
            html: `
            <div class="user-popup">
                <div class="user-avatar online">
                    <img src="https://api.wasteof.money/users/${username}/picture" alt="${username}">
                </div>
                <div class="user-info">
                    <span class="user-username">@${username}</span>
                </div>
            </div>
        `
        },
        ...accountItems,
        "separator",
        {
            label: 'Add account',
            icon: 'add',
            action: () => {
                modals.open('manageaccounts', { mode: 'add' });
            }
        }
    ];
});

// command palette

let handleKeydownCmd;
let handleClickOutsideCmd;
let handleEnterCmd;

function toggleCmdPalette(open) {
    const cmd = document.querySelector('.command-palette-outer');
    const input = document.querySelector('.command-palette-input');

    if (open) {
        if (cmd.classList.contains('open')) return;
        cmd.classList.add('open');

        handleKeydownCmd = (e) => {
            if (e.key === 'Escape') {
                toggleCmdPalette(false);
            }
        };

        handleClickOutsideCmd = (e) => {
            if (!document.querySelector('.command-palette').contains(e.target)) {
                toggleCmdPalette(false);
            }
        };

        handleEnterCmd = (e) => {
            if (e.key === 'Enter') {
                if (!input.value.trim()) return;
                const query = input.value.trim();

                if (query[0] === '!') {
                    const q = query.slice(1).trim();
                    if (q) {
                        router.navigate(`/search?q=${encodeURIComponent(q)}&type=users`);
                    }
                } else if (query[0] === '#') {
                    const q = query.slice(1).trim();
                    console.log(q);
                    if (q) {
                        router.navigate(`/search?q=${encodeURIComponent(q)}&type=posts`);
                    }
                } else if (query[0] === '/') {
                    const q = query.slice(1).trim();
                    if (q) {
                        router.navigate(`/${q}`);
                    }
                } else if (query[0] === '@') {
                    const user = query.slice(1);
                    if (user) {
                        router.navigate(`/@${user}`);
                    }
                } else {
                    router.navigate(`/search?q=${encodeURIComponent(query)}`);
                }

                toggleCmdPalette(false);
            }
        };

        document.addEventListener('keydown', handleKeydownCmd);
        setTimeout(() => document.addEventListener('click', handleClickOutsideCmd), 0);
        input.addEventListener('keydown', handleEnterCmd);

        input.focus();
        if (input.value !== '') {
            input.select();
        }
    } else {
        cmd.classList.remove('open');

        document.removeEventListener('keydown', handleKeydownCmd);
        document.removeEventListener('click', handleClickOutsideCmd);
        document.querySelector('.command-palette-input')
            ?.removeEventListener('keydown', handleEnterCmd);
    }
}

document.addEventListener('keydown', e => {
    if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        toggleCmdPalette(true);
    }

    if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
        e.preventDefault();
        const routes = [
            '/',
            '/explore',
            '/notifications',
            `/@${storage.get('user') || 'guest'}`
        ];

        const currentPath = window.location.pathname;
        let currentIndex = routes.findIndex(route => {
            if (route === '/') return currentPath === '/';
            return currentPath.startsWith(route);
        });

        if (currentIndex === -1) {
            currentIndex = e.key === 'ArrowDown' ? -1 : 0;
        }

        if (e.key === 'ArrowDown') {
            currentIndex = (currentIndex + 1) % routes.length;
        } else {
            currentIndex = (currentIndex - 1 + routes.length) % routes.length;
        }

        router.navigate(routes[currentIndex]);
    }

    if (e.key === ',' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        router.navigate('/settings');
    }
});

init();