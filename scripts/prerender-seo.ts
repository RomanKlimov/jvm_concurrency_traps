import { mkdir, readFile, writeFile } from "node:fs/promises";
import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { aboutContent } from "../src/content/about";
import { sections } from "../src/data/scenarios";
import {
  DEFAULT_SITE_URL,
  SITE_NAME,
  SITE_AUTHOR,
  SITE_OG_IMAGE_PATH,
  SITE_TAGLINE,
  absoluteUrl,
  breadcrumbItems,
  metaForRoute,
  normalizeSiteUrl,
  scenarioDescription,
} from "../src/seo/meta";
import {
  ABOUT_PATH,
  HOME_PATH,
  JAVA_CONCURRENCY_PATH,
  allCards,
  cardPath,
  findCardSection,
  pathForRoute,
  sectionPath,
  type AppRoute,
} from "../src/seo/routes";
import type { ScenarioCardData, ScenarioSection, ScenarioStory } from "../src/types/scenario";

interface StaticPage {
  body: string;
  route: AppRoute;
}

const execFileAsync = promisify(execFile);
const rootDir = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const distDir = path.join(rootDir, "dist");
const template = await readFile(path.join(distDir, "index.html"), "utf8");
const siteUrl = normalizeSiteUrl(
  process.env.SITE_URL ?? process.env.VITE_SITE_URL ?? DEFAULT_SITE_URL,
);
const buildDate = new Date().toISOString().slice(0, 10);
const scenariosLastmod = await gitLastModified([
  "src/data/scenarios.ts",
  "src/types/scenario.ts",
]);
const aboutLastmod = await gitLastModified(["src/content/about.ts"]);
const siteLastmod = latestDate([scenariosLastmod, aboutLastmod]);

const pages: StaticPage[] = [
  { body: renderHomePage(), route: { kind: "home" } },
  { body: renderAboutPage(), route: { kind: "about" } },
  { body: renderHubPage(), route: { kind: "hub" } },
  ...sections.map((section) => ({
    body: renderSectionPage(section),
    route: { kind: "section", sectionId: section.id } as AppRoute,
  })),
  ...allCards.map((card) => ({
    body: renderCardPage(card),
    route: { kind: "card", cardId: card.id } as AppRoute,
  })),
];

for (const page of pages) {
  await writePage(page);
}

await writeFile(path.join(distDir, "sitemap.xml"), renderSitemap(), "utf8");
await writeFile(path.join(distDir, "robots.txt"), renderRobots(), "utf8");
await writeFile(path.join(distDir, "llms.txt"), renderLlmsTxt(), "utf8");
await writeFile(path.join(distDir, "404.html"), renderNotFoundPage(), "utf8");

console.log(
  `Prerendered ${pages.length} SEO pages, sitemap.xml, robots.txt, llms.txt, and 404.html.`,
);

async function writePage(page: StaticPage) {
  const routePath = pathForRoute(page.route);
  const outputPath =
    routePath === HOME_PATH
      ? path.join(distDir, "index.html")
      : path.join(distDir, routePath, "index.html");

  await mkdir(path.dirname(outputPath), { recursive: true });
  await writeFile(outputPath, renderDocument(page), "utf8");
}

