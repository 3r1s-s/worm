export class ContextMenu {
    constructor() {
        this.activeMenu = null;
        this.overlay = null;
        this.menus = {};

        document.addEventListener('click', (e) => {
            const target = e.target.closest('[data-dropdown]');
            if (target) {
                const id = target.getAttribute('data-dropdown');
                if (this.menus[id]) {
                    e.preventDefault();
                    e.stopPropagation();
                    const menuData = this.menus[id](e, target);
                    this.show(e, menuData, target);
                    return;
                }
            }

            if (this.activeMenu && !this.activeMenu.contains(e.target)) {
                this.close();
            }
        });

        // we probably dont need context menus for this app

        // document.addEventListener('contextmenu', (e) => {
        //     if (this.activeMenu && !this.activeMenu.contains(e.target)) {
        //         this.close();
        //     }

        //     if (e.target.closest('textarea')) return;
        //     e.preventDefault();

        //     const target = e.target.closest('[data-context]');
        //     if (target) {
        //         const id = target.getAttribute('data-context');
        //         if (this.menus[id]) {
        //             e.preventDefault();
        //             e.stopPropagation();
        //             const menuData = this.menus[id](e, target);
        //             this.show(e, menuData);
        //         }
        //     }
        // });
    }

    register(id, generator) {
        this.menus[id] = generator;
    }

    show(event, menuData, anchor = null) {
        event.preventDefault();
        this.close();

        const menu = this.createMenu(menuData);

        this.overlay = document.createElement('div');
        this.overlay.classList.add('context-overlay');

        this.overlay.addEventListener('contextmenu', (e) => e.preventDefault());
        document.body.appendChild(this.overlay);

        document.body.appendChild(menu);
        this.activeMenu = menu;

        this.positionMenu(menu, event.clientX, event.clientY, anchor);

        this.openedAt = Date.now();
        this.handleGlobalMouseUp = this.handleGlobalMouseUp.bind(this);
        document.addEventListener('mouseup', this.handleGlobalMouseUp);
    }

    handleGlobalMouseUp(e) {
        if (Date.now() - this.openedAt < 200) {
            return;
        }

        const item = e.target.closest('.context-item');
        if (item) {
            item.click();
        }

        this.close();
    }

    createMenu(menuData) {
        const menu = document.createElement('div');
        menu.classList.add('context');

        const entries = Array.isArray(menuData)
            ? menuData.map(item => {
                if (item === 'separator' || item?.type === 'separator') return ['separator', 'separator'];
                if (Array.isArray(item)) return item;
                return [item.label || item.text || '', item];
            })
            : Object.entries(menuData);

        const hasCheckboxes = entries.some(([_, value]) =>
            typeof value === 'object' && value !== null && 'checked' in value
        );

        for (const [key, value] of entries) {
            if (value?.type === 'html') {
                const html = document.createElement('div');
                html.classList.add('context-html');
                html.innerHTML = value.html;
                menu.appendChild(html);
                continue;
            }

            if (key.startsWith('separator') || value === 'separator') {
                const separator = document.createElement('div');
                separator.classList.add('context-separator');
                menu.appendChild(separator);
                continue;
            }

            const item = document.createElement('div');
            item.classList.add('context-item');

            if (value.red || value.danger) {
                item.classList.add('red');
            }

            if (value.disabled) {
                item.classList.add('disabled');
            }

            if (hasCheckboxes) {
                const check = document.createElement('md-icon');
                check.setAttribute('name', 'check');

                if (typeof value === 'object' && value !== null && 'checked' in value) {
                    check.style.opacity = value.checked ? '1' : '0';
                } else {
                    check.style.opacity = '0';
                }

                item.appendChild(check);
            }

            const iconImage = value.iconImage || value.avatar || value.pfp;
            if (iconImage) {
                const icon = document.createElement('img');
                icon.src = iconImage;
                icon.alt = value.iconAlt || '';
                icon.classList.add('context-icon', 'context-image-icon');
                item.appendChild(icon);
            } else if (value.icon) {
                const icon = document.createElement('md-icon');
                icon.setAttribute('name', value.icon);
                icon.setAttribute('width', '20');
                icon.setAttribute('height', '20');
                icon.classList.add('context-icon');
                item.appendChild(icon);
            }

            const ripple = document.createElement('md-ripple');
            item.appendChild(ripple);

            const span = document.createElement('span');
            span.textContent = key;
            item.appendChild(span);

            item.addEventListener('mouseenter', () => {
                Array.from(menu.children).forEach(sibling => {
                    if (sibling !== item && sibling.classList?.contains('context-item')) {
                        if (sibling._submenuTimeout) {
                            clearTimeout(sibling._submenuTimeout);
                            sibling._submenuTimeout = null;
                        }
                        sibling.classList.remove('active');
                        const siblingSubmenu = sibling.querySelector('.context');
                        if (siblingSubmenu) {
                            siblingSubmenu.style.display = 'none';
                        }
                    }
                });
            });

            if (typeof value === 'function' || (typeof value === 'object' && value.action)) {
                const action = typeof value === 'function' ? value : value.action;
                item.addEventListener('click', (e) => {
                    e.stopPropagation();
                    action(e);
                    this.close();
                });
            } else if (typeof value === 'object' && value !== null && !('checked' in value)) {
                item.classList.add('has-submenu');

                const arrow = document.createElement('eui-icon');
                arrow.setAttribute('name', 'chevron-right');
                arrow.classList.add('submenu-arrow');
                item.appendChild(arrow);

                const submenu = this.createMenu(value);
                submenu.style.display = 'none';
                submenu.style.position = 'absolute';
                submenu.style.left = '100%';
                submenu.style.top = '0';
                item.appendChild(submenu);

                item.addEventListener('mouseenter', () => {
                    clearTimeout(item._submenuTimeout);
                    item._submenuTimeout = null;
                    item.classList.add('active');
                    submenu.style.display = 'flex';

                    const rect = submenu.getBoundingClientRect();
                    const parentRect = item.getBoundingClientRect();
                    const winWidth = window.innerWidth;
                    const winHeight = window.innerHeight;

                    if (parentRect.right + rect.width > winWidth) {
                        submenu.style.left = 'auto';
                        submenu.style.right = '100%';
                    } else {
                        submenu.style.left = '100%';
                        submenu.style.right = 'auto';
                    }

                    if (parentRect.top + rect.height > winHeight) {
                        submenu.style.top = 'auto';
                        submenu.style.bottom = '0';
                    } else {
                        submenu.style.top = '0';
                        submenu.style.bottom = 'auto';
                    }
                });

                item.addEventListener('mouseleave', () => {
                    item._submenuTimeout = setTimeout(() => {
                        submenu.style.display = 'none';
                        item.classList.remove('active');
                        item._submenuTimeout = null;
                    }, 200);
                });
            }

            menu.appendChild(item);
        }

        return menu;
    }

    positionMenu(menu, x, y, anchor = null) {
        const rect = menu.getBoundingClientRect();
        const winWidth = window.innerWidth;
        const winHeight = window.innerHeight;

        let left = x;
        let top = y;

        if (anchor) {
            const anchorRect = anchor.getBoundingClientRect();
            left = anchorRect.left;
            top = anchorRect.bottom + 4;

            if (left + rect.width > winWidth) {
                left = anchorRect.right - rect.width;
            }
            if (top + rect.height > winHeight) {
                top = anchorRect.top - rect.height - 4;
            }
        } else {
            if (left + rect.width > winWidth) {
                left = winWidth - rect.width;
            }
            if (top + rect.height > winHeight) {
                top = winHeight - rect.height;
            }
        }

        menu.style.left = `${left}px`;
        menu.style.top = `${top}px`;
    }

    close() {
        if (this.activeMenu) {
            this.activeMenu.remove();
            this.activeMenu = null;
        }
        if (this.overlay) {
            this.overlay.remove();
            this.overlay = null;
        }
        if (this.handleGlobalMouseUp) {
            document.removeEventListener('mouseup', this.handleGlobalMouseUp);
        }
    }
}

export const contextMenu = new ContextMenu();
