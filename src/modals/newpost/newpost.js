import { storage } from "/src/scripts/storage.js";
import { api } from "/src/scripts/api.js";
import { sanitize } from "/src/scripts/utils.js";
import { modals } from "/src/components/md-modals.js";
import { toast } from "/src/components/md-toast.js";
import { router } from "/src/scripts/router.js";
import { PostCard } from "/src/components/w-post.js";
import { pickImageFile, uploadToImgBB } from "/src/scripts/image.js";

import parse from "/src/scripts/markdown.js";

export default function newpostModal(params, closeThisModal, modalWrapper) {
    const root = modalWrapper || document;
    const isComment = !!params?.postId;
    const isWall = !!params?.wallUsername;
    const isWallReply = isWall && !!params?.parentId;
    const isRepost = !!params?.repostId;
    const isEdit = !!params?.editId;

    const draftType = isEdit ? null : isComment ? 'comment' : isWall ? 'wall' : isRepost ? 'repost' : 'post';
    const draftContext = isComment
        ? { postId: params.postId, parentId: params.parentId ?? null }
        : isWall
            ? { wallUsername: params.wallUsername, parentId: params.parentId ?? null }
            : isRepost
                ? { repostId: params.repostId }
                : {};
    let currentDraftId = null;

    function hasContent() {
        return !!input?.value?.trim() || images.length > 0;
    }

    function matchesContext(draft) {
        return draft.type === draftType && JSON.stringify(draft.context || {}) === JSON.stringify(draftContext);
    }

    function saveDraft() {
        const draft = storage.drafts.save({
            id: currentDraftId,
            type: draftType,
            context: draftContext,
            text: input?.value || '',
            images: [...images],
        });
        currentDraftId = draft.id;
        return draft;
    }

    function updateDismissible() {
        if (isEdit || !modalWrapper) return;
        modalWrapper.dismissible = !hasContent();
    }

    function attemptClose() {
        if (isEdit || !hasContent()) {
            closeThisModal();
            return;
        }
        modals.open('alert', {
            title: 'Save draft?',
            message: "You've got unsaved content. Save it as a draft, or discard it?",
            cancel: 'Keep editing',
            secondaryLabel: 'Discard',
            onSecondary: () => closeThisModal(),
            okLabel: 'Save draft',
            onConfirm: () => {
                saveDraft();
                closeThisModal();
            },
        });
    }

    root.querySelector('#close-modal')?.addEventListener('click', attemptClose);
    modalWrapper?.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            e.stopPropagation();
            e.preventDefault();
            attemptClose();
        }
    });

    const draftsBtn = root.querySelector('#drafts-button');
    if (draftsBtn) {
        if (isEdit) {
            draftsBtn.style.display = 'none';
        } else {
            draftsBtn.addEventListener('click', () => {
                modals.open('drafts', {
                    drafts: storage.drafts.all().filter(matchesContext),
                    onSelect: (draft) => {
                        if (input) {
                            input.value = draft.text || '';
                            requestAnimationFrame(() => {
                                input.style.height = '24px';
                                input.style.height = `${input.scrollHeight}px`;
                            });
                        }
                        images.length = 0;
                        images.push(...(draft.images || []));
                        renderAttachments();
                        currentDraftId = draft.id;
                        updateDismissible();
                    },
                });
            });
        }
    }

    const username = storage.get('user');
    const pfp = root.querySelector('#pfp');
    if (pfp) pfp.src = `https://api.wasteof.money/users/${username}/picture`;
    const usernameSpan = root.querySelector('#username');
    if (usernameSpan) usernameSpan.innerText = `@${username}`;

    const input = root.querySelector('.post-input');
    if (input) {
        input.placeholder = isComment || isWallReply
            ? 'Write a comment...'
            : isWall
                ? `Write on @${params.wallUsername}'s wall...`
                : isRepost
                    ? 'What do you think about this post?'
                    : "What's happening?";
        input.addEventListener('input', () => {
            input.style.height = '24px';
            input.style.height = `${input.scrollHeight}px`;
            updateDismissible();
        });
        input.addEventListener('keydown', (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                e.preventDefault();
                submitBtn?.click();
            }
        });
    }

    const submitBtn = root.querySelector('#open-another-modal');
    if (submitBtn) submitBtn.textContent = isComment || isWallReply ? 'Reply' : isRepost ? 'Repost' : isEdit ? 'Save' : 'Post';

    // Post preview (comment/wall reply = above input, repost = below attachments)
    if (isComment || isWallReply || isRepost) {
        const container = root.querySelector(isComment || isWallReply ? '#post-preview' : '#repost-preview');
        if ((isComment || isWallReply) && params.parentPreview) {
            container.innerHTML = `
                <div class="newpost-preview-label">Replying to</div>
                <div class="newpost-comment-preview-card">
                    <span class="newpost-comment-preview-author">@${params.parentPreview.author}</span>
                    <div class="newpost-comment-preview-content post-content">${params.parentPreview.contentHtml}</div>
                </div>
            `;
        } else {
            const previewId = isComment ? params.postId : params.repostId;
            const label = isComment ? 'Replying to' : 'Reposting';
            if (previewId) loadPreview(previewId, container, label);
        }
    }

    // Image attachments
    const images = [];
    const attachmentsContainer = root.querySelector('.newpost-attachments');
    const appendImageBtn = root.querySelector('#append-image');

    // if (isComment && appendImageBtn) appendImageBtn.style.display = 'none';
    // wo.m actually does support images in comments

    function renderAttachments() {
        if (!attachmentsContainer) return;
        attachmentsContainer.innerHTML = '';
        images.forEach((url, i) => {
            const el = document.createElement('div');
            el.className = 'newpost-attachment';
            el.style.backgroundImage = `url('${url}')`;

            const removeBtn = document.createElement('button');
            removeBtn.className = 'newpost-remove-attachment';
            removeBtn.innerHTML = '<md-icon name="close" width="12px" height="12px"></md-icon>';
            removeBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                images.splice(i, 1);
                renderAttachments();
            });

            el.appendChild(removeBtn);
            attachmentsContainer.appendChild(el);
        });
        updateDismissible();
    }

    if (isEdit && params.editContent) {
        const { text, images: existingImages } = parsePostContent(params.editContent);
        if (input && text) {
            input.value = text;
            requestAnimationFrame(() => {
                input.style.height = '24px';
                input.style.height = `${input.scrollHeight}px`;
            });
        }
        images.push(...existingImages);
        renderAttachments();
    }

    appendImageBtn?.addEventListener('click', () => {
        modals.open('prompt', {
            title: 'Attach an image',
            placeholder: 'https://',
            confirmLabel: 'Attach',
            onConfirm: (url) => {
                images.push(url);
                renderAttachments();
            },
            ...(storage.get('ibb-api-key') && {
                specialLabel: 'Upload Image',
                onSpecial: () => {
                    modals.open('working', {
                        label: 'Uploading...',
                        dismissible: false,
                        onDismiss: () => { },
                    });

                    pickImageFile().then((file) => {
                        if (!file) {
                            console.log('aaa');
                            modals.closeLast();
                            return;
                        };
                        uploadToImgBB(file, storage.get('ibb-api-key')).then((url) => {
                            images.push(url);
                            renderAttachments();
                            modals.closeLast();
                        }).catch((err) => {
                            modals.closeLast();
                            toast.show({ text: err.name === 'AbortError' ? 'Upload timed out' : 'Failed to upload image' });
                        });
                    }).catch(() => {
                        modals.closeLast();
                    });
                }
            })
        });
    });

    submitBtn?.addEventListener('click', async () => {
        const content = input?.value?.trim();
        const isEmpty = !content && images.length === 0;

        if (isEmpty && !isRepost) {
            modals.open('alert', { title: 'Post cannot be blank!' });
            return;
        }

        const imgHtml = images.map(url => `<img src="${url}">`).join('');

        let html = sanitize(content);
        if (storage.settings.get('enable-markdown')) {
            html = parse(html);
        }
        if (html) {
            // md does that automatially
            if (!storage.settings.get('enable-markdown')) {
                // posts without the <p> tag look weird so we add one
                html = `<p>${html}</p>`;
            }
            html += imgHtml;
        } else {
            html = imgHtml;
        }

        submitBtn.disabled = true;
        await modals.open('working', {
            label: isEdit ? 'Saving...' : isComment || isWallReply ? 'Sending reply...' : isWall ? 'Posting to wall...' : isRepost ? 'Sending repost...' : 'Sending post...', dismissible: false,
            onDismiss: () => { submitBtn.disabled = false; },
        });

        try {
            if (isEdit) {
                await api(`/posts/${params.editId}`, {
                    method: 'PUT',
                    body: JSON.stringify({ post: html }),
                });
                modals.closeLast();
                closeThisModal();
                toast.show({ text: 'Post updated.' });
            } else if (isComment) {
                const comment = await api(`/posts/${params.postId}/comments`, {
                    method: 'POST',
                    body: JSON.stringify({ content: html, parent: params.parentId ?? null }),
                });
                if (currentDraftId) storage.drafts.delete(currentDraftId);
                modals.closeLast();
                closeThisModal();
                toast.show({
                    text: 'Comment posted.',
                    button: { label: 'View', action: () => router.navigate(`/posts/${params.postId}#comments-${comment.id}`) },
                });
            } else if (isWall) {
                const comment = await api(`/users/${encodeURIComponent(params.wallUsername)}/wall`, {
                    method: 'POST',
                    body: JSON.stringify({ content: html, parent: params.parentId ?? null }),
                });
                if (currentDraftId) storage.drafts.delete(currentDraftId);
                const commentId = comment.id || comment._id || comment.comment?.id || comment.comment?._id;
                modals.closeLast();
                closeThisModal();
                toast.show({
                    text: isWallReply ? 'Reply posted.' : 'Wall post sent.',
                    button: commentId ? { label: 'View', action: () => router.navigate(`/@${params.wallUsername}/wall#wallcomment-${commentId}`) } : undefined,
                });
            } else {
                const body = isRepost
                    ? { post: html, repost: params.repostId }
                    : { post: html };
                const post = await api('/posts', {
                    method: 'POST',
                    body: JSON.stringify(body),
                });
                if (currentDraftId) storage.drafts.delete(currentDraftId);
                modals.closeLast();
                closeThisModal();
                toast.show({
                    text: isRepost ? 'Repost sent!' : 'Post sent!',
                    button: { label: 'View', action: () => router.navigate(`/posts/${post.id}`) },
                });
            }
        } catch (err) {
            console.error('Failed to submit:', err);
            modals.closeLast();
        }
    });

    return () => { };
}

