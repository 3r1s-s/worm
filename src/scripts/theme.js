import { storage } from "/src/scripts/storage.js";

export const THEME_COLORS = [
    { id: 'default', label: 'Default', prefix: '' },
    { id: 'blue', label: 'Blue', prefix: 'boring' },
    { id: 'teal', label: 'Teal', prefix: 'teal' },
    { id: 'purple', label: 'Purple', prefix: 'purple' },
    { id: 'green', label: 'Green', prefix: 'green' },
    { id: 'grey', label: 'Grey', prefix: 'grey' },
];

const ALL_THEME_CLASSES = ['light', 'dark', ...THEME_COLORS
    .filter(c => c.prefix)
    .flatMap(c => [`${c.prefix}-light`, `${c.prefix}-dark`])];

export function getBaseTheme() {
    const savedTheme = storage.get('theme') || 'system';
    return savedTheme === 'system'
        ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
        : savedTheme;
}

export function getThemeColor() {
    return THEME_COLORS.find(c => c.id === storage.get('theme-color')) || THEME_COLORS[0];
}

export function applyTheme() {
    const baseTheme = getBaseTheme();
    const { prefix } = getThemeColor();
    const finalTheme = prefix ? `${prefix}-${baseTheme}` : baseTheme;

    document.documentElement.classList.remove(...ALL_THEME_CLASSES);
    document.documentElement.classList.add(finalTheme);
}
