/**
 * The one list of public pages. It drives /llms.txt, the Markdown copy of each page
 * (app/md) and /sitemap.xml. A page that is not on the list has no Markdown copy.
 */
import type { MetadataRoute } from "next";
import { getListings, type EtsyListing } from "@/lib/etsy";
import { getAllPosts, formatDate, type BlogPost } from "@/lib/blog";
import { BUSINESS, SERVICES } from "@/lib/business";
import {
  BASKET_PAGE,
  BLENDED,
  CONTACT_PAGE,
  HOME,
  META,
  MOTTO,
  postTitle,
  PRODUCT,
  SERVICES_PAGE,
  SHOP_PAGE,
  TIPS_PAGE,
} from "@/lib/content";

type Frequency = MetadataRoute.Sitemap[number]["changeFrequency"];

export type PublicPage = {
  path: string;
  /** Link text and description in llms.txt. */
  title: string;
  description: string;
  changeFrequency: Frequency;
  priority: number;
  /** Only where the real date is known. */
  lastModified?: Date;
  markdown: () => string;
};

export const markdownPath = (path: string) => (path === "/" ? "/index.md" : `${path}.md`);

/** For each page's `metadata`: its canonical address and the link to its Markdown copy. */
export const pageAlternates = (path: string) => ({
  canonical: path,
  types: { "text/markdown": markdownPath(path) },
});

/** Metadata for a fixed page: title, description, canonical address and share card. */
export const pageMetadata = (path: keyof typeof META) => ({
  ...META[path],
  alternates: pageAlternates(path),
  openGraph: { ...META[path], url: path, type: "website" as const, images: [SHARE_IMAGE] },
});

export const SHARE_IMAGE = "/logo.png";

const doc = (...blocks: (string | false | undefined)[]) =>
  blocks.filter(Boolean).join("\n\n") + "\n";

const bullets = (items: string[]) => items.map((i) => `- ${i}`).join("\n");

/** The copy carries a little inline HTML and a few entities. */
const plain = (html: string) =>
  html
    .replace(/<\/?em>/g, "*")
    .replace(/<\/?strong[^>]*>/g, "**")
    .replace(/&apos;|&rsquo;/g, "'")
    .replace(/&ldquo;|&rdquo;/g, '"')
    .replace(/&amp;/g, "&");

const listingLine = (l: EtsyListing) =>
  `- [${l.title}](${BUSINESS.url}/shop/${l.slug}): ${l.priceLabel}${l.madeToOrder ? ", made to order" : ", ready to ship"}`;

