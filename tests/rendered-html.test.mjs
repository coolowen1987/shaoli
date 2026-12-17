import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";
import { marked } from "marked";

const projectRoot = new URL("../", import.meta.url);
const syllabusFiles = [
  "zju_cp_syllabus.pdf",
  "zju_cp_syllabus_e_translate.pdf",
  "zju_cpi_syllabus.pdf",
  "zju_cpi_syllabus_e_translate.pdf",
  "zju_psr_syllabus2026.pdf",
  "syr_Syllabus_Intro_Political_Analysis.pdf",
  "zju_cp_simulation_chn.pdf",
  "zju_cp_simulation_eng.pdf",
];

async function renderedHtml(page = "") {
  const relative = page ? `../out/${page}/index.html` : "../out/index.html";
  return readFile(new URL(relative, import.meta.url), "utf8");
}

function markdownBody(source) {
  const normalized = source.replace(/^\uFEFF/, "");
  const closing = normalized.indexOf("\n---\n", 4);
  return closing === -1 ? normalized : normalized.slice(closing + 5);
}

test("static export renders the Markdown-driven academic pages", async () => {
  const [
    html,
    research,
    teaching,
    chineseHome,
    chineseResearch,
    chineseTeaching,
    contact,
    chineseContact,
    aboutSource,
    chineseAboutSource,
    newsSource,
    chineseNewsSource,
  ] = await Promise.all([
    renderedHtml(),
    renderedHtml("research"),
    renderedHtml("teaching"),
    renderedHtml("chn"),
    renderedHtml("chn/research"),
    renderedHtml("chn/teaching"),
    renderedHtml("contact"),
    renderedHtml("chn/contact"),
    readFile(new URL("../content/about.md", import.meta.url), "utf8"),
    readFile(new URL("../content/about_chn.md", import.meta.url), "utf8"),
    readFile(new URL("../content/news.md", import.meta.url), "utf8"),
    readFile(new URL("../content/news_chn.md", import.meta.url), "utf8"),
  ]);
  const expectedAboutHtml = await marked.parse(markdownBody(aboutSource), { gfm: true });
  const expectedChineseAboutHtml = await marked.parse(markdownBody(chineseAboutSource), { gfm: true });
  const expectedNewsHtml = await marked.parse(markdownBody(newsSource), { gfm: true });
  const expectedChineseNewsHtml = await marked.parse(markdownBody(chineseNewsSource), { gfm: true });

  assert.match(html, /<title>Welcome! · Academic Portfolio<\/title>/i);
  assert.match(html, /<h1[^>]*>Welcome!<\/h1>/i);
  assert.match(html, /Li Shao, a Political Scientest/i);
  assert.ok(html.includes(expectedAboutHtml));
  assert.match(html, /href="\/research\/"/i);
  assert.match(html, /href="\/teaching\/"/i);
  assert.match(html, /href="\/chn\/"[^>]*>中文<\/a>/i);
  assert.doesNotMatch(html, /href="\/(?:book|papers|data)\/"/i);
  assert.match(html, /src="\/profile\.jpg"/i);
  assert.match(html, /<section class="news-section"[^>]*aria-labelledby="news-title"/i);
  assert.match(html, /<h2 id="news-title">News<\/h2>/i);
  assert.ok(html.includes(expectedNewsHtml));
  assert.ok(html.indexOf('class="about-portrait"') < html.indexOf('class="news-section"'));
  assert.doesNotMatch(html, /<figcaption[^>]*>Profile<\/figcaption>/i);
  assert.doesNotMatch(html, /Read profile|Curriculum vitae/i);
  assert.doesNotMatch(html, /codex-preview|react-loading-skeleton|Your site is taking shape/i);
  assert.match(research, /<title>Research · Academic Portfolio<\/title>/i);
  assert.match(research, />Research</i);
  assert.match(research, /class="content-page content-page-research"/i);
  assert.match(research, /<a href="[^"]+">\[Link\]<\/a>/i);
  assert.doesNotMatch(research, /<\/a>\]/i);
  assert.match(chineseResearch, /<a href="[^"]+">\[Link\]<\/a>/i);
  assert.doesNotMatch(chineseResearch, /<\/a>\]/i);
  assert.doesNotMatch(research, /class="(?:page-hero|markdown-section)/i);
  assert.match(teaching, /class="content-page content-page-teaching"/i);
  for (const file of syllabusFiles) {
    assert.ok(teaching.includes(`href="../linkresource/${file}"`));
    assert.ok(chineseTeaching.includes(`href="../../linkresource/${file}"`));
  }
  assert.match(chineseHome, /<div id="top" lang="zh-CN">/i);
  assert.match(chineseHome, /class="about-hero"/i);
  assert.match(chineseHome, /class="about-hero-inner"/i);
  assert.match(chineseHome, /<h1[^>]*>欢迎！<\/h1>/i);
  assert.ok(chineseHome.includes(expectedChineseAboutHtml));
  assert.match(chineseHome, /<h2 id="news-title">新闻<\/h2>/i);
  assert.ok(chineseHome.includes(expectedChineseNewsHtml));
  assert.ok(chineseHome.indexOf('class="about-portrait"') < chineseHome.indexOf('class="news-section"'));
  assert.match(chineseHome, /href="\/"[^>]*>English<\/a>/i);
  assert.match(chineseResearch, /<title>研究 · 邵立<\/title>/i);
  assert.match(chineseResearch, />信息治理</i);
  assert.match(chineseTeaching, /class="content-page content-page-teaching"/i);
  assert.doesNotMatch(contact, /class="contact-details"/i);
  assert.doesNotMatch(chineseContact, /class="contact-details"/i);
});

