import { timeAgo } from "../scripts/utils.js";
import { loveCache, checkLoveState, cacheUser } from "../scripts/api.js";

function isContentEmpty(content) {
    if (!content) return true;
    const stripped = content.replace(/<[^>]*>/g, '').trim();
    if (stripped.length > 0) return false;
    if (/<(img|video|audio|iframe)\b/i.test(content)) return false;
    return true;
}

export async function PostCard(post, isRepost = false, repostHeaderUser = null) {
    if (!post) {
        return `
            <div class="post ${isRepost ? 'repost' : ''}">
                <div class="post-container">
                    ${repostHeaderUser ? `
                        <div class="post-repost-header">
                            <a class="mention button" onclick="event.preventDefault()" href="/@${repostHeaderUser}">@${repostHeaderUser}</a> reposted <md-icon name="repost" width="14" height="14"></md-icon>
                        </div>
                    ` : ''}
                    <div class="post-content"><p style="font-style: italic; opacity: 0.7;">this post was deleted :(</p></div>
                </div>
            </div>
        `;
    }

    if (post.poster) {
        cacheUser(post.poster.name, post.poster);
    }

    if (!isRepost && post.repost !== undefined && isContentEmpty(post.content)) {
        const posterName = typeof post.poster === 'string' ? post.poster : post.poster?.name;
        return await PostCard(post.repost, false, repostHeaderUser || posterName);
    }

    if (!isRepost) {
        await checkLoveState(post._id);
    }
    let repostHtml = '';

    if (post.repost && !isRepost) {
        repostHtml = await PostCard(post.repost, true);
    } else if (post.repost === null && !isRepost) {
        repostHtml = `
            <div class="post repost">
                <div class="post-content"><p style="font-style: italic; opacity: 0.7;">this post was deleted :(</p></div>
            </div>
        `;
    }

    let actionsHtml = `
        <div class="post-loves post-action ${loveCache[post._id] ? 'loved' : ''}" data-action="love" data-id="${post._id}">
            <span class="action-icon">
                <svg width="18" height="19" viewBox="0 0 18 18" class="love">
                    <path d="M1.34375 7.53125L1.34375 7.54043C1.34374 8.04211 1.34372 8.76295 1.6611 9.65585C1.9795 10.5516 2.60026 11.5779 3.77681 12.7544C5.59273 14.5704 7.58105 16.0215 8.33387 16.5497C8.73525 16.8313 9.26573 16.8313 9.66705 16.5496C10.4197 16.0213 12.4074 14.5703 14.2232 12.7544C15.3997 11.5779 16.0205 10.5516 16.3389 9.65585C16.6563 8.76296 16.6563 8.04211 16.6562 7.54043V7.53125C16.6562 5.23466 15.0849 3.25 12.6562 3.25C11.5214 3.25 10.6433 3.78244 9.99228 4.45476C9.59009 4.87012 9.26356 5.3491 9 5.81533C8.73645 5.3491 8.40991 4.87012 8.00772 4.45476C7.35672 3.78244 6.47861 3.25 5.34375 3.25C2.9151 3.25 1.34375 5.23466 1.34375 7.53125Z"
                    stroke-width="1.75"></path>
                </svg>
            </span>
            <span class="count">${post.loves}</span>
            <md-ripple></md-ripple>
        </div>
        <div class="post-reposts post-action" data-action="repost" data-id="${post._id}">
            <span class="action-icon">
                <md-icon name="repost" style="margin-top:2px;"></md-icon>
            </span>
            <span class="count">${post.reposts}</span>
            <md-ripple></md-ripple>
        </div>
        <div class="post-comments post-action ${post.locked ? 'disabled' : ''}" data-action="comment" data-id="${post._id}" ${post.locked ? 'aria-disabled="true" title="Comments are locked"' : ''}>
            <span class="action-icon">
                <md-icon name="comment"></md-icon>
            </span>
            <span class="count">${post.comments}</span>
            <md-ripple></md-ripple>
        </div>
    `

    return `
        <div class="post ${isRepost ? 'repost' : ''} unfocused" id="${post._id}">
            <div class="pfp-container">
                <img src="https://api.wasteof.money/users/${post.poster.name}/picture" class="pfp" alt="">
            </div>
            <div class="post-container">
                ${repostHeaderUser ? `
                    <div class="post-repost-header">
                        <a class="mention button" onclick="event.preventDefault()" href="/@${repostHeaderUser}">@${repostHeaderUser}</a> reposted <md-icon name="repost" width="14" height="14"></md-icon>
                    </div>
                ` : ''}
                <div class="post-header">
                    <div class="post-author">
                        <a href="/@${post.poster.name}">@${post.poster.name}</a>
                    </div>
                    <div class="post-date"><a class="post-permalink" href="/posts/${post._id}">${timeAgo(post.time)}</a>${post.edited ? '<span class="post-edited-label"> · edited</span>' : ''}</div>
                </div>
                <div class="post-content">
                    ${formatPost(post.content)}
                </div>
                <div class="post-repost">
                    ${repostHtml}
                </div>
                ${!isRepost ? `<div class="post-actions">
                    ${actionsHtml}
                </div>` : ''}
            </div>
        </div>
    `;
}