function staticPages(listings: EtsyListing[], posts: BlogPost[]): PublicPage[] {
  const woodworking = listings.filter((l) => l.kind === "woodworking");
  const extras = listings.filter((l) => l.kind !== "woodworking");

  return [
    {
      path: "/",
      ...META["/"],
      changeFrequency: "weekly",
      priority: 1,
      markdown: () =>
        doc(
          `# ${HOME.heading}`,
          HOME.intro,
          `## ${HOME.storyTitle}`,
          HOME.storyIntro,
          `> ${MOTTO}`,
          ...HOME.story.map((s) => `### ${s.title}\n\n${s.body}`),
          `## ${HOME.craftsTitle}`,
          HOME.craftsIntro,
          bullets(HOME.crafts.map((c) => `${c.title}: ${c.description}`)),
          `## ${HOME.stepsTitle}`,
          HOME.steps.map((s) => `${Number(s.n)}. **${s.t}.** ${s.d}`).join("\n"),
        ),
    },
    {
      path: "/services",
      ...META["/services"],
      changeFrequency: "monthly",
      priority: 0.9,
      markdown: () =>
        doc(
          `# ${SERVICES_PAGE.heading}`,
          SERVICES_PAGE.intro,
          `## ${SERVICES_PAGE.listTitle}`,
          SERVICES_PAGE.listIntro,
          ...SERVICES.map((s) => `### ${s.title}\n\n${plain(s.body)}`),
          `## ${SERVICES_PAGE.ctaTitle}`,
          SERVICES_PAGE.ctaBody,
        ),
    },
    {
      path: "/shop",
      ...META["/shop"],
      changeFrequency: "daily",
      priority: 0.9,
      markdown: () =>
        doc(
          `# ${SHOP_PAGE.heading}`,
          SHOP_PAGE.intro,
          woodworking.length > 0 && `## Browse the catalogue\n\n${woodworking.map(listingLine).join("\n")}`,
          extras.length > 0 &&
            `## Apparel & accessories\n\n${SHOP_PAGE.extrasIntro}\n\n${extras.map(listingLine).join("\n")}`,
        ),
    },
    {
      path: "/shop-tips",
      ...META["/shop-tips"],
      changeFrequency: "weekly",
      priority: 0.7,
      markdown: () =>
        doc(
          `# ${TIPS_PAGE.heading}`,
          TIPS_PAGE.intro,
          bullets(
            posts.map(
              (p) => `[${p.title}](${BUSINESS.url}/shop-tips/${p.slug}) (${formatDate(p.date)}): ${p.excerpt ?? p.category}`,
            ),
          ),
        ),
    },
    {
      path: "/contact",
      ...META["/contact"],
      changeFrequency: "monthly",
      priority: 0.8,
      markdown: () =>
        doc(
          `# ${CONTACT_PAGE.heading}`,
          CONTACT_PAGE.intro,
          CONTACT_PAGE.reply,
          `## Workshop hours\n\n${bullets(CONTACT_PAGE.hours.map((h) => `${h.days}: ${h.time}`))}`,
          `## Where I am\n\n${CONTACT_PAGE.city} ${CONTACT_PAGE.delivery}`,
          `## Find me elsewhere\n\n${bullets(BUSINESS.sameAs.map((u) => `<${u}>`))}`,
          `## For purchases\n\n${CONTACT_PAGE.purchases}`,
        ),
    },
    {
      path: "/basket",
      ...META["/basket"],
      changeFrequency: "monthly",
      priority: 0.4,
      markdown: () =>
        doc(
          `# ${BASKET_PAGE.heading}`,
          BASKET_PAGE.intro,
          "## How this works",
          BASKET_PAGE.steps.map((s) => `${Number(s.n)}. **${s.t}.** ${s.d}`).join("\n"),
        ),
    },
    {
      path: "/live-blended",
      ...META["/live-blended"],
      changeFrequency: "monthly",
      priority: 0.5,
      markdown: () =>
        doc(
          `# ${BLENDED.heading}`,
          "## How *Stad* got its name",
          BLENDED.storyLead,
          ...BLENDED.story.map(plain),
          BLENDED.signature,
          "## A small word, a big shift",
          ...BLENDED.why.map((w) => `### ${w.t}\n\n${plain(w.b)}`),
          "More at <https://liveblended.com>.",
        ),
    },
  ];
}

function listingPage(l: EtsyListing): PublicPage {
  const info = l.madeToOrder ? PRODUCT.madeToOrder : PRODUCT.readyToShip;
  return {
    path: `/shop/${l.slug}`,
    title: l.title,
    description: `${l.priceLabel}${l.madeToOrder ? ", made to order" : ""}.`,
    changeFrequency: "weekly",
    priority: 0.6,
    markdown: () =>
      doc(
        `# ${l.title}`,
        `${l.priceLabel} · ${l.madeToOrder ? "Made to order" : "Ready to ship"}`,
        l.descriptionPlain && `## About this piece\n\n${l.descriptionPlain}`,
        `## ${info.title}\n\n${bullets(info.points)}`,
        `[${l.madeToOrder ? "Buy this exact piece" : "Buy"} on Etsy](${l.etsyUrl})`,
      ),
  };
}

function postPage(p: BlogPost): PublicPage {
  return {
    path: `/shop-tips/${p.slug}`,
    title: postTitle(p.title),
    description: p.excerpt ?? p.category,
    changeFrequency: "yearly",
    priority: 0.5,
    lastModified: new Date(`${p.date}T12:00:00Z`),
    markdown: () =>
      doc(
        `# ${p.title}`,
        `${p.category} · ${formatDate(p.date)}`,
        p.excerpt,
        ...p.body,
        p.products?.length
          ? `## Mentioned in this post\n\n${bullets(
              p.products.map((i) => [i.name, i.subtitle, i.price].filter(Boolean).join(", ")),
            )}`
          : false,
      ),
  };
}

export async function getPublicPages(): Promise<PublicPage[]> {
  const [listings, posts] = await Promise.all([getListings(), getAllPosts()]);
  return [...staticPages(listings, posts), ...listings.map(listingPage), ...posts.map(postPage)];
}
