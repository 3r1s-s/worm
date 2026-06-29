class MdField extends HTMLElement {
    static get observedAttributes() {
        return ["value", "placeholder", "type"];
    }

    constructor() {
        super();
        this.attachShadow({ mode: "open" });


        this.shadowRoot.innerHTML = `
            <style>
                :host {
                    --md-filled-text-field-container-color: var(--md-sys-color-surface-container-lowest);
                }
                
                .input-container {
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                    width: 100%;
                    max-width: none;
                    margin: 0;
                    position: relative;
                }

                .form-input {
                    padding: 4px 8px;
                    border-radius: 5px;
                    width: 100%;
                    box-sizing: border-box;
                    font-size: 1em;
                    font-family: inherit;
                    height: 32px;
                    background: var(--md-filled-text-field-container-color, #14121A);
                    outline: none;
                    border: none;
                    caret-color: var(--md-sys-color-primary, #DBC9FF);
                    color: var(--md-sys-color-on-surface, #E6E1E5);
                }

                .input-container::after {
                    content: "";
                    position: absolute;
                    inset: 0;
                    border: 1px solid var(--md-sys-color-outline, #CCC3D7);
                    border-radius: 5px;
                    pointer-events: none;
                    transition: all .15s ease-out;
                    z-index: 1;
                }

                .filled.input-container .form-input {
                    background: var(--md-sys-color-surface-container-highest, #201E27);
                    border-bottom-left-radius: 0;
                    border-bottom-right-radius: 0;
                }

                .filled.input-container::after {
                    border: none;
                    border-bottom: 1px solid var(--md-sys-color-outline, #CCC3D7);
                    border-radius: 0;
                }

                .input-container:focus-within::after {
                    border: 2px solid var(--md-sys-color-primary, #DBC9FF);
                }

                .filled.input-container:focus-within::after {
                    border: none;
                    border-bottom: 2.5px solid var(--md-sys-color-primary, #DBC9FF);
                }

                .input-container {
                    --form-inactive-top: 16px;
                    --form-inactive-left: 6px;

                    --form-active-top: -8px;
                    --form-active-left: 5px;
                }

                .filled.input-container {
                    --form-active-top: 3px;
                    --form-active-left: 6px;
                }
            </style>
            <div class="input-container">
                <input class="form-input" placeholder="">
            </div>
        `;
    }

    connectedCallback() {
        this.inputEl = this.shadowRoot.querySelector("input");
        this.container = this.shadowRoot.querySelector(".input-container");

        this._sync();

        this.inputEl.addEventListener("input", () => {
            this.setAttribute("value", this.inputEl.value);

            this.dispatchEvent(
                new Event("input", {
                    bubbles: true,
                    composed: true
                })
            );
        });
    }

    attributeChangedCallback() {
        if (this.inputEl) this._sync();
    }

    _sync() {
        this.inputEl.type = this.getAttribute("type") || "text";
        this.inputEl.value = this.getAttribute("value") || "";
        this.inputEl.placeholder = this.getAttribute("placeholder") || "";

        if (this.hasAttribute('filled')) this.container.classList.add('filled');
        else this.container.classList.remove('filled');
    }

    get value() {
        return this.inputEl.value;
    }

    set value(v) {
        this.setAttribute("value", v);
    }
}

customElements.define("md-field", MdField);