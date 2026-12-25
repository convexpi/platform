# Editing the ConvexPi blog

The blog is a set of editorial articles stored with the site. Community members publish their own work through Projects. The blog does not run notebooks or write to the database.

1. Draft a paper walkthrough in `web/lib/blog-papers.ts` or another article in `web/lib/blog.ts`. The walkthroughs come first in the combined list. The first entry leads the blog. Keep each list in reverse date order and retain existing slugs so that links and RSS identifiers stay stable.
2. Give it a lowercase hyphenated slug, title, category, publication date in YYYY-MM-DD form, summary, introduction, sections and links to the underlying evidence. Use the actual publication date before release. For a weekly series, set an optional `issueDate` (YYYY-MM-DD) for the labels on the index and article. Keep `date` as the actual publication date for RSS, Open Graph and the initial sitemap entry. Dates are displayed in UTC.
3. The optional `figure` field places a graphic after the first section. Add new figure types in `web/app/blog/figures.tsx` and the Article type. Keep the article's historical sample fixed. Check numbers against the dated inputs and cover them in `web/__tests__/blog.test.tsx`.
4. From `web`, run `npm test -- __tests__/blog.test.tsx` and `npx playwright test e2e/blog.spec.ts`. Review the article, related links and chart on a phone and desktop. Inspect `/blog/feed.xml`.

Every registered entry is public on deployment and appears in the sitemap and RSS feed. Keep unfinished drafts out of the deployed branch. There is no date-based scheduler.


## Paper walkthroughs

Record the original title, author list, publication or working paper version, date and primary source. Include precise page, table or figure references in the reading guide. Explain which quantities come from the authors, which use invented inputs and what the linked site study can reproduce. Check the exercise against the cited version, including units and any sample restrictions.

The interactive controls live in `web/app/blog/paper-exercises.tsx`. Provide a static preview for the lead graphic in `web/app/blog/figures.tsx` so the index link contains no nested controls.
