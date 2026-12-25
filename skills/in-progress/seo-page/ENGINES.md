# What search engines say

Checked 2026-12-25 against the engines' own documentation. These facts move:
when one decides the work and this date is more than six months old, reopen its
link, or Google's [changelog](https://developers.google.com/search/updates),
first.

## Structured data

What a type earns in Google. Valid markup guarantees nothing and does not lift
ranking; it describes only what visitors can see
([policies](https://developers.google.com/search/docs/appearance/structured-data/sd-policies),
[gallery](https://developers.google.com/search/docs/appearance/structured-data/search-gallery)).

| Type | Earns | Needs |
| --- | --- | --- |
| [`BreadcrumbList`](https://developers.google.com/search/docs/appearance/structured-data/breadcrumb) | The trail in the result, desktop only | Two or more items with `position`, `name`, `item`; the last may omit `item`, and home may be left out |
| [`Organization`](https://developers.google.com/search/docs/appearance/structured-data/organization) | Logo, knowledge panel | Home or about page |
| [`WebSite`](https://developers.google.com/search/docs/appearance/site-names) | Site name | `name`, `url`, on the home page at the domain root; only that one counts |
| [`Article`, `BlogPosting`](https://developers.google.com/search/docs/appearance/structured-data/article) | Article result | Nothing required; `headline`, `image`, `author`, dates that match the visible ones |
| [`Product`](https://developers.google.com/search/docs/appearance/structured-data/product-snippet) | Price and rating | One product per page, never a list; `name` and an offer, review or rating. [Shopping results](https://developers.google.com/search/docs/appearance/structured-data/merchant-listing) also need `image` and a price above zero in a real currency, payable on that page |
| [`3DModel`](https://developers.google.com/search/docs/appearance/structured-data/merchant-listing) | 3D view | Inside `Product` as `subjectOf`, with a public `.gltf` or `.glb` |
| [`ImageObject`](https://developers.google.com/search/docs/appearance/structured-data/image-license-metadata) | "Licensable" badge, credits | `contentUrl` and `license` for the badge |
| [`SoftwareApplication`](https://developers.google.com/search/docs/appearance/structured-data/software-app) | App result | A price (0 when free) and genuine ratings |
| [`ItemList`](https://developers.google.com/search/docs/appearance/structured-data/carousel) | Carousel | Only with courses, films, recipes or restaurants |

A type outside this table, or used in another way than it says, earns nothing in
Google. Leave what exists, since unused markup is harmless, and add no more.
Those that used to earn a result: `FAQPage` (its result ended 2026-05-07,
[changelog](https://developers.google.com/search/updates)), `HowTo`
([2023](https://developers.google.com/search/blog/2023/08/howto-faq-changes)),
`SearchAction`
([2024](https://developers.google.com/search/blog/2024/10/sitelinks-search-box)).

Check with the [Rich Results Test](https://search.google.com/test/rich-results)
for Google's types and the [Schema Markup Validator](https://validator.schema.org/)
for the rest. Both need a browser and may ask for a captcha: without one, read the
JSON-LD against the table and report the validators as not checked.

## Claims to decline

| Claim | What Google says |
| --- | --- |
| Titles or descriptions have a character limit | None documented; they are cut to the device's width ([titles](https://developers.google.com/search/docs/appearance/title-link), [snippets](https://developers.google.com/search/docs/appearance/snippet)) |
| A page needs a minimum word count | No preferred length ([helpful content](https://developers.google.com/search/docs/fundamentals/creating-helpful-content)) |
| Heading order or count affects ranking | It does not; keep the order for screen readers ([starter guide](https://developers.google.com/search/docs/fundamentals/seo-starter-guide)) |
| Keywords in the URL lift ranking | Hardly any effect (same guide): a working URL stays |
| Duplicate content is penalised | It splits signals; no penalty (same guide) |
| Page 2 is canonical to page 1; add `rel=next/prev` | Page 2 is canonical to itself; the links are unused ([pagination](https://developers.google.com/search/docs/specialty/ecommerce/pagination-and-incremental-page-loading)) |
| Add `llms.txt`, AI markup or "chunked" text | AI features need an indexed page that may show a snippet ([AI guide](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)) |
| Tune `priority` and `changefreq` | Ignored; `lastmod` counts when true ([sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)) |

## Policy lines

- **Scaled content**: many pages made mainly to rank rather than to help,
  whoever or whatever wrote them, can be removed from Search. So can
  **doorways**, near-identical pages that only funnel visitors onward
  ([spam policies](https://developers.google.com/search/docs/essentials/spam-policies)).
- **Soft 404**: a 200 page that says "not found" or has no main content, and a
  removed page redirected to the home page
  ([crawl errors](https://developers.google.com/search/docs/crawling-indexing/troubleshoot-crawling-errors)).
- **Empty listings**: a filter combination without results, or a page number
  past the end, is a 404
  ([faceted navigation](https://developers.google.com/crawling/docs/faceted-navigation));
  a category empty for now is `noindex`
  ([shop URLs](https://developers.google.com/search/docs/specialty/ecommerce/designing-a-url-structure-for-ecommerce-sites)).

## Speed

Good at the 75th percentile of real visits: LCP ≤ 2.5 s, INP ≤ 200 ms,
CLS ≤ 0.1 ([Web Vitals](https://web.dev/articles/vitals)). They count in
ranking, with no published weight. The field data in
[PageSpeed Insights](https://pagespeed.web.dev/) is the evidence; its lab score
is a hint.

## Where Yandex and Bing differ

| Topic | Google | Yandex | Bing |
| --- | --- | --- | --- |
| Conflicting robots rules | The stricter wins | The [allowing one wins](https://yandex.com/support/webmaster/en/controlling-robot/metatags): emit one robots tag | |
| `hreflang` | `<head>`, headers or sitemap | [`<head>` only](https://yandex.com/support/webmaster/en/yandex-indexing/locale-pages) | |
| Tracking parameters | Canonical | [`Clean-param`](https://yandex.com/support/webmaster/en/robot-workings/clean-param) in robots.txt | Canonical or 301 |
| Text written for engines | Spam when hidden | [A named violation](https://yandex.com/support/webmaster/en/threat/seo-text), hidden or not | |
| Template descriptions | Fine when they read well | [Mostly not shown](https://yandex.com/support/webmaster/en/indexing-options/description) | Duplicates can hurt |
| Headings | No ranking effect | | [Asks for a logical order](https://www.bing.com/webmasters/help/webmaster-guidelines-30fba23a) |
| New and changed pages | Sitemap `lastmod` | | [IndexNow](https://www.indexnow.org/documentation) |

An empty cell means the documentation read did not say.

## No source settles

How many items make a listing worth indexing; whether tag pages belong in the
index at all; how much Core Web Vitals weigh. A number offered for one of these
is somebody's convention: say so, and decide from the site's own search data.
