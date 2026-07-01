import { storage } from "../scripts/storage.js";
import { modals } from "./md-modals.js";

export const sidebar = {
    state: {
        username: '',
        avatar: ''
    },

    async setup() {
        const currentUser = storage.get('user');

        if (currentUser) {
            this.state.username = currentUser;
            this.state.avatar = `https://api.wasteof.money/users/${currentUser}/picture`;
        } else {
            this.state.username = 'Guest';
            this.state.avatar = 'https://api.wasteof.money/users/undefined/picture';
        }
    },

    updateActive() {
        const currentPath = window.location.pathname;
        const items = document.querySelectorAll('.sidebar-item');

        items.forEach(item => {
            item.classList.remove('active');
            const href = item.getAttribute('href');
            if (href) {
                if (href === '/' && currentPath === '/') {
                    item.classList.add('active');
                } else if (href !== '/' && currentPath.startsWith(href)) {
                    item.classList.add('active');
                }
            }
        });
    },

    render() {
        return `
            <div class="sidebar">
                <div class="sidebar-logo">
                    <md-icon name="wordmark" width="100" height="30"></md-icon>
                </div>
                <div class="sidebar-items">
                    <a class="sidebar-item active" href="/">
                        <div class="sidebar-item-icon">
                            <md-icon name="home" width="18" height="15"></md-icon>
                        </div>
                        <span class="sidebar-item-title">Home</span>
                        <md-ripple></md-ripple>
                    </a>
                    
                    <a class="sidebar-item" href="/explore">
                        <div class="sidebar-item-icon">
                            <md-icon name="search" width="18" height="18"></md-icon>
                        </div>
                        <span class="sidebar-item-title">Explore</span>
                        <md-ripple></md-ripple>
                    </a>
                    
                    <div class="sidebar-item" data-action="newpost">
                        <div class="sidebar-item-icon">
                            <md-icon name="new" width="16" height="16"></md-icon>
                        </div>
                        <span class="sidebar-item-title">New Post</span>
                        <md-ripple></md-ripple>
                    </div>
                    
                    <a class="sidebar-item" href="/notifications">
                        <div class="sidebar-item-icon">
                            <md-icon name="notifications" width="18" height="16"></md-icon>
                        </div>
                        <span class="sidebar-item-title">Notifications</span>
                        <span class="sidebar-item-badge" data-notification-badge style="display:none">0</span>
                        <md-ripple></md-ripple>
                    </a>
                    
                    <a class="sidebar-item" href="/@${this.state.username}">
                        <div class="sidebar-item-icon">
                            <md-icon name="profile" width="18" height="16"></md-icon>
                        </div>
                        <span class="sidebar-item-title">Profile</span>
                        <md-ripple></md-ripple>
                    </a>
                </div>
                
                <div class="user-area">
                    <div data-dropdown="accounts" data-id="${this.state.username}" class="ua-inner">
                        <div class="ua-solid">
                            <div class="user-avatar online">
                                <img src="${this.state.avatar}" alt="${this.state.username}">
                            </div>
                            <div class="user-info">
                                <span class="user-username">${this.state.username}</span>
                            </div>
                            <md-ripple></md-ripple>
                        </div>
                    </div>
                    <div class="user-actions">
                        <a class="icon-button" href="/settings">
                            <md-icon name="settings" width="16" height="16"></md-icon>
                            <md-ripple></md-ripple>
                        </a>
                    </div>
                </div>
            </div>
        `;
    },

    mounted(container) {
        window.addEventListener('route-changed', () => this.updateActive());
        this.updateActive();
    }
};