test("teaching Markdown links every syllabus from the public site", async () => {
  const [teachingSource, chineseTeachingSource] = await Promise.all([
    readFile(new URL("../content/teaching.md", import.meta.url), "utf8"),
    readFile(new URL("../content/teaching_chn.md", import.meta.url), "utf8"),
  ]);
  const teachingHtml = await marked.parse(markdownBody(teachingSource), { gfm: true });
  const chineseTeachingHtml = await marked.parse(markdownBody(chineseTeachingSource), { gfm: true });

  for (const file of syllabusFiles) {
    assert.ok(teachingHtml.includes(`href="../linkresource/${file}"`));
    assert.ok(chineseTeachingHtml.includes(`href="../../linkresource/${file}"`));
    await access(new URL(`../public/linkresource/${file}`, import.meta.url));
  }
  assert.match(teachingHtml, /<li>Introduction to Comparative Politics[\s\S]*<ul>[\s\S]*Chinese Syllabus/i);
  assert.match(teachingHtml, /Parliament Simulation\(Chinese\)/i);
  assert.match(teachingHtml, /Parliament Simulation\(Translated in English\)/i);
  assert.match(
    teachingHtml,
    /<em>Sample syllabus, class evaluation and student comments are available upon request\.<\/em>/i,
  );
  assert.match(chineseTeachingHtml, /<em>课程大纲、课程评价及学生反馈可应要求提供。<\/em>/i);
});

test("keeps publication entries unchanged in the Chinese research Markdown", async () => {
  const [englishResearch, chineseResearch] = await Promise.all([
    readFile(new URL("../content/research.md", import.meta.url), "utf8"),
    readFile(new URL("../content/research_chn.md", import.meta.url), "utf8"),
  ]);
  const publicationLines = (source) =>
    markdownBody(source).split(/\r?\n/).filter((line) => line.startsWith("- "));

  assert.deepEqual(publicationLines(chineseResearch), publicationLines(englishResearch));
});

