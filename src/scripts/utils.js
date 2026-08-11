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

export function startScroll() {
    const mobileTabBar = document.getElementById('mobile-tab-bar');
    const postFab = document.querySelector('.post-fab');
    const barHeight = mobileTabBar.offsetHeight;

    let lastY = window.scrollY;
    let offset = 0;
    let settleTimer;

    mobileTabBar.style.willChange = 'transform';
    postFab.style.willChange = 'transform';

    const setOffset = (px, animate = false) => {
        if (!settings.get('hide-tab-bar-on-scroll')) return;
        offset = Math.min(Math.max(px, 0), barHeight);
        mobileTabBar.style.transition = animate ? 'transform 200ms ease' : 'none';
        mobileTabBar.style.transform = `translateY(${offset}px)`;

        postFab.style.transition = animate ? 'transform 200ms ease' : 'none';
        postFab.style.transform = `translateY(min(${offset}px, calc(18px + env(safe-area-inset-bottom))))`;
    };

    const atBottom = () =>
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;

    const settle = () => {
        if (offset > 0 && offset < barHeight) setOffset(0, true);
    };

    const queueSettle = () => {
        clearTimeout(settleTimer);
        settleTimer = setTimeout(settle, 120);
    };

    document.addEventListener('scroll', () => {
        const y = Math.max(0, window.scrollY);
        const delta = y - lastY;
        lastY = y;

        if (atBottom()) return setOffset(0, true);

        setOffset(offset + delta);
        queueSettle();
    }, { passive: true });

    document.addEventListener('touchend', queueSettle, { passive: true });
}