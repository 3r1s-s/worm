import { router } from "./router.js";

// nameplate

export function createNameplate(user, showBio) {
    return `
        <a class="nameplate" id="${user.name}" href="/@${user.name}" style="--banner:url(https://api.wasteof.money/users/${user.name}/banner);">
            <div class="nameplate-pfp">
                <img src="https://api.wasteof.money/users/${user.name}/picture" class="pfp" alt="">
            </div>
            <div class="nameplate-info">
                <div class="nameplate-header">
                    <div class="nameplate-author">
                        <span>@${user.name}</span>
                    </div>
                    ${showBio && user.bio !== undefined ? `<div class="nameplate-bio"><span>${user.bio || ''}</span></div>` : ''}
                </div>
            </div>
            <md-ripple></md-ripple>
        </a>
    `;
}

export function createSkeletonNameplate(username, showBio) {
    return `
        <a class="nameplate" id="skeleton" href="/@${username}" style="--banner:var(--md-sys-color-surface-container);">
            <div class="nameplate-pfp skeleton">
            </div>
            <div class="nameplate-info">
                <div class="nameplate-header">
                    <div class="nameplate-author">
                        <span>@${username}</span>
                    </div>
                    <div class="nameplate-bio">
                        ${showBio ? `<div class="skeleton" style="width: 100px; height: 1em; border-radius: 4px; margin-top: 4px;"></div>` : ''}
                    </div>
                </div>
            </div>
            <md-ripple></md-ripple>
        </a>
    `;
}

// export function createGenericSkeletonNameplate() {
//     return `
// <span class="nameplate" id="skeleton">
//     <div class="nameplate-pfp skeleton">
//     </div>
//     <div class="nameplate-info">
//         <div class="nameplate-header">
//             <div class="nameplate-author">
//                 <div class="skeleton" style="width: 100px; height: 1em; border-radius: 4px;"></div>
//             </div>
//         </div>
//     </div>
// </span>
//     `;
// }

// top-users widget

export function renderTopUsers(users) {
    const widget = document.querySelector('.widget.top-users');
    if (!widget) return;

    let content = widget.querySelector('.widget-content');
    if (!content) {
        content = document.createElement('div');
        content.className = 'widget-content';
        widget.appendChild(content);
    }
    content.innerHTML = (users || []).slice(0, 5).map(user => createNameplate(user)).join('');
}

export function initTopUsersSkeletons() {
    const widget = document.querySelector('.widget.top-users');
    if (!widget) return;

    let content = widget.querySelector('.widget-content');
    if (!content) {
        content = document.createElement('div');
        content.className = 'widget-content';
        widget.appendChild(content);
    }

    const skeleton = `<span class="nameplate" id="skeleton">
        <div class="nameplate-pfp skeleton">
        </div>
        <div class="nameplate-info">
            <div class="nameplate-header">
                <div class="nameplate-author">
                    <div class="skeleton" style="width: 100px; height: 1em; border-radius: 4px;"></div>
                </div>
            </div>
        </div>
    </span>`;

    content.innerHTML = skeleton.repeat(5);
}

// Search

export function doSearch() {
    const searchInput = document.querySelector('#search-widget-input');

    searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            const query = searchInput.value.trim();
            if (query) {
                router.navigate(`/search?q=${encodeURIComponent(query)}`);
            }
        }
    });
}