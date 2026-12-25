---
name: seo-page
description: SEO for a public page — whether it belongs in the index, what its served HTML carries, how to prove it live. Use when creating a public page or page type; when changing a public page's title, H1, URL, structured data, image alts, languages or indexing; or when checking a page's SEO or working through an SEO audit.
---

# SEO page

A page is judged by its **served HTML**: the server's first response, before
any script runs. Code that should produce a tag is a claim; the tag in the
response is the proof.

The project's own SEO doc comes first: look for one from its `AGENTS.md`,
`CLAUDE.md` or docs folder. What it decides wins over this skill's defaults.
What it calls open stays as the site does it today, and goes to the user as a
decision. With no such doc, find how a sibling page of the same kind sets its
head and follow that.

Facts that differ by search engine or change with time are in
[ENGINES.md](ENGINES.md): structured data that still earns a result, claims to
decline, where Yandex and Bing part from Google. Read it before adding
structured data, renaming a URL, supporting an engine other than Google, or an
audit.

## Which job

- **Create** a page or page type: request its URL first, since an old redirect
  or another route may already answer there. Settle
  [the index verdict](#the-index-verdict), build to [the page](#the-page), then
  [prove it](#prove-it).
- **Change** one: name the rows of [the page](#the-page) the change touches,
  then [prove](#prove-it) those rows.
- **Rename** a URL: first ask whether to, since a working URL gains almost
  nothing from better words. Then a 301 from each old URL in every language, and
  the new one in internal links, the sitemap, canonicals, `hreflang` and
  structured data. Search the code and the stored content for the old path.
- **Check** a page or work through an audit: [Audit](#audit).

A plan alone ends with the verdict, the rows, and how each will be proved.

## The index verdict

Decide first; everything else follows from it. A page is **in** or **out**, and
every signal says the same.

| Verdict | Signals |
| --- | --- |
| In | 200, no `noindex`, crawlable, canonical to itself, in the sitemap, linked from another page |
| Out, visitors still need it | `noindex`, crawlable so the rule can be read, absent from the sitemap |
| Out, endless URLs (filters, sorting, internal search) | disallowed in robots.txt, absent from the sitemap |
| Duplicate of another page | canonical or 301 to that page; links and sitemap name that page. Not built yet: don't build it |
| Gone or never existed | 404 or 410; 301 only to a true equivalent |

The sitemap is the weakest signal: a page that is in but unlisted is a small
gap, while a `noindex` page that is listed is a contradiction.

**Pages made from a template** (tags, cities, "X for Y") get the verdict one by
one, and some of a type may be in while the rest are out. A page is in when all
four hold:

1. People look for this grouping. The site's search data says so (Search
   Console, Yandex Webmaster); without access to it, mark this unknown and ask.
2. Its items differ clearly from those of every other listing, whatever its
   type. Compare the sets of items with the closest category, tag and sibling:
   a tag and a category of the same name are the usual twins.
3. A visitor can browse to it.
4. With the swapped-in name removed, the page still says or shows something
   true only of it. Items that do that work need no essay.

Count on real data, variants of one item as one. No search engine publishes a
minimum number of items, so a threshold is the user's decision: bring them the
counts.

**Its states** are decided with it:

- an unknown slug is a 404, thrown by the page itself where the API answers it
  with an empty list;
- a known listing that is empty for now is `noindex`;
- a failed backend answers 5xx, which crawlers retry, where a 404 would drop the
  page and an empty 200 would pass for the real one.

## The page

Each row is met, or marked not needed with the reason.

| Row | Good |
| --- | --- |
| Title | Unique on the site, in the page's language, the distinguishing words first, the brand last |
| Description | Specific to this page: facts, not the document's first lines or a template with one word swapped |
| H1 | One, visible, naming the same thing as the title |
| Main content | True of this very item and not copied from a sibling. What the visitor came for sits near the top; an intro earns its place by helping them choose |
| Canonical | One, absolute, built by the same function as the page's other absolute URLs. Every spelling of a URL that answers 200 (letter case, spaces, slash) names one address. Page 2 of a list names itself |
| Links in | At least one `<a href>` in the served HTML of a page that is in. A link rendered only on the client is missing there |
| Links out | Every item reachable by `<a href>`. Behind "show more" or infinite scroll, later items need pages with their own URLs or links from other pages; a sitemap entry finds an item but is no link |
| Breadcrumbs | Visible, following the visitor's path, with markup listing the same crumbs. Home needs none |
| Structured data | Facts a visitor can see on the page. Add a type only for a purpose [ENGINES.md](ENGINES.md) names; leave what already exists |
| Images | `<img src>` with dimensions; the largest one above the fold loads eagerly, those below it lazily (needs a browser to judge) |
| Alt | [Alt text](#alt-text) |
| Languages | A URL per language, each canonical to itself, `hreflang` naming all of them both ways. A language is ready for the index once its title, description, H1 and main content are translated |
| Sharing | `og:title`, `og:description`, `og:image`, `og:url` equal to the canonical |

### Alt text

What the image adds decides its alt:

- it is the content (a product's photo, on its own page or on a card beside the
  link): describe it;
- it is alone in a link: name where the link goes;
- it sits in a link whose text already names the target, or it decorates:
  `alt=""`. Name it only when it shows something the text leaves out.

An empty alt is a decision and a missing attribute is a bug. Checkers often
report both as "no alt", and HTML may write the empty one as a bare `alt`, so
count the attribute, not `alt="`.

## Prove it

On the running page, local or deployed. Know which build answers: a fix in the
code may not be deployed, and a test build is often `noindex` as a whole.

1. **Served HTML**: `curl -sS <url>`, then count and read the title,
   description, canonical, robots tag, H1, `hreflang` links, JSON-LD and item
   links.
2. **States**: the status, `X-Robots-Tag` and robots tag of the page, a made-up
   slug of the same route, the known-but-empty case, page 2 and a page past the
   end, and the URL in another letter case.
3. **Agreement**: robots.txt, the sitemap, both robots rules and the canonical
   all give the page's verdict.
4. **Siblings**, for a template: read two more pages of the type beside this
   one. Titles, descriptions, body text and first items differ, and each text
   describes its own item.
5. **In a browser**: reach the page by a click and compare title, canonical and
   JSON-LD with the served ones; see which image is the largest above the fold.

Done when every row and step has what was seen beside it, or "not checked" with
the reason. Rows that pass on several pages share one line. "The component
renders it" is not something seen.

## Audit

Outside audits and SEO tools report conventions of their own (character limits,
word counts, missing schema) next to real faults, so each finding is checked
before it becomes work.

For a given audit, take each finding in turn. With none given, walk
[the page](#the-page) and [prove it](#prove-it) on one URL of each page type,
and each problem seen is a finding.

| Verdict | Meaning |
| --- | --- |
| Confirmed | Seen live, with a reason it matters. Where the fix is a choice, bring the facts and a recommendation |
| Minor | True with little effect, or true in part; say which part |
| Already fixed | Name the change, and whether it is live |
| Declined | Correct as it is; name the source |
| Not checked | Say what it would take: a browser, search data, a backend failure |

Look past the URLs a finding lists: find its cause, and every other page the
same cause reaches.

Report by effect: first what keeps pages out of the index or lets wrong ones in,
then what makes pages indistinct, then what only changes how a result looks. Say
what each fix can and cannot be expected to change. Which pages would bring
visitors is a question for the site's search data, which no page check answers.

Done when every finding has a verdict and its proof.
