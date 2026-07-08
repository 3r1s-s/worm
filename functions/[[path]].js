// functions/[[path]].js

function cleanContent(html) {
    return html.replace(/<img[^>]*>/gi, "").replace(/<[^>]+>/g, "");
}

function escapeHtml(str) {
    return str
        .replace(/&/g, "&amp;")
        .replace(/"/g, "&quot;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}

function setMeta(html, property, content) {
    const tag = `<meta property="${property}" content="${content}">`;
    const regex = new RegExp(
        `<meta\\s+property=["']${property}["'][^>]*>`,
        "i"
    );
    return regex.test(html)
        ? html.replace(regex, tag)
        : html.replace("</head>", `${tag}\n</head>`);
}

export async function onRequest(context) {
    const { request, next } = context;
    const userAgent = request.headers.get("user-agent") || "";
    const url = new URL(request.url);

    // Only run on profile and post pages
    const isProfile = /^\/@[^/]+$/.test(url.pathname);
    const isPost = /^\/posts\/[^/]+$/.test(url.pathname);

    if (!isProfile && !isPost) {
        return next();
    }


    const isBot = /bot|discord|twitter|linkedin|facebook|slack|telegram|curl/i.test(userAgent);
    // const isBot = true;

    if (!isBot) {
        return next();
    }

    const pathParts = url.pathname.split('/');

    if (pathParts[1] === 'posts' && pathParts[2]) {
        const postId = pathParts[2];

        const response = await fetch(`https://api.wasteof.money/posts/${postId}`);
        const postData = await response.json();

        console.log("before next");
        const res = await next();
        let html = await res.text();

        const description = escapeHtml(
            `${cleanContent(postData.content).substring(0, 100)}\n\n${postData.loves} Loves | ${postData.comments} Comments`
        );

        console.log(description);

        html = setMeta(html, "og:title", escapeHtml(`worm.eris.cafe - @${postData.poster.name}`));
        html = setMeta(html, "og:description", description);
        html = setMeta(html, "og:image", `https://api.wasteof.money/users/${postData.poster.name}/picture`);
        html = setMeta(html, "og:type", "article");
        html = setMeta(html, "og:url", `https://worm.eris.cafe/post/${postData._id}`);

        return new Response(html, {
            headers: { 'Content-Type': 'text/html' }
        });
    }

    if (pathParts[1] && pathParts[1].startsWith('@')) {
        const username = pathParts[1].slice(1);

        const response = await fetch(`https://api.wasteof.money/users/${username}?includeHasMedia=true`);
        const userData = await response.json();

        const res = await next();
        let html = await res.text();

        // bios arent html
        const description = `${userData.bio}\n\n${userData.stats.followers} Followers | ${userData.stats.following} Following`;

        html = setMeta(html, "og:title", `worm.eris.cafe - @${userData.name}`);
        html = setMeta(html, "og:description", description);

        if (userData.custom_picture) {
            html = setMeta(
                html,
                "og:image",
                `https://api.wasteof.money/users/${userData.name}/picture`
            );
        }

        html = setMeta(html, "og:type", "profile");
        html = setMeta(html, "og:url", `https://worm.eris.cafe/@${userData.name}`);

        return new Response(html, {
            headers: { 'Content-Type': 'text/html' }
        });
    }

    return next();
}