test("places the complete research map above both publication lists", async () => {
  const [englishPage, chinesePage, bibliography, englishMap, chineseMap] = await Promise.all([
    renderedHtml("research"),
    renderedHtml("chn/research"),
    readFile(new URL("../content/research.md", import.meta.url), "utf8"),
    readFile(new URL("../lib/research-map/en.json", import.meta.url), "utf8").then(JSON.parse),
    readFile(new URL("../lib/research-map/chn.json", import.meta.url), "utf8").then(JSON.parse),
  ]);

  for (const [page, heading] of [[englishPage, "Research map"], [chinesePage, "研究图谱"]]) {
    assert.ok(page.includes('<h2 id="research-map-title">' + heading + "</h2>"));
    assert.ok(page.indexOf('class="research-map"') < page.indexOf('class="markdown-body"'));
  }

  const publicationTitles = [...bibliography.matchAll(/^- .*? (?:“(.+?)”|\*([^*]+)\*\.?) /gm)]
    .map(([, article, book]) => (article ?? book).replace(/\.$/, ""));
  assert.deepEqual(englishMap.papers.map((paper) => paper.t).sort(), publicationTitles.sort());
  assert.deepEqual(chineseMap.papers, englishMap.papers);
  assert.deepEqual(chineseMap.links, englishMap.links);
  const themeColors = englishMap.themes.map(({ color }) => color.toLowerCase());
  assert.equal(new Set(themeColors).size, englishMap.themes.length);
  assert.deepEqual(chineseMap.themes.map(({ color }) => color.toLowerCase()), themeColors);
  for (const [index] of englishMap.themes.entries()) {
    assert.ok(englishMap.papers.some((paper) => paper.th === index));
  }
  for (const paper of englishMap.papers) {
    if (paper.ts) {
      assert.ok(paper.ts.includes(paper.th));
      assert.ok(paper.ts.every((index) => englishMap.themes[index]));
    }
  }

  const policySection = bibliography.split("# Policy Communication\n")[1].split("\n# ")[0];
  const policyYears = [...policySection.matchAll(/^- .*?\. (\d{4})\. /gm)].map((match) => Number(match[1]));
  assert.deepEqual(policyYears, policyYears.toSorted((a, b) => b - a));

  for (const map of [englishMap, chineseMap]) {
    assert.equal(map.style, "overlap");
    for (const layout of [map.layouts.wide, map.layouts.tall, map.layouts.beside.map]) {
      assert.equal(layout.halos.length, map.themes.length);
      assert.equal(layout.map.length, map.papers.length);
      for (const [index, [x, y]] of layout.map.entries()) {
        const paper = map.papers[index];
        const circles = layout.halos.flatMap((halo, theme) =>
          Math.hypot(halo.x - x, halo.y - y) < halo.r ? [theme] : []
        );
        assert.deepEqual(circles, paper.ts ?? [paper.th], paper.t);
      }
    }
  }
});

