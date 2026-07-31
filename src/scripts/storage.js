export const storage = (() => {
    let storageData = {};
    let storageName = 'worm-data';

    try {
        storageData = JSON.parse(localStorage.getItem(storageName) || '{}');
    } catch (e) {
        console.error(e);
    }

    return {
        get(key) {
            return storageData[key];
        },

        set(key, value) {
            storageData[key] = value;
            localStorage.setItem(storageName, JSON.stringify(storageData));
        },

        delete(key) {
            delete storageData[key];
            localStorage.setItem(storageName, JSON.stringify(storageData));
        },

        all() {
            return storageData;
        },

        clear() {
            storageData = {};
            localStorage.setItem(storageName, JSON.stringify(storageData));
        },

        settings: {
            get(key) {
                return storageData && storageData.settings && storageData.settings[key];
            },

            set(key, value) {
                if (!storageData.settings) {
                    storageData.settings = {};
                }
                storageData.settings[key] = value;
                localStorage.setItem(storageName, JSON.stringify(storageData));
            },

            delete(key) {
                if (storageData.settings) {
                    delete storageData.settings[key];
                    localStorage.setItem(storageName, JSON.stringify(storageData));
                }
            },

            all() {
                return storageData.settings || {};
            },

            clear() {
                if (storageData.settings) {
                    storageData.settings = {};
                    localStorage.setItem(storageName, JSON.stringify(storageData));
                }
            }
        },

        drafts: {
            all() {
                return storageData.drafts || [];
            },

            get(id) {
                return (storageData.drafts || []).find(d => d.id === id);
            },

            save(draft) {
                if (!storageData.drafts) storageData.drafts = [];

                const existing = draft.id && storageData.drafts.find(d => d.id === draft.id);
                const saved = existing
                    ? Object.assign(existing, draft, { updatedAt: Date.now() })
                    : { ...draft, id: crypto.randomUUID(), createdAt: Date.now(), updatedAt: Date.now() };

                if (!existing) storageData.drafts.push(saved);

                localStorage.setItem(storageName, JSON.stringify(storageData));
                return saved;
            },

            delete(id) {
                if (!storageData.drafts) return;
                storageData.drafts = storageData.drafts.filter(d => d.id !== id);
                localStorage.setItem(storageName, JSON.stringify(storageData));
            },
        },
    };
})();

export const settings = storage.settings;