function renderDocument(page: StaticPage) {
  const meta = metaForRoute(page.route);
  const canonicalUrl = absoluteUrl(meta.path, siteUrl);
  const imageUrl = absoluteUrl(SITE_OG_IMAGE_PATH, siteUrl);
  const structuredData = buildStructuredData(page.route);
  const jsonLd = JSON.stringify(structuredData);

  return template
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(meta.title)}</title>`)
    .replace(
      /<meta\s+name="description"[\s\S]*?>/,
      `<meta name="description" content="${escapeAttribute(meta.description)}" />`,
    )
    .replace(
      /<link\s+rel="canonical"[\s\S]*?>/,
      `<link rel="canonical" href="${escapeAttribute(canonicalUrl)}" />`,
    )
    .replace(
      /<meta\s+property="og:type"[\s\S]*?>/,
      `<meta property="og:type" content="${meta.type}" />`,
    )
    .replace(
      /<meta\s+property="og:title"[\s\S]*?>/,
      `<meta property="og:title" content="${escapeAttribute(meta.title)}" />`,
    )
    .replace(
      /<meta\s+property="og:description"[\s\S]*?>/,
      `<meta property="og:description" content="${escapeAttribute(meta.description)}" />`,
    )
    .replace(
      /<meta\s+property="og:url"[\s\S]*?>/,
      `<meta property="og:url" content="${escapeAttribute(canonicalUrl)}" />`,
    )
    .replace(
      /<meta\s+property="og:image"[\s\S]*?>/,
      `<meta property="og:image" content="${escapeAttribute(imageUrl)}" />`,
    )
    .replace(
      /<meta\s+name="twitter:title"[\s\S]*?>/,
      `<meta name="twitter:title" content="${escapeAttribute(meta.title)}" />`,
    )
    .replace(
      /<meta\s+name="twitter:description"[\s\S]*?>/,
      `<meta name="twitter:description" content="${escapeAttribute(meta.description)}" />`,
    )
    .replace(
      /<meta\s+name="twitter:image"[\s\S]*?>/,
      `<meta name="twitter:image" content="${escapeAttribute(imageUrl)}" />`,
    )
    .replace(
      "</head>",
      `    <script type="application/ld+json">${escapeScriptJson(jsonLd)}</script>\n  </head>`,
    )
    .replace('<div id="root"></div>', `<div id="root">${page.body}</div>`);
}

function renderHomePage() {
  return renderStaticWrapper(`
    <header>
      <h1>${SITE_NAME}</h1>
      <p>${SITE_TAGLINE}</p>
      <p>Practice ${allCards.length} Java and JVM concurrency scenarios with symptoms, runnable examples, diagnosis steps, and fixes.</p>
    </header>
    <section>
      <h2>Java concurrency drill map</h2>
      ${renderSectionDirectory()}
    </section>
    <section>
      <h2>Start with common production failures</h2>
      <ul>
        ${allCards
          .slice(0, 8)
          .map(
            (card) =>
              `<li><a href="${cardPath(card.id)}">${escapeHtml(card.title)}</a>: ${escapeHtml(
                scenarioDescription(card),
              )}</li>`,
          )
          .join("")}
      </ul>
    </section>
  `);
}

function renderAboutPage() {
  return renderStaticWrapper(`
    <header>
      <h1>${escapeHtml(aboutContent.title)}</h1>
    </header>
    <section>
      ${aboutContent.paragraphs
        .map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`)
        .join("")}
      <p>${escapeHtml(aboutContent.feedback.prefix)}<a href="${escapeAttribute(
        aboutContent.repositoryUrl,
      )}">${escapeHtml(aboutContent.feedback.repositoryLinkText)}</a>${escapeHtml(
        aboutContent.feedback.suffix,
      )}</p>
      <p><a href="mailto:${escapeAttribute(aboutContent.email)}">${escapeHtml(
        aboutContent.email,
      )}</a> · <a href="${escapeAttribute(aboutContent.repositoryUrl)}">GitHub</a></p>
    </section>
  `);
}

function renderHubPage() {
  return renderStaticWrapper(`
    <header>
      <h1>Java Concurrency Bug Drills</h1>
      <p>Scenario-based JVM debugging practice covering visibility, deadlocks, wait protocols, executor starvation, and contention.</p>
    </header>
    ${renderSectionDirectory()}
  `);
}

function renderSectionPage(section: ScenarioSection) {
  return renderStaticWrapper(`
    <header>
      <h1>${escapeHtml(section.title)}</h1>
      <p>${escapeHtml(section.tagline)} Practice ${section.cards.length} scenarios in this Java concurrency topic.</p>
    </header>
    <section>
      <h2>Drills in this section</h2>
      <ul>
        ${section.cards
          .map(
            (card) =>
              `<li><a href="${cardPath(card.id)}">${escapeHtml(card.title)}</a>: ${escapeHtml(
                scenarioDescription(card),
              )}</li>`,
          )
          .join("")}
      </ul>
    </section>
  `);
}

function renderCardPage(card: ScenarioCardData) {
  const section = findCardSection(card);
  const tags = [
    ...card.subtopicTags,
    ...(card.categoryTags ?? []),
    ...(card.runtimeTags ?? []),
    ...(card.difficulty ? [card.difficulty] : []),
  ];

  return renderStaticWrapper(`
    <article>
      <header>
        <p><a href="${section ? sectionPath(section.id) : JAVA_CONCURRENCY_PATH}">${escapeHtml(
          section?.title ?? "Java Concurrency",
        )}</a></p>
        <h1>${escapeHtml(card.title)}</h1>
        <p>${escapeHtml(scenarioDescription(card))}</p>
        <ul class="seo-badges">
          ${tags.map((tag) => `<li>${escapeHtml(tag)}</li>`).join("")}
        </ul>
      </header>
      <section>
        <h2>Production symptoms</h2>
        <ul>
          ${card.symptomTags.map((tag) => `<li>${escapeHtml(tag)}</li>`).join("")}
        </ul>
      </section>
      ${renderStoryGroup("Failure scenario", card.frontStories)}
      ${renderStoryGroup("Diagnosis and fix", card.backStories)}
    </article>
  `);
}

