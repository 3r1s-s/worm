class FilterChip extends HTMLElement {
    static get observedAttributes() {
        return ["selected", "disabled", "label"];
    }

    constructor() {
        super();
        this.attachShadow({ mode: "open" });

        this.shadowRoot.innerHTML = `
            <style>
                :host {
                    display: inline-block;
                    vertical-align: middle;

                    --chip-bg: transparent;
                    --chip-bg-selected: var(--md-sys-color-primary-container, #45326F);
                    --chip-border: var(--md-sys-color-outline, #CCC3D7);
                    --chip-border-selected: var(--md-sys-color-primary-container, #45326F);
                    --chip-text: var(--md-sys-color-outline, #CCC3D7);
                    --chip-text-selected: var(--md-sys-color-on-primary-container, #DBC9FF);
                    --chip-accent: var(--md-sys-color-primary, #45336E);

                    --chip-ripple: color-mix(in srgb, var(--chip-text-selected) 25%, transparent);
                }

                button {
                    -webkit-tap-highlight-color: transparent;
                    appearance: none;
                    border: none;
                    box-shadow: inset 0 0 0 1.5px var(--chip-border);
                    background: var(--chip-bg);
                    color: var(--chip-text);
                    border-radius: 8px;
                    padding: 6px 8px;
                    box-sizing: content-box;
                    font: inherit;
                    line-height: 1;
                    cursor: pointer;
                    display: inline-flex;
                    align-items: center;
                    gap: 6px;
                    user-select: none;
                    -webkit-user-select: none;
                    position: relative;
                    overflow: hidden;
                }

                button[aria-pressed="true"] {
                    box-shadow: inset 0 0 0 1.5px var(--chip-border-selected);
                    background: var(--chip-bg-selected);
                    color: var(--chip-text-selected);
                }

                button:focus-visible {
                    outline: 2px solid color-mix(in srgb, var(--chip-accent) 85%, transparent);
                    outline-offset: 2px;
                }

                :host([disabled]) button {
                    opacity: 0.55;
                    cursor: not-allowed;
                }

                .check {
                    width: 16px;
                    height: 16px;
                    display: none;
                    color: var(--chip-text);
                }

                button[aria-pressed="true"] .check {
                    display: inline-block;

                    color: var(--chip-text-selected);
                }

                .label {
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    white-space: nowrap;
                    font-size: 0.85rem;
                    height: 16px;

                    color: var(--chip-text);
                }

                button[aria-pressed="true"] .label {
                    color: var(--chip-text-selected);
                }

                .ripple {
                    position: absolute;
                    border-radius: 999px;
                    transform: scale(0);
                    background: var(--chip-ripple);
                    opacity: 0.7;
                    pointer-events: none;
                    animation: ripple 520ms ease-out;
                }

                @keyframes ripple {
                    to {
                        transform: scale(2.25);
                        opacity: 0;
                    }
                }
            </style>

            <button type="button" part="button" aria-pressed="false">
                <svg class="check" viewBox="0 0 20 20" aria-hidden="true">
                    <path fill="currentColor" d="M7.7 13.7 4.4 10.4l-1.4 1.4 4.7 4.7L17 7.2l-1.4-1.4z"></path>
                </svg>
                <span class="label"><slot></slot></span>
            </button>
        `;
    }

    connectedCallback() {
        this.btn = this.shadowRoot.querySelector("button");
        this._syncFromAttributes();

        this.btn.addEventListener("pointerdown", (event) => {
            if (this.disabled) return;
            const ripple = document.createElement("span");
            const target = event.currentTarget;
            const rect = target.getBoundingClientRect();

            const diameter = Math.max(target.offsetWidth, target.offsetHeight);
            const radius = diameter / 2;

            ripple.classList.add("ripple");

            ripple.style.width = `${diameter}px`;
            ripple.style.height = `${diameter}px`;
            ripple.style.left = `${event.clientX - rect.left - radius}px`;
            ripple.style.top = `${event.clientY - rect.top - radius}px`;

            target.appendChild(ripple);

            ripple.addEventListener("animationend", () => {
                ripple.remove();
            });
        });

        this.btn.addEventListener("click", () => {
            if (this.disabled) return;
            this.selected = !this.selected;
            this.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
        });
    }

    attributeChangedCallback() {
        this._syncFromAttributes();
    }

    _syncFromAttributes() {
        if (!this.btn) return;

        this.btn.setAttribute("aria-pressed", this.selected ? "true" : "false");
        this.btn.disabled = this.disabled;

        if (this.hasAttribute("label")) {
            // If label attr is provided, use it (and ignore slot for text).
            const labelSpan = this.shadowRoot.querySelector(".label");
            if (labelSpan) labelSpan.textContent = this.getAttribute("label") || "";
        }
    }

    get selected() {
        return this.hasAttribute("selected");
    }
    set selected(v) {
        if (v) this.setAttribute("selected", "");
        else this.removeAttribute("selected");
    }

    get disabled() {
        return this.hasAttribute("disabled");
    }
    set disabled(v) {
        if (v) this.setAttribute("disabled", "");
        else this.removeAttribute("disabled");
    }
}

customElements.define("md-filter-chip", FilterChip);

