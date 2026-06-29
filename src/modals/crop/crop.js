import { api } from '/src/scripts/api.js';
import { storage } from '/src/scripts/storage.js';
import { toast } from '/src/components/md-toast.js';
import { start, showImage, startCropping, getCroppedImageSrc } from '/src/scripts/cropper.js';

export default function cropperModal(params, closeThisModal, modalWrapper) {
    const root = modalWrapper;
    const type = params.type; // 'pfp' | 'banner'
    const onSaved = params.onSaved;

    const title = root.querySelector('#cropper-title');
    const hint = root.querySelector('#cropper-hint');
    const canvas = root.querySelector('#cropper-canvas');
    const emptyState = root.querySelector('#cropper-empty');
    const fileInput = root.querySelector('#cropper-file-input');
    const pickBtn = root.querySelector('#cropper-pick');
    const cropBtn = root.querySelector('#cropper-crop');
    const cancelBtn = root.querySelector('#cropper-cancel');
    const saveBtn = root.querySelector('#cropper-save');

    const isPfp = type === 'pfp';
    const ratio = isPfp ? 1 : (9 / 16);
    const endpoint = `/users/${storage.get('user')}/${isPfp ? 'picture' : 'banner'}`;

    title.textContent = isPfp ? 'Change Picture' : 'Change Banner';

    let imageLoaded = false;
    let cropping = false;

    start(canvas, ratio);

    pickBtn.addEventListener('click', () => fileInput.click());

    fileInput.addEventListener('change', () => {
        const file = fileInput.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            showImage(e.target.result, () => {
                emptyState.classList.add('hidden');
                imageLoaded = true;

                const started = startCropping();
                if (started) {
                    cropping = true;
                    cropBtn.textContent = 'Apply';
                    hint.textContent = 'Drag selection to position · Corner handle to resize';
                } else {
                    hint.textContent = 'Drag to move · Corner to resize';
                }

                cropBtn.removeAttribute('disabled');
                saveBtn.removeAttribute('disabled');
            });
        };
        reader.readAsDataURL(file);
    });

    cropBtn.addEventListener('click', () => {
        if (!imageLoaded) return;

        if (!cropping) {
            const started = startCropping();
            if (started) {
                cropping = true;
                cropBtn.textContent = 'Apply';
                hint.textContent = 'Drag selection to position · Corner handle to resize';
            }
        } else {
            getCroppedImageSrc();
            cropping = false;
            cropBtn.textContent = 'Crop';
            hint.textContent = 'Drag to move · Corner to resize';
        }
    });

    cancelBtn.addEventListener('click', closeThisModal);

    saveBtn.addEventListener('click', async () => {
        if (!imageLoaded) return;

        const dataUrl = getCroppedImageSrc();
        if (!dataUrl) return;

        if (cropping) {
            cropping = false;
            cropBtn.textContent = 'Crop';
        }

        saveBtn.setAttribute('disabled', '');
        pickBtn.setAttribute('disabled', '');
        cropBtn.setAttribute('disabled', '');

        try {
            const blob = await (await fetch(dataUrl)).blob();
            const fieldName = isPfp ? 'picture' : 'banner';
            const fileName = isPfp ? 'pfp.png' : 'banner.png';

            const formData = new FormData();
            formData.append(fieldName, blob, fileName);

            const res = await fetch(`https://api.wasteof.money${endpoint}`, {
                method: 'PUT',
                headers: { Authorization: storage.get('token') },
                body: formData,
            });

            if (!res.ok) {
                console.error('Upload failed:', await res.text());
                throw new Error(`Upload failed (${res.status})`);
            }

            toast.show({ text: isPfp ? 'Profile picture updated!' : 'Banner updated!' });
            onSaved?.();
            closeThisModal();
        } catch (err) {
            toast.show({ text: err.message || 'Upload failed.' });
            saveBtn.removeAttribute('disabled');
            pickBtn.removeAttribute('disabled');
            cropBtn.removeAttribute('disabled');
        }
    });

    return () => { };
}