test("keeps all page content in editable Markdown files", async () => {
  const names = [
    "site",
    "about",
    "news",
    "research",
    "teaching",
    "cv",
    "contact",
    "site_chn",
    "about_chn",
    "news_chn",
    "research_chn",
    "teaching_chn",
    "cv_chn",
    "contact_chn",
  ];
  const [files, css] = await Promise.all([
    Promise.all(
      names.map((name) => readFile(new URL(`../content/${name}.md`, import.meta.url), "utf8")),
    ),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);
  const pageFiles = files.filter((_, index) => !names[index].startsWith("site"));

  assert.match(files[0], /name:\s*\n/);
  assert.match(files[0], /wordmark:\s*"Li Shao, a Political Scientest"/);
  assert.match(files[0], /dropbox_cv_url:\s*"https:\/\/www\.dropbox\.com\/[^"]+"/);
  assert.ok(pageFiles.every((file) => /^---[\s\S]*title:/m.test(file)));
  assert.ok(pageFiles.every((file) => file.includes("<!--")));
  assert.match(css, /--site-max-width:\s*1400px;/);
  assert.match(css, /--content-max-width:\s*1176px;/);
  assert.match(css, /body\s*{[^}]*background:\s*var\(--paper\);/s);
  assert.match(css, /\.site-header,\s*main,\s*footer\s*{[^}]*width:\s*min\(100%,\s*var\(--site-max-width\)\);[^}]*margin-inline:\s*auto;/s);
  assert.match(css, /\.site-header\s*{[^}]*padding:\s*0 var\(--page-gutter\);/s);
  assert.match(css, /\.desktop-nav a\s*{[^}]*font-size:\s*var\(--header-font-size\);/s);
  assert.match(css, /\.about-hero\s*{[^}]*width:\s*100%;[^}]*padding:[^;]*var\(--page-gutter\)/s);
  assert.match(css, /\.about-hero\s*{[^}]*border-bottom:\s*1px solid var\(--line\);[^}]*background:\s*var\(--paper\);/s);
  assert.match(css, /\.about-hero-inner\s*{[^}]*max-width:\s*var\(--content-max-width\);[^}]*align-items:\s*center;[^}]*gap:\s*clamp\(2rem,\s*4vw,\s*4rem\);[^}]*margin-inline:\s*auto;/s);
  assert.match(css, /\.about-copy h1\s*{[^}]*font-size:\s*clamp\(2\.75rem,\s*5vw,\s*5rem\);/s);
  assert.match(css, /\.about-introduction\s*{[^}]*max-width:\s*none;/s);
  assert.match(css, /\.news-section-inner\s*{[^}]*max-width:\s*var\(--content-max-width\);[^}]*margin-inline:\s*auto;/s);
  assert.match(css, /\.news-section\s*{[^}]*background:\s*var\(--paper\);/s);
  assert.match(css, /\.news-section h2\s*{[^}]*font-size:\s*2\.8rem;/s);
  assert.match(css, /\.news-list \.markdown-body li\s*{[^}]*border-top:\s*1px solid var\(--line\);/s);
  assert.match(css, /\.content-page\s*{[^}]*padding:[^;]*var\(--page-gutter\)[^}]*background:\s*var\(--paper\);/s);
  assert.match(css, /\.content-page-copy\s*{[^}]*width:\s*100%;[^}]*max-width:\s*var\(--content-max-width\);[^}]*margin-inline:\s*auto;/s);
  assert.match(css, /\.content-page h1\s*{[^}]*font-size:\s*clamp\(2\.75rem,\s*5vw,\s*5rem\);/s);
  assert.match(css, /@media\s*\(max-width:\s*720px\)[\s\S]*\.about-copy h1\s*{[^}]*font-size:\s*clamp\(2\.75rem,\s*13vw,\s*4rem\);/s);
  assert.match(css, /@media\s*\(max-width:\s*720px\)[\s\S]*\.news-section h2\s*{[^}]*font-size:\s*clamp\(2\.75rem,\s*13vw,\s*4rem\);/s);
  assert.match(css, /@media\s*\(max-width:\s*720px\)[\s\S]*\.content-page h1\s*{[^}]*font-size:\s*clamp\(2\.75rem,\s*13vw,\s*4rem\);/s);
  assert.match(css, /\.markdown-body ul\s*{[^}]*list-style:\s*none;/s);
  assert.match(css, /\.markdown-body ul > li::before\s*{[^}]*content:\s*"▶";/s);
  assert.match(css, /\.content-page-research \.markdown-body a\s*{[^}]*border-bottom-color:\s*transparent;[^}]*white-space:\s*nowrap;/s);
  assert.match(css, /\.content-page-research \.markdown-body a:hover,[^}]*border-bottom-color:\s*currentColor;/s);
  assert.match(css, /\.content-page-teaching \.markdown-body h3 a\s*{[^}]*border-bottom-color:\s*transparent;/s);
  assert.match(css, /\.content-page-teaching \.markdown-body h3 a:hover,[^}]*border-bottom-color:\s*currentColor;/s);
  assert.match(css, /\.content-page-teaching \.markdown-body > h1\s*{[^}]*margin:\s*clamp\(4rem,\s*6vw,\s*5rem\)\s*0\s*2rem;/s);
  assert.match(css, /\.content-page-teaching \.markdown-body > h2\s*{[^}]*border-top:\s*0;/s);
  assert.match(css, /footer\s*{[^}]*padding:\s*1\.5rem var\(--page-gutter\);/s);

  await Promise.all([
    access(new URL("../public/profile.jpg", import.meta.url)),
    access(new URL("../public/cv.pdf", import.meta.url)),
    ...syllabusFiles.map((file) =>
      access(new URL(`../public/linkresource/${file}`, import.meta.url)),
    ),
    access(new URL("../.github/workflows/pages.yml", import.meta.url)),
  ]);
  await Promise.all(
    ["book", "papers", "data"].flatMap((name) => [
      assert.rejects(access(new URL(`../content/${name}.md`, import.meta.url))),
      assert.rejects(access(new URL(`../out/${name}/index.html`, import.meta.url))),
    ]),
  );
  await assert.rejects(access(new URL("site.config.ts", projectRoot)));
});
