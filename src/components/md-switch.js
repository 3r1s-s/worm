class Switch extends HTMLElement {
    static get observedAttributes() {
        return ["selected"];
    }

    constructor() {
        super();
        this.attachShadow({ mode: "open" });

        this.shadowRoot.innerHTML = `
            <style>
                .switch {
                    background-color: var(--md-sys-color-secondary-container);
                    border-radius: 16px;

                    box-shadow: inset 0px 0px 0px 2px var(--md-sys-color-secondary);
                    width: 52px;
                    height: 32px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    cursor: pointer;
                    position: relative;
                }

                .switch.selected {
                    background-color: var(--md-sys-color-primary);
                    box-shadow: none;
                }

                .handle {
                    width: 16px;
                    height: 16px;
                    border-radius: 50%;
                    background-color: var(--md-sys-color-secondary);
                    margin-inline-start: 0;
                    margin-inline-end: calc(52px - 32px);

                    transition: margin 300ms cubic-bezier(0.175, 0.885, 0.32, 1.275),
                    width 250ms cubic-bezier(0.2, 0, 0, 1),
                    height 250ms cubic-bezier(0.2, 0, 0, 1);

                    pointer-events: none;
                    user-select: none;
                }

                .switch.selected .handle {
                    background-color: var(--md-sys-color-on-primary);
                    margin-inline-start: calc(52px - 32px);
                    margin-inline-end: 0;
                    width: 24px;
                    height: 24px;
                }

                .switch:active .handle {
                    width: 28px;
                    height: 28px;
                }

                input {
                    appearance: none;
                    opacity: 0;
                    height: max(100%, var(--md-sys-switch-touch-target-size, 48px));
                    width: max(100%, var(--md-sys-switch-touch-target-size, 48px));
                    position: absolute;
                    margin: 0;
                    cursor: inherit;
                    top: 50%;
                    left: 50%;
                    transform: translate(-50%, -50%);
                    z-index: 2;
                }
            </style>

            <div class="switch">
                <input type="checkbox" role="switch">
                <span class="handle"></span>
            </div>
        `;
    }

    connectedCallback() {
        this.inputEl = this.shadowRoot.querySelector("input");
        this.switchEl = this.shadowRoot.querySelector(".switch");

        this.updateFromAttribute();

        this.switchEl.addEventListener("click", () => this.toggle());
    }

    toggle() {
        this.selected = !this.selected;

        this.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
    }

    updateFromAttribute() {
        const on = this.hasAttribute("selected");
        this.inputEl.checked = on;
        this.switchEl.classList.toggle("selected", on);
    }

    attributeChangedCallback(name, oldV, newV) {
        if (name === "selected" && this.inputEl) {
            this.updateFromAttribute();
        }
    }

    get selected() {
        return this.hasAttribute("selected");
    }

    set selected(v) {
        if (v) this.setAttribute("selected", "");
        else this.removeAttribute("selected");
    }
}

customElements.define("md-switch", Switch);