function renderSectionDirectory() {
  return sections
    .map(
      (section) => `
        <section>
          <h3><a href="${sectionPath(section.id)}">${escapeHtml(section.title)}</a></h3>
          <p>${escapeHtml(section.tagline)}</p>
          <ul>
            ${section.cards
              .map(
                (card) =>
                  `<li><a href="${cardPath(card.id)}">${escapeHtml(card.title)}</a></li>`,
              )
              .join("")}
          </ul>
        </section>
      `,
    )
    .join("");
}

function renderStoryGroup(title: string, stories: ScenarioStory[]) {
  return `
    <section>
      <h2>${title}</h2>
      ${stories.map(renderStory).join("")}
    </section>
  `;
}

function renderStory(story: ScenarioStory) {
  return `
    <section>
      <h3>${escapeHtml(story.title)}</h3>
      ${story.content ? `<p>${escapeHtml(story.content)}</p>` : ""}
      ${story.callout ? `<p><strong>Key signal:</strong> ${escapeHtml(story.callout)}</p>` : ""}
      ${story.bullets ? renderList(story.bullets) : ""}
      ${story.secondaryBullets ? `<h3>${escapeHtml(story.secondaryBulletsLabel ?? "More signals")}</h3>${renderList(story.secondaryBullets)}` : ""}
      ${story.commands ? story.commands.map(renderCommandBlock).join("") : ""}
      ${story.expectedEvidence ? renderCode(story.expectedEvidence, story.expectedEvidenceLabel ?? "Expected evidence") : ""}
      ${story.code ? renderCode(story.code, story.codeLabel ?? "Java example") : ""}
      ${story.note ? `<p><strong>Note:</strong> ${escapeHtml(story.note)}</p>` : ""}
    </section>
  `;
}

function renderList(items: string[]) {
  return `<ul>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`;
}

function renderCommandBlock(block: { label?: string; commands: string[] }) {
  return renderCode(block.commands.join("\n"), block.label ?? "Commands");
}

function renderCode(code: string, label: string) {
  return `
    <figure>
      <figcaption>${escapeHtml(label)}</figcaption>
      <pre><code>${escapeHtml(code)}</code></pre>
    </figure>
  `;
}

function renderStaticWrapper(content: string) {
  return `<div class="seo-static">${content}</div>`;
}

function buildStructuredData(route: AppRoute) {
  const meta = metaForRoute(route);
  const canonicalUrl = absoluteUrl(meta.path, siteUrl);
  const breadcrumbs = breadcrumbItems(route);
  const authorId = `${siteUrl}/about/#roman-klimov`;
  const organizationId = `${siteUrl}/#organization`;
  const graph: Record<string, unknown>[] = [
    {
      "@type": "Person",
      "@id": authorId,
      name: aboutContent.author,
      jobTitle: aboutContent.role,
      email: `mailto:${aboutContent.email}`,
      url: absoluteUrl(ABOUT_PATH, siteUrl),
      sameAs: [aboutContent.githubProfileUrl],
    },
    {
      "@type": "Organization",
      "@id": organizationId,
      name: SITE_NAME,
      url: `${siteUrl}/`,
      founder: { "@id": authorId },
      sameAs: [aboutContent.repositoryUrl],
    },
    {
      "@type": "WebSite",
      "@id": `${siteUrl}/#website`,
      name: SITE_NAME,
      url: `${siteUrl}/`,
      description: SITE_TAGLINE,
      inLanguage: "en",
      publisher: { "@id": organizationId },
      creator: { "@id": authorId },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: breadcrumbs.map((item, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: item.name,
        item: absoluteUrl(item.path, siteUrl),
      })),
    },
  ];

  if (route.kind === "card") {
    const card = allCards.find((item) => item.id === route.cardId);
    const section = card ? findCardSection(card) : undefined;

    if (card) {
      graph.push({
        "@type": ["TechArticle", "LearningResource"],
        "@id": `${canonicalUrl}#article`,
        headline: card.title,
        description: scenarioDescription(card),
        url: canonicalUrl,
        inLanguage: "en",
        isPartOf: { "@id": `${siteUrl}/#website` },
        mainEntityOfPage: canonicalUrl,
        author: { "@id": authorId },
        publisher: { "@id": organizationId },
        dateModified: lastmodForRoute(route),
        about: [
          ...(card.categoryTags ?? []),
          ...card.subtopicTags,
          ...(section ? [section.title] : []),
        ],
        educationalLevel: card.difficulty,
        educationalUse: "practice",
        learningResourceType: "drill",
        keywords: [
          ...card.subtopicTags,
          ...(card.categoryTags ?? []),
          ...(card.runtimeTags ?? []),
        ].join(", "),
        programmingLanguage: "Java",
      });
    }
  } else {
    graph.push({
      "@type": route.kind === "about" ? "AboutPage" : "CollectionPage",
      "@id": `${canonicalUrl}#webpage`,
      name: meta.title,
      description: meta.description,
      url: canonicalUrl,
      inLanguage: "en",
      isPartOf: { "@id": `${siteUrl}/#website` },
      author: { "@id": authorId },
      publisher: { "@id": organizationId },
      dateModified: lastmodForRoute(route),
    });
  }

  return {
    "@context": "https://schema.org",
    "@graph": graph,
  };
}

