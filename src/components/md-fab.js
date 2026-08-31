class MdFab extends HTMLElement {
    static formAssociated = true;

    static get observedAttributes() {
        return ["disabled", "type", "variant", "size", "extended", "href", "target", "submit"];
    }

    constructor() {
        super();
        this._internals = this.attachInternals?.() ?? null;
        this.attachShadow({ mode: "open" });
    }

    connectedCallback() {
        const tag = this.getAttribute("href") ? "a" : "button";
        const current = this.shadowRoot.querySelector("button, a");
        if (!current || current.tagName.toLowerCase() !== tag) {
            this._render();
        }
        this._sync();
    }

    attributeChangedCallback() {
        if (!this.shadowRoot) return;
        const tag = this.getAttribute("href") ? "a" : "button";
        const current = this.shadowRoot.querySelector("button, a");
        if (!current || current.tagName.toLowerCase() !== tag) {
            this._render();
        }
        this._sync();
    }

    _render() {
        const href = this.getAttribute("href");
        const target = this.getAttribute("target");
        const tag = href ? "a" : "button";

        this.shadowRoot.innerHTML = `
            <style>
                :host {
                    display: inline-block;
                    vertical-align: middle;

                    --fab-container: var(--md-sys-color-surface-container-high, #2B2831);
                    --fab-icon: var(--md-sys-color-primary, #DBC9FF);
                    --fab-ripple: var(--md-sys-color-primary, #DBC9FF);
                }

                .primary {
                    --fab-container: var(--md-sys-color-primary-container, #45326F);
                    --fab-icon: var(--md-sys-color-on-primary-container, #DBC9FF);
                    --fab-ripple: var(--md-sys-color-on-primary-container, #DBC9FF);
                }

                .secondary {
                    --fab-container: var(--md-sys-color-secondary-container, #45326F);
                    --fab-icon: var(--md-sys-color-on-secondary-container, #DBC9FF);
                    --fab-ripple: var(--md-sys-color-on-secondary-container, #DBC9FF);
                }

                .tertiary {
                    --fab-container: var(--md-sys-color-tertiary-container, #45326F);
                    --fab-icon: var(--md-sys-color-on-tertiary-container, #DBC9FF);
                    --fab-ripple: var(--md-sys-color-on-tertiary-container, #DBC9FF);
                }

                button, a {
                    appearance: none;
                    -webkit-tap-highlight-color: transparent;
                    border: none;
                    background: var(--fab-container);
                    color: var(--fab-icon);
                    border-radius: 20px;

                    height: 80px;
                    width: 80px;
                    padding: 0;
                    box-sizing: border-box;

                    font: inherit;
                    line-height: 1;
                    font-weight: 500;
                    font-size: 14px;

                    cursor: pointer;
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    gap: 12px;
                    user-select: none;
                    -webkit-user-select: none;
                    text-decoration: none;
                    outline: none;
                    position: relative;
                }

                button::after {
                    content: "";
                    position: absolute;
                    top: 0;
                    left: 0;
                    width: 100%;
                    height: 100%;
                    border-radius: inherit;

                    background-color: transparent;
                    opacity: 0.12;
                    box-shadow: 0 0 3px var(--md-sys-color-shadow), 0 4px 12px var(--md-sys-color-shadow);
                    z-index: -1;

                    transition-timing-function: cubic-bezier(0.2, 0, 0, 1);
                    transition-duration: 0.28s;
                    transition-property: box-shadow, opacity;
                }

                button:active::after {
                    box-shadow: 0 0 3px var(--md-sys-color-shadow), 0 4px 12px var(--md-sys-color-shadow);
                    opacity: 0;
                }

                button::before {
                    content: "";
                    position: absolute;
                    top: 0;
                    left: 0;
                    width: 100%;
                    height: 100%;
                    border-radius: inherit;

                    background-color: transparent;
                    opacity: 0.2;
                    box-shadow: var(--md-sys-color-shadow) 0px 1px 3px 0px;
                    z-index: -1;
                }

                .small {
                    width: 56px;
                    height: 56px;
                    border-radius: 16px;
                }

                .large {
                    width: 96px;
                    height: 96px;
                    border-radius: 28px;
                }

                .extended {
                    width: auto;
                    padding: 0 20px;
                }

                .extended.small {
                    padding: 0 16px;
                }

                .extended.large {
                    padding: 0 28px;
                }

                button:focus-visible, a:focus-visible {
                    outline: 2px solid color-mix(in srgb, var(--fab-icon) 85%, transparent);
                    outline-offset: 2px;
                }

                :host([disabled]) button,
                :host([disabled]) a {
                    opacity: 0.55;
                    cursor: not-allowed;
                    transform: none;
                    pointer-events: none;
                }

                ::slotted(md-icon) {
                    width: var(--md-fab-icon-size, 28px);
                    height: var(--md-fab-icon-size, 28px);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: var(--fab-icon);
                }

                .small ::slotted(md-icon) {
                    --md-fab-icon-size: 24px;
                }

                .large ::slotted(md-icon) {
                    --md-fab-icon-size: 36px;
                }
            </style>

            <${tag} part="button" ${href ? "" : 'type="button"'}>
                <slot></slot>
                <md-ripple></md-ripple>
            </${tag}>
        `;

        this.btn = this.shadowRoot.querySelector(tag);

        if (href) {
            this.btn.setAttribute("href", href);
            if (target) {
                this.btn.setAttribute("target", target);
            }
        }

        this.btn.addEventListener("click", (e) => {
            if (this.disabled) {
                e.preventDefault();
                e.stopPropagation();
                return;
            }

            if (this.submit && this._internals?.form) {
                this._internals.form.requestSubmit();
            }
        });
    }

    _sync() {
        if (!this.btn) return;

        const type = this.getAttribute("type");
        const variant = this.getAttribute("variant");
        const size = this.getAttribute("size");
        const target = this.getAttribute("target");

        if (this.btn.tagName.toLowerCase() === "button") {
            const isSubmit = this.hasAttribute("submit") || type === "submit";
            this.btn.type = isSubmit ? "submit" : (type === "reset" ? "reset" : "button");
            this.btn.disabled = this.disabled;
        } else if (this.btn.tagName.toLowerCase() === "a") {
            if (target) this.btn.setAttribute("target", target);
            else this.btn.removeAttribute("target");
        }

        this.btn.classList.toggle("primary", variant === "primary");
        this.btn.classList.toggle("secondary", variant === "secondary");
        this.btn.classList.toggle("tertiary", variant === "tertiary");

        this.btn.classList.toggle("small", size === "small");
        this.btn.classList.toggle("large", size === "large");

        this.btn.classList.toggle("extended", this.extended);
    }

    get disabled() {
        return this.hasAttribute("disabled");
    }
    set disabled(v) {
        if (v) this.setAttribute("disabled", "");
        else this.removeAttribute("disabled");
    }

    get variant() {
        return this.getAttribute("variant");
    }
    set variant(v) {
        if (v) this.setAttribute("variant", v);
        else this.removeAttribute("variant");
    }

    get size() {
        return this.getAttribute("size");
    }
    set size(v) {
        if (v) this.setAttribute("size", v);
        else this.removeAttribute("size");
    }

    get extended() {
        return this.hasAttribute("extended");
    }
    set extended(v) {
        if (v) this.setAttribute("extended", "");
        else this.removeAttribute("extended");
    }

    get submit() {
        return this.hasAttribute("submit");
    }
    set submit(v) {
        if (v) this.setAttribute("submit", "");
        else this.removeAttribute("submit");
    }
}

customElements.define("md-fab", MdFab);