function parsePostContent(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    let textLines = [];

    doc.body.childNodes.forEach(node => {
        if (node.nodeType === Node.ELEMENT_NODE) {
            const tag = node.tagName.toLowerCase();
            const content = node.textContent.trim();

            if (!content) return;

            switch (tag) {
                case 'li':
                    textLines.push(`- ${content}`);
                    break;
                case 'blockquote':
                    textLines.push(`> ${content}`);
                    break;
                case 'strong':
                    textLines.push(`**${content}**`);
                    break;
                case 'em':
                    textLines.push(`*${content}*`);
                    break;
                case 'mark':
                    textLines.push(`==${content}==`);
                    break;
                case 's':
                    textLines.push(`~~${content}~~`);
                    break;
                case 'u':
                    textLines.push(`__${content}__`);
                    break;
                case 'h2':
                    textLines.push(`# ${content}`);
                    break;
                case 'code':
                    textLines.push(`\`${content}\``);
                    break;
                case 'pre':
                    textLines.push(`\`\`\`${content}\`\`\``);
                    break;
                default:
                    textLines.push(content);
            }
        }

        else if (node.nodeType === Node.TEXT_NODE) {
            const content = node.textContent.trim();
            if (content) textLines.push(content);
        }
    });

    const text = textLines.join('\n');
    const images = Array.from(doc.body.querySelectorAll('img')).map(img => img.src);

    return {
        text,
        images,
    };
}

async function loadPreview(postId, container, label) {
    if (!container) return;

    container.innerHTML = `<div class="newpost-preview-label">${label}</div><div class="newpost-preview-loading"><md-loader></md-loader></div>`;

    try {
        const post = await api('/posts/' + postId);
        if (container.isConnected) {
            const previewHtml = await PostCard(post, true);
            container.innerHTML = `<div class="newpost-preview-label">${label}</div>${previewHtml}`;
        }
    } catch {
        if (container.isConnected) container.innerHTML = '';
    }
}
