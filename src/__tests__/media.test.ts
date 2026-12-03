import { describe, expect, it } from "vitest";
import { detectPinKind, videoEmbedSrc, youtubeId } from "../lib/media";
import { highlight, markdownToHtml as renderMarkdown } from "../lib/markdown";

describe("media links", () => {
  it("detects pin kinds", () => {
    expect(detectPinKind("https://example.com/a/photo.JPG?w=200")).toBe("image");
    expect(detectPinKind("https://images.unsplash.com/photo-123")).toBe("image");
    expect(detectPinKind("https://youtu.be/dQw4w9WgXcQ")).toBe("video");
    expect(detectPinKind("https://example.com/clip.mp4")).toBe("video");
    expect(detectPinKind("https://example.com/article")).toBe("link");
    expect(detectPinKind("#ff8800")).toBe("color");
    expect(detectPinKind("just a thought")).toBe("note");
    expect(detectPinKind("javascript:alert(1)")).toBe("note");
  });

  it("builds privacy-friendly embeds", () => {
    expect(youtubeId("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3")).toBe("dQw4w9WgXcQ");
    expect(videoEmbedSrc("https://www.youtube.com/shorts/abcdEFGH123")).toBe("https://www.youtube-nocookie.com/embed/abcdEFGH123");
    expect(videoEmbedSrc("https://vimeo.com/76979871")).toBe("https://player.vimeo.com/video/76979871");
    expect(videoEmbedSrc("https://example.com/x")).toBe("");
  });
});

describe("markdown extras", () => {
  // Sanitising (incl. the iframe host allowlist) needs a DOM and runs in the browser only.
  it("embeds a bare video or image link on its own line, but not links inside text", () => {
    const html = renderMarkdown("Look:\n\nhttps://youtu.be/dQw4w9WgXcQ\n\nhttps://example.com/a.png\n\nsee https://youtu.be/dQw4w9WgXcQ here");
    expect(html).toContain("youtube-nocookie.com/embed/dQw4w9WgXcQ");
    expect(html).toContain('<img src="https://example.com/a.png"');
    expect(html.match(/<iframe/g)).toHaveLength(1);
  });

  it("escapes code while highlighting it", () => {
    expect(highlight('const s = "<b>"; # not a comment in js', "js")).toBe(
      '<span class="tok-kw">const</span> s = <span class="tok-str">&quot;&lt;b&gt;&quot;</span>; # not a comment in js',
    );
    expect(highlight("x = 1 # note", "py")).toContain('<span class="tok-com"># note</span>');
  });

  it("renders callouts and labels code blocks", () => {
    const html = renderMarkdown("> [!TIP]\n> Use templates\n\n```js\nconst a = 1; // one\n```");
    expect(html).toContain("callout-tip");
    expect(html).toContain('data-lang="js"');
    expect(html).toContain("tok-kw");
  });

  it("supports ==highlight==", () => {
    expect(renderMarkdown("a ==b== c")).toContain("<mark>b</mark>");
  });
});
