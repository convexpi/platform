import articles from './replication-papers.json'

type Paper = {
  authors: string; question: string; paper: string; scope: string; steps: string[]
  failure: string; test: string; doi?: string; url?: string
}

export const studyNames = Object.keys(articles)

export function paperFor(name: string): Paper | undefined {
  return Object.hasOwn(articles, name) ? articles[name as keyof typeof articles] : undefined
}

// The archived benchmark retains its original citations. Prefer the checked
// publisher record for issuance and the stable JSTOR page for accruals.
export function citationFor(row: { name: string; paper_doi: string | null }) {
  const paper = paperFor(row.name)
  const doi = paper?.url ? null : paper?.doi ?? row.paper_doi
  return { doi, url: paper?.url ?? (doi ? 'https://doi.org/' + doi : undefined) }
}
