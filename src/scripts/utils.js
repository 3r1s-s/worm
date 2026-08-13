import { settings } from "./storage";

export function timeAgo(tstamp) {
    const currentTime = Date.now();
    const lastSeenTime = tstamp;
    const timeDifference = currentTime - lastSeenTime;
    const seconds = Math.floor(timeDifference / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    const months = Math.floor(days / 30);
    const years = Math.floor(months / 12);

    if (years > 0) {
        return `${years}y`;
    } else if (months > 0) {
        return `${months}mo`;
    } else if (days > 0) {
        return `${days}d`;
    } else if (hours > 0) {
        return `${hours}h`;
    } else if (minutes > 0) {
        return `${minutes}m`;
    } else {
        return `${seconds}s`;
    }
}

export function joinedAgo(tstamp) {
    const currentTime = Date.now();
    const lastSeenTime = tstamp;
    const timeDifference = currentTime - lastSeenTime;
    const seconds = Math.floor(timeDifference / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    const months = Math.floor(days / 30);
    const years = Math.floor(months / 12);

    if (years > 0) {
        return `${years} year${years > 1 ? 's' : ''} ago`;
    } else if (months > 0) {
        return `${months} month${months > 1 ? 's' : ''} ago`;
    } else if (days > 0) {
        return `${days} day${days > 1 ? 's' : ''} ago`;
    } else if (hours > 0) {
        return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    } else if (minutes > 0) {
        return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
    } else {
        return `${seconds} second${seconds > 1 ? 's' : ''} ago`;
    }
}

export function sanitize(str) {
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;')
        .replace(/'/g, '&#39;');
}

export function copystr(text) {
    const t = document.createElement('input');
    t.value = text;
    document.body.appendChild(t);
    t.select();
    document.execCommand('copy');
    document.body.removeChild(t);
}

export function toTop() {
    window.scrollTo({
        top: 0,
    });
}

export function setFollowButtonState(button, following) {
    const text = button.querySelector('.follow-text');
    button.dataset.action = following ? 'unfollow' : 'follow';
    button.classList.toggle('following', following);
    if (text) text.innerText = following ? 'Following' : 'Follow';
}

let _scrollEl = null;
let _touchEl = null;
let _scrollOffset = 0;
let _settleTimer;
let _scrollBar = null;
let _scrollFab = null;

export function resetTabBar() {
    const bar = _scrollBar || document.getElementById('mobile-tab-bar');
    const fab = _scrollFab || document.querySelector('.post-fab');
    _scrollOffset = 0;
    if (bar) { bar.style.transition = 'transform 200ms ease'; bar.style.transform = 'translateY(0)'; }
    if (fab) { fab.style.transition = 'transform 200ms ease'; fab.style.transform = 'translateY(0)'; }
}

export function startScroll() {
    const mobileTabBar = document.getElementById('mobile-tab-bar');
    const postFab = document.querySelector('.post-fab');
    _scrollBar = mobileTabBar;
    _scrollFab = postFab;

    mobileTabBar.style.willChange = 'transform';
    postFab.style.willChange = 'transform';

    const getBarHeight = () => mobileTabBar.offsetHeight;

    const setOffset = (px, animate = false) => {
        const barHeight = getBarHeight();
        _scrollOffset = Math.min(Math.max(px, 0), barHeight);
        mobileTabBar.style.transition = animate ? 'transform 200ms ease' : 'none';
        mobileTabBar.style.transform = `translateY(${_scrollOffset}px)`;
        postFab.style.transition = animate ? 'transform 200ms ease' : 'none';
        postFab.style.transform = `translateY(min(${_scrollOffset}px, calc(18px + env(safe-area-inset-bottom))))`;
    };

    const atBottom = () =>
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;

    const settle = () => {
        if (_scrollOffset > 0 && _scrollOffset < getBarHeight()) setOffset(0, true);
    };

    const queueSettle = () => {
        clearTimeout(_settleTimer);
        _settleTimer = setTimeout(settle, 120);
    };

    let lastY = window.scrollY;

    const onScroll = () => {
        if (!settings.get('hide-tab-bar-on-scroll')) return;
        const y = Math.max(0, window.scrollY);
        const delta = y - lastY;
        lastY = y;
        if (atBottom()) return setOffset(0, true);
        setOffset(_scrollOffset + delta);
        queueSettle();
    };

    const onTouchEnd = () => {
        if (!settings.get('hide-tab-bar-on-scroll')) return;
        queueSettle();
    };

    if (_scrollEl) document.removeEventListener('scroll', _scrollEl);
    if (_touchEl) document.removeEventListener('touchend', _touchEl);

    _scrollEl = onScroll;
    _touchEl = onTouchEnd;

    document.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('touchend', onTouchEnd, { passive: true });
}