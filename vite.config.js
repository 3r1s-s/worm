import { defineConfig } from 'vite'

export default defineConfig({
    plugins: [sfcPlugin()],
    server: {
        port: 8000,
    },
    preview: {
        port: 8000,
    }
})

function sfcPlugin() {
    return {
        name: 'vite-plugin-sfc',
        enforce: 'pre',
        transform(code, id) {
            const cleanId = id.split('?')[0];
            const isComponent = cleanId.endsWith('.sfc') && (cleanId.includes('/src/pages/') || cleanId.includes('/src/modals/'));

            if (isComponent && code.includes('export const template =')) {
                return null;
            }

            if (isComponent) {
                const scriptRegex = /<script(?![^>]*\bsrc\b)[^>]*>([\s\S]*?)<\/script>/i;
                const styleRegex = /<style[^>]*>([\s\S]*?)<\/style>/i;
                const titleRegex = /<title[^>]*>([\s\S]*?)<\/title>/i;

                const scriptMatch = code.match(scriptRegex);
                const styleMatch = code.match(styleRegex);
                const titleMatch = code.match(titleRegex);

                let script = scriptMatch?.[1]?.trim() ?? '';
                let style = styleMatch?.[1]?.trim() ?? '';
                let title = titleMatch?.[1]?.trim() ?? '';

                let template = code
                    .replace(/<script[^>]*>[\s\S]*?<\/script>/ig, '')
                    .replace(/<style[^>]*>[\s\S]*?<\/style>/ig, '')
                    .replace(/<title[^>]*>[\s\S]*?<\/title>/ig, '')
                    .trim();

                if (style) {
                    style = style
                        .replace(/\s+/g, ' ')
                        .replace(/\s*([\{\}\:\;\,])\s*/g, '$1')
                        .trim();
                }

                if (template) {
                    template = template
                        .replace(/>\s+</g, '><')
                        .replace(/[\r\n]+/g, ' ')
                        .replace(/\s{2,}/g, ' ')
                        .trim();
                }

                if (title) {
                    title = title.replace(/[\r\n]+/g, ' ').trim();
                }

                let outputCode = script + '\n';
                outputCode += `\nexport const template = ${JSON.stringify(template)};\n`;
                outputCode += `export const style = ${JSON.stringify(style)};\n`;
                outputCode += `export const title = ${JSON.stringify(title)};\n`;

                return {
                    code: outputCode,
                    map: null
                };
            }
        }
    };
}