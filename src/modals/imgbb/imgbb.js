import { storage } from '../../scripts/storage.js';
import { modals } from '../../components/md-modals.js';

const STORAGE_KEY = 'ibb-api-key';

export default function imgbbModal(params, closeThisModal, modalWrapper) {
    const root = modalWrapper;

    const title = root.querySelector('#ibb-title');
    const closeBtn = root.querySelector('#ibb-close');
    const listView = root.querySelector('#ibb-list-view');
    const addView = root.querySelector('#ibb-add-view');
    const keyRow = root.querySelector('#ibb-key-row');
    const keyDisplay = root.querySelector('#ibb-key-display');
    const emptyEl = root.querySelector('#ibb-empty');
    const removeBtn = root.querySelector('#ibb-remove-key');
    const backBtn = root.querySelector('#ibb-back');
    const addBtn = root.querySelector('#ibb-add-btn');
    const saveBtn = root.querySelector('#ibb-save-btn');
    const keyInput = root.querySelector('#ibb-key-input');
    const errorEl = root.querySelector('#ibb-error');

    function maskKey(key) {
        if (!key) return '';
        const visible = key.slice(-4);
        return '•'.repeat(Math.max(0, key.length - 4)) + visible;
    }

    function setMode(mode) {
        const adding = mode === 'add';

        title.textContent = adding ? 'Add API Key' : 'Manage ImgBB';
        listView.style.display = adding ? 'none' : '';
        addView.style.display = adding ? '' : 'none';
        backBtn.style.display = adding ? '' : 'none';
        saveBtn.style.display = adding ? '' : 'none';

        if (!adding) {
            const key = storage.get(STORAGE_KEY);
            const hasKey = !!key;
            keyRow.style.display = hasKey ? '' : 'none';
            emptyEl.style.display = hasKey ? 'none' : '';
            addBtn.style.display = hasKey ? 'none' : '';
            if (hasKey) keyDisplay.textContent = maskKey(key);
        } else {
            addBtn.style.display = 'none';
            errorEl.textContent = '';
            keyInput.value = '';
            requestAnimationFrame(() => keyInput.focus());
        }
    }

    function saveKey() {
        const key = keyInput.value.trim();
        if (!key) {
            errorEl.textContent = 'Please enter an API key.';
            return;
        }
        storage.set(STORAGE_KEY, key);
        setMode('list');
    }

    function removeKey() {
        modals.open('alert', {
            title: 'Remove API Key',
            message: 'Remove your ImgBB API key from this device?',
            cancel: 'Cancel',
            okLabel: 'Remove',
            onConfirm: () => {
                storage.delete(STORAGE_KEY);
                setMode('list');
            }
        });
    }

    closeBtn.addEventListener('click', closeThisModal);
    addBtn.addEventListener('click', () => setMode('add'));
    backBtn.addEventListener('click', () => setMode('list'));
    saveBtn.addEventListener('click', saveKey);
    removeBtn.addEventListener('click', removeKey);
    addView.addEventListener('submit', (e) => { e.preventDefault(); saveKey(); });

    const initialKey = storage.get(STORAGE_KEY);
    setMode(initialKey ? 'list' : 'add');

    return () => { };
}
