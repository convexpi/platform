import { discussion, isId } from './forum'

export type QuestionSource = {
  path: string
  evidence?: string
  view?: string
  suggestion?: string
}

export type QuestionDraft = QuestionSource & {
  title: string
  details: string
  include: boolean
}

// Share only a view built by the study, never browser query strings or an external URL.
export function sourceLink({ path, view, include = true }: QuestionSource & {include?: boolean}) {
  const valid = include && view && (view.startsWith(path + '?') || view.startsWith(path + '#')) && !/[\s\\]/.test(view)
  return 'https://www.convexpi.ai' + (valid ? view : path)
}

export function questionBody(draft: QuestionDraft) {
  return [draft.details.trim(), draft.include && draft.evidence, sourceLink(draft)].filter(Boolean).join('\n\n')
}

export function draftDestination(path: string, id: string) {
  return discussion(path) + '&draft=' + id
}

// Session storage stays in the originating tab. Only an opaque identifier goes through login.
const key = (id: string) => 'research-question:' + id
export function saveDraft(draft: QuestionDraft, id: string = crypto.randomUUID()) {
  sessionStorage.setItem(key(id), JSON.stringify(draft))
  return draftDestination(draft.path, id)
}

export function readDraft(path: string, id: string): QuestionDraft | null {
  if (!isId(id)) return null
  try {
    const value = JSON.parse(sessionStorage.getItem(key(id)) ?? 'null')
    if (value?.path !== path || typeof value.include !== 'boolean' ||
      typeof value.title !== 'string' || value.title.length > 160 ||
      typeof value.details !== 'string' || value.details.length > 4000 ||
      [value.view, value.evidence, value.suggestion].some(v => v !== undefined && typeof v !== 'string')) return null
    return value
  } catch { return null }
}

export function clearDraft(id: string) {
  try { sessionStorage.removeItem(key(id)) } catch { /* Storage may have been disabled since sign-in. */ }
}
