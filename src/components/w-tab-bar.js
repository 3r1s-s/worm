import { storage } from "../scripts/storage.js";
import { router } from "../scripts/router.js";

export const tabBar = {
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
        const items = document.querySelectorAll('.tab-item');

        items.forEach(item => {
            item.classList.remove('active');
            const route = item.dataset.route;

            if (route) {
                if (route === '/' && currentPath === '/') {
                    item.classList.add('active');
                } else if (route !== '/' && currentPath.startsWith(route)) {
                    item.classList.add('active');
                }
            }
        });
    },

    render() {
        return `
        <div class="mobile-tab-bar">
            <div class="tab-items">
                <button class="tab-item active" data-route="/">
                    <div class="tab-icon-wrapper">
                        <div class="tab-item-icon">
                            <md-icon name="home" width="20" height="20"></md-icon>
                        </div>
                    </div>
                    <span class="tab-item-title">Home</span>
                    <md-ripple></md-ripple>
                </button>

                <button class="tab-item" data-route="/explore">
                    <div class="tab-icon-wrapper">
                        <div class="tab-item-icon">
                            <md-icon name="search" width="20" height="20"></md-icon>
                        </div>
                    </div>
                    <span class="tab-item-title">Explore</span>
                    <md-ripple></md-ripple>
                </button>

                <button class="tab-item" data-route="/notifications">
                    <div class="tab-icon-wrapper">
                        <div class="tab-item-icon">
                            <md-icon name="notifications" width="20" height="20"></md-icon>
                            <span class="tab-item-badge" data-notification-badge style="display:none">0</span>
                        </div>
                    </div>
                    <span class="tab-item-title">Notifications</span>
                    <md-ripple></md-ripple>
                </button>

                <button class="tab-item" data-route="/@${this.state.username}">
                    <div class="tab-icon-wrapper">
                        <div class="tab-item-icon">
                            <img src="${this.state.avatar}" alt="${this.state.username}">
                        </div>
                    </div>
                    <span class="tab-item-title">Profile</span>
                    <md-ripple></md-ripple>
                </button>
            </div>
        </div>
    `;
    },

    mounted(container) {
        container.querySelectorAll('.tab-item').forEach(button => {
            button.addEventListener('click', () => {
                router.navigate(button.dataset.route);
            });
        });

        window.addEventListener('route-changed', () => this.updateActive());
        this.updateActive();
    }
};