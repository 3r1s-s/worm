import { sourceColorFromImage, hexFromArgb } from "@material/material-color-utilities";

export function uploadImage() {
    return new Promise((resolve, reject) => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';

        input.onchange = () => {
            const file = input.files[0];
            if (!file) return reject('No file selected');

            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(file);
        };

        input.click();
    });
}

export function pickImageFile() {
    return new Promise((resolve, reject) => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';

        input.onchange = () => {
            const file = input.files[0];
            if (!file) return reject('No file selected');
            resolve(file);
        };

        input.oncancel = () => {
            reject('No file selected');
        };

        input.click();
    });
}

export async function uploadToImgBB(file, apiKey) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
        const form = new FormData();
        form.append('image', file);
        const res = await fetch(`https://api.imgbb.com/1/upload?key=${apiKey}`, {
            method: 'POST',
            body: form,
            signal: controller.signal,
        });
        if (!res.ok) throw new Error('ImgBB upload failed');
        const json = await res.json();
        return json.data.url;
    } finally {
        clearTimeout(timer);
    }
}

export async function getAvgColor(imageUrl) {
    console.log(imageUrl);

    return new Promise((resolve, reject) => {
        const image = new Image();

        image.crossOrigin = "Anonymous";

        image.onload = async () => {
            try {
                const dominantArgb = await sourceColorFromImage(image);
                resolve(hexFromArgb(dominantArgb));
            } catch (err) {
                reject(new Error("Color extraction failed: " + err.message));
            }
        };

        image.onerror = (err) => {
            reject(new Error("Failed to load image from URL structure: " + imageUrl));
        };

        image.src = imageUrl;
    });
}