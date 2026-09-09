// # to h2
// ** to strong
// * to em
// __ to underline
// ~ to strikethrough
// == to highlight
// > to quote
// - to list
// 1. to numbered list
// ` to code
// ``` to code block

export default function parse(markdown) {
    let html = markdown;

    html = html.replace(/^# (.*)$/gm, "<h2>$1</h2>");

    html = html.replace(/\*\*(.*?)\*\*/gm, "<strong>$1</strong>");
    html = html.replace(/\*(.*?)\*/gm, "<em>$1</em>");
    html = html.replace(/__(.*?)__/gm, "<u>$1</u>");
    html = html.replace(/~~(.*?)~~/gm, "<s>$1</s>");
    html = html.replace(/==(.*?)==/gm, "<mark>$1</mark>");

    html = html.replace(/^>(.*)$/gm, "<blockquote>$1</blockquote>");
    html = html.replace(/^- (.*)$/gm, "<li>$1</li>");
    html = html.replace(/^\d+\. (.*)$/gm, "<li>$1</li>");
    html = html.replace(/^```(.*?)```$/gm, "<pre>$1</pre>");
    html = html.replace(/`(.*)`/gm, "<code>$1</code>");

    const blockTags = /^<(h[1-6]|p|ul|ol|li|blockquote|pre|div|img|a|figure|hr|table|thead|tbody|tr|th|td)\b/i;

    // html = html
    //     .split('\n')
    //     .map(line => (line.trim() && !blockTags.test(line.trim()) ? `<p>${line}</p>` : line))
    //     .join('\n');

    return html;
}