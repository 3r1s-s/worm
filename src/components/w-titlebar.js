class Titlebar extends HTMLElement {
    static get observedAttributes() {
        return ["w-title", "show-back", "transparent"];
    }

    connectedCallback() {
        const title = this.getAttribute("w-title") || "";
        const showBack = this.hasAttribute("show-back");
        const transparent = this.hasAttribute("transparent");

        const children = Array.from(this.childNodes);

        this.innerHTML = `
            <div class="titlebar">
                <div class="titlebar-leading">
                    ${showBack ? `
                    <button class="back-btn" aria-label="Go back">
                        <md-icon name="back_arrow" width="24" height="24"></md-icon>
                        <md-ripple></md-ripple>
                    </button>` : ''}
                </div>
                <div class="titlebar-title">
                    <span class="titlebar-title-label">${title}</span>
                </div>
                <div class="titlebar-trailing"></div>
                
                <div class="content-mask">
                    <div class="mask-left-outer"><div class="mask-left"></div></div>
                    <div class="mask-right-outer"><div class="mask-right"></div></div>
                </div>
            </div>
        `;

        const trailing = this.querySelector('.titlebar-trailing');
        children.forEach(child => {
            trailing.appendChild(child);
        });

        const backBtn = this.querySelector('.back-btn');
        if (backBtn) {
            backBtn.addEventListener('click', () => {
                window.history.back();
            });
        }

        const barEl = this.querySelector('.titlebar');
        if (transparent) {
            barEl.classList.add('transparent');

            window.addEventListener('scroll', (e) => {
                if (window.scrollY > 120) {
                    barEl.classList.remove('transparent');
                } else {
                    barEl.classList.add('transparent');
                }
            });
        }
    }

    attributeChangedCallback(name, oldV, newV) {
        if (name === 'w-title') {
            const label = this.querySelector('.titlebar-title-label');
            if (label) label.textContent = newV;
        }
    }
}

customElements.define("w-titlebar", Titlebar);