function renderSitemap() {
  const urls = pages.map((page) => {
    const meta = metaForRoute(page.route);
    return `
  <url>
    <loc>${absoluteUrl(meta.path, siteUrl)}</loc>
    <lastmod>${lastmodForRoute(page.route)}</lastmod>
  </url>`;
  });

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("")}
</urlset>
`;
}

function renderRobots() {
  return `User-agent: GPTBot
Allow: /

User-agent: OAI-SearchBot
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: *
Allow: /

Sitemap: ${absoluteUrl("/sitemap.xml", siteUrl)}
`;
}

function renderLlmsTxt() {
  const cardLinks = allCards
    .map((card) => `- [${card.title}](${absoluteUrl(cardPath(card.id), siteUrl)}): ${scenarioDescription(card)}`)
    .join("\n");

  return `# ${SITE_NAME}

> ${SITE_TAGLINE}

Thread Traps is a practical map of Java and JVM concurrency failure patterns for backend developers.

## Key facts

- Maintainer: ${SITE_AUTHOR}, ${aboutContent.role}
- Focus: single-instance Java concurrency bugs, symptoms, diagnosis, and safer fixes
- Current scope: visibility, atomicity, locks, waiting, cancellation, executors, starvation, and contention
- Planned scope: Kotlin concurrency patterns, Java/Kotlin bridging examples, and quiz mode
- Repository: ${aboutContent.repositoryUrl}
- Contact: ${aboutContent.email}

## Main pages

- [Home](${absoluteUrl(HOME_PATH, siteUrl)})
- [About](${absoluteUrl(ABOUT_PATH, siteUrl)})
- [Java Concurrency Bug Drills](${absoluteUrl(JAVA_CONCURRENCY_PATH, siteUrl)})

## Main sections

${sections
  .map(
    (section) =>
      `- [${section.title}](${absoluteUrl(sectionPath(section.id), siteUrl)}): ${section.tagline}`,
  )
  .join("\n")}

## Drill pages

${cardLinks}
`;
}

function renderNotFoundPage() {
  return template
    .replace(/<title>[\s\S]*?<\/title>/, `<title>Page not found | ${SITE_NAME}</title>`)
    .replace(
      /<meta\s+name="robots"[\s\S]*?>/,
      '<meta name="robots" content="noindex,follow" />',
    )
    .replace(
      '<div id="root"></div>',
      `<div id="root">${renderStaticWrapper(`
        <header>
          <h1>Page not found</h1>
          <p>This route is not part of the Thread Traps drill map.</p>
          <p><a href="${HOME_PATH}">Open Thread Traps</a></p>
        </header>
      `)}</div>`,
    );
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escapeAttribute(value: string) {
  return escapeHtml(value).replace(/`/g, "&#96;");
}

function escapeScriptJson(value: string) {
  return value.replace(/</g, "\\u003c");
}

function lastmodForRoute(route: AppRoute) {
  if (route.kind === "about") {
    return aboutLastmod;
  }

  if (route.kind === "home") {
    return siteLastmod;
  }

  return scenariosLastmod;
}

async function gitLastModified(relativePaths: string[]) {
  try {
    const { stdout } = await execFileAsync(
      "git",
      ["log", "-1", "--format=%cs", "--", ...relativePaths],
      { cwd: rootDir },
    );
    return stdout.trim() || buildDate;
  } catch {
    return buildDate;
  }
}

function latestDate(dates: string[]) {
  return dates.reduce((latest, current) => current > latest ? current : latest, dates[0] ?? buildDate);
}
