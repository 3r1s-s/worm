// update attribs
// add textField.reportValidity()

// error attrib turns it red
// and error text attrib

// add support and error text attribs
// supporting text can be replaced with error text when validating

/*
  <md-input
      name="email"
      label="Email"
      required
      pattern="[\w\d-]+"
      suffix-text="@gmail.com">
  </md-input>
*/

// show/hide password button
// button at the end of button in general? how does mui do it

// replace "rows", "multiline" with textarea element
// probably remove "accept" and "list"

// add prefix and suffix text attribs

// Text fields in a <form> will validate on submission,
// or by calling textField.reportValidity().

class Input extends HTMLElement {
    static formAssociated = true;

    static get observedAttributes() {
        return ["label", "value", "id", "type", "filled", "name", "required", "placeholder", "rows", "multiline", "disabled", "list", "accept", "autocomplete"];
    }

    constructor() {
        super();
        this._internals = this.attachInternals?.() ?? null;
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
                    padding: 5px 10px;
                    border-radius: 5px;
                    width: 100%;
                    box-sizing: border-box;
                    font-size: 1em;
                    font-family: inherit;
                    height: 52px;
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

                textarea.form-input {
                    height: auto;
                    min-height: 120px;
                    padding-top: 12px;
                    padding-bottom: 12px;
                    resize: vertical;
                }

                .filled.input-container .form-input {
                    background: var(--md-sys-color-surface-container, #201E27);
                    padding-bottom: 0;
                    padding-top: 0.6rem;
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

                .input-container label {
                    transition: all .15s ease-out;
                    font-weight: 400;
                    color: var(--md-sys-color-outline, #E6E1E5);
                    background: var(--md-filled-text-field-container-color, #14121A);
                    pointer-events: none;
                    display: block;
                    padding: 0 .25rem;
                    position: absolute;
                    left: var(--form-inactive-left);
                    top: var(--form-inactive-top);
                    border-radius: 5px;
                    width: fit-content;
                    z-index: 2;

                    user-select: none;
                    -webkit-user-select: none;
                }

                .filled.input-container label {
                    background: transparent;
                }

                .form-input:focus+label,
                .form-input:not(:placeholder-shown)+label,
                .form-input.filled+label,
                .input-container.always-active label {
                    top: var(--form-active-top);
                    left: var(--form-active-left);
                    font-size: .75em;
                }

                .form-input:focus+label {
                    font-weight: 500;
                    color: var(--md-sys-color-primary, #DBC9FF);
                    width: auto;
                }
            </style>

            <div class="input-container">
                <input class="form-input" placeholder=" ">
                <label></label>
            </div>
        `;
    }

    connectedCallback() {
        this.form = this.shadowRoot.querySelector('.input-container');
        this.inputEl = this.shadowRoot.querySelector('.form-input');
        this.labelEl = this.shadowRoot.querySelector('label');

        this._syncElementType();
        this._syncAllAttributesToControl();
        this._syncFormValue();
        this._updateValidity();

        this.inputEl.addEventListener('input', (e) => {
            if (!this._isFile()) this.setAttribute('value', this.inputEl.value);
            this._syncFormValue();
            this._updateValidity();
            this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
        });

        this.inputEl.addEventListener('change', (e) => {
            if (this._isFile()) {
                this._syncFormValue();
                this._updateValidity();
            }
            this._updateValidity();
            this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
        });
    }

    attributeChangedCallback(name, oldValue, newValue) {
        if (!this.inputEl || !this.labelEl) return;

        switch (name) {
            case 'value':
                if (this.inputEl.value !== newValue) this.inputEl.value = newValue;
                this._syncFormValue();
                this._updateValidity();
                break;
            case 'id':
                this.inputEl.id = newValue;
                break;
            case 'label':
                this.labelEl.textContent = newValue;
                break;
            case 'type':
            case 'autocomplete':
            case 'multiline':
                this._syncElementType();
                this._syncAllAttributesToControl();
                this._syncFormValue();
                this._updateValidity();
                break;
            case 'name':
            case 'required':
            case 'placeholder':
            case 'rows':
            case 'disabled':
            case 'filled':
            case 'list':
            case 'accept':
                this._syncAllAttributesToControl();
                this._updateValidity();
                break;
        }
    }

    _isFile() {
        return (this.getAttribute('type') || '').toLowerCase() === 'file';
    }

    _isMultiline() {
        const type = (this.getAttribute('type') || '').toLowerCase();
        return this.hasAttribute('multiline') || type === 'textarea';
    }

    _syncElementType() {
        const wantTextarea = this._isMultiline();
        const isTextarea = this.inputEl?.tagName?.toLowerCase() === 'textarea';

        if (!this.inputEl) return;
        if (wantTextarea === isTextarea) return;

        const next = wantTextarea ? document.createElement('textarea') : document.createElement('input');
        next.className = this.inputEl.className;

        if (!wantTextarea) {
            const type = this.getAttribute('type');
            next.type = type && type.toLowerCase() !== 'textarea' ? type : 'text';
        }

        next.value = this.inputEl.value ?? this.getAttribute('value') ?? '';
        next.placeholder = this.inputEl.placeholder || ' ';

        this.inputEl.replaceWith(next);
        this.inputEl = next;
    }

    _syncAllAttributesToControl() {
        if (!this.inputEl || !this.labelEl || !this.form) return;

        if (this.hasAttribute('label')) this.labelEl.textContent = this.getAttribute('label');
        if (!this._isFile() && this.hasAttribute('value') && this.inputEl.value !== this.getAttribute('value')) {
            this.inputEl.value = this.getAttribute('value');
        }

        if (this.hasAttribute('id')) this.inputEl.id = this.getAttribute('id');

        const placeholder = this.getAttribute('placeholder');
        if (!this._isFile()) {
            this.inputEl.placeholder = placeholder != null ? placeholder : ' ';
        } else {
            this.inputEl.removeAttribute('placeholder');
        }

        const disabled = this.hasAttribute('disabled');
        this.inputEl.disabled = disabled;

        const required = this.hasAttribute('required');
        this.inputEl.required = required;

        const autocomplete = this.getAttribute('autocomplete');
        if (autocomplete != null) this.inputEl.setAttribute('autocomplete', autocomplete);

        const name = this.getAttribute('name');
        if (name != null) this.inputEl.name = name;

        if (this._isMultiline()) {
            const rows = this.getAttribute('rows');
            if (rows != null) this.inputEl.rows = Number(rows) || 4;
        } else {
            const type = this.getAttribute('type');
            if (type) this.inputEl.type = type;
        }

        const list = this.getAttribute('list');
        if (list != null && !this._isMultiline() && !this._isFile()) this.inputEl.setAttribute('list', list);
        else this.inputEl.removeAttribute('list');

        const accept = this.getAttribute('accept');
        if (accept != null && this._isFile()) this.inputEl.setAttribute('accept', accept);
        else this.inputEl.removeAttribute('accept');

        if (this.hasAttribute('filled')) this.form.classList.add('filled');
        else this.form.classList.remove('filled');
    }

    _syncFormValue() {
        if (!this._internals) return;
        if (this._isFile()) {
            const file = this.inputEl?.files?.[0] ?? null;
            this._internals.setFormValue(file);
            return;
        }

        const val = this.inputEl?.value ?? '';
        this._internals.setFormValue(val);
    }

    _updateValidity() {
        if (!this._internals) return;

        const required = this.hasAttribute('required');
        const disabled = this.hasAttribute('disabled');
        const val = this._isFile()
            ? (this.inputEl?.files?.[0] ? '__file__' : '')
            : (this.inputEl?.value ?? '').trim();

        if (disabled) {
            this._internals.setValidity({});
            return;
        }

        if (required && !val) {
            this._internals.setValidity({ valueMissing: true }, 'Please fill out this field.', this.inputEl);
        } else {
            this._internals.setValidity({});
        }
    }

    formResetCallback() {
        this.value = '';
        if (this.inputEl) this.inputEl.value = '';
        this._syncFormValue();
        this._updateValidity();
    }

    formDisabledCallback(disabled) {
        if (!this.inputEl) return;
        this.inputEl.disabled = disabled;
        if (disabled) this.setAttribute('disabled', '');
        else this.removeAttribute('disabled');
    }

    get value() {
        return this.inputEl.value;
    }

    set value(val) {
        this.setAttribute('value', val);
    }
}

customElements.define("md-input", Input);