// export function PostCardSkeleton() {
//     return `
//         <div class="post unfocused skeleton-post">
//             <div class="pfp-container">
//                 <div class="skeleton" style="width: 40px; height: 40px; border-radius: 50%;"></div>
//             </div>
//             <div class="post-container">
//                 <div class="post-header" style="margin-bottom: 8px;">
//                     <div class="post-author skeleton" style="width: 120px; height: 1em; border-radius: 4px;"></div>
//                 </div>
//                 <div class="post-content">
//                     <div class="skeleton" style="width: 100%; height: 1em; margin-bottom: 6px; border-radius: 4px;"></div>
//                     <div class="skeleton" style="width: 80%; height: 1em; margin-bottom: 6px; border-radius: 4px;"></div>
//                 </div>
//             </div>
//         </div>
//     `;
// }

export function formatPost(html) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");

    walk(doc.body);

    doc.body.querySelectorAll('p').forEach(p => {
        if (p.querySelector('p')) {
            const fragment = document.createDocumentFragment();
            while (p.firstChild) {
                fragment.appendChild(p.firstChild);
            }
            p.replaceWith(fragment);
        }
    });

    return doc.body.innerHTML;

    function walk(node) {
        for (let child of Array.from(node.childNodes)) {
            if (child.nodeType === Node.TEXT_NODE) {
                const replaced = formatText(child.textContent);

                if (replaced !== child.textContent) {
                    const temp = document.createElement("span");
                    temp.innerHTML = replaced;

                    child.replaceWith(...temp.childNodes);
                }
            } else if (child.nodeType === Node.ELEMENT_NODE) {
                if (['A', 'CODE', 'PRE', 'SCRIPT', 'STYLE'].includes(child.tagName)) {
                    continue;
                }
                if (child.tagName === 'IMG') {
                    const src = child.getAttribute('src');
                    child.getAttributeNames().forEach(attr => {
                        if (attr !== 'src') child.removeAttribute(attr);
                    });

                    if (src && src.startsWith('javascript:')) {
                        child.remove();
                        continue;
                    }
                }

                walk(child);
            }
        }
    }

    function formatText(text) {
        let result = text.replace(/(https?:\/\/[^\s<"']+)|@([a-zA-Z0-9_]+)|#([a-zA-Z0-9_]+)/g, (match, url, mention, tag) => {
            if (url) {
                let trailing = '';
                while (url.match(/[.,;:!?)]$/)) {
                    const char = url.slice(-1);
                    if (char === ')') {
                        let openCount = (url.match(/\(/g) || []).length;
                        let closeCount = (url.match(/\)/g) || []).length;
                        if (openCount >= closeCount) break;
                    }
                    trailing = char + trailing;
                    url = url.slice(0, -1);
                }
                return `<a href="${url}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()">${url}</a>${trailing}`;
            }
            if (mention) {
                return `<a class="mention button" onclick="event.preventDefault()" href="/@${mention}">@${mention}</a>`;
            }
            if (tag) {
                return `<span class="hashtag button" data-action="tag" data-id="${tag}">#${tag}</span>`;
            }
            return match;
        });

        if (result.includes('\n')) {
            if (!result.trim()) return result;
            return result.split('\n').map(line => `<p>${line}</p>`).join('');
        }
        return result;
    }
}
