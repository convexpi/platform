import { isId } from './forum'

export type Notice = {
  id: string
  type: string
  payload: Record<string, string | number | null>
  read: boolean
  created_at: string
}

export function formatNotification(n: Notice): { text: string; href: string } {
  const { question, answer, actor, title, follower_username, oos_sharpe, strategy_name } = n.payload
  switch (n.type) {
    case 'forum_reply':
    case 'forum_accepted': {
      const person = actor ? '@' + actor : 'Someone'
      const action = n.type === 'forum_accepted' ? ' accepted your answer to ' : ' replied to '
      const href = isId(question) && isId(answer)
        ? '/forum?thread=' + question + '&answer=' + answer + '#entry-' + answer : '/forum'
      return { text: person + action + '“' + (title || 'a question') + '”', href }
    }
    case 'new_follower':
      return {
        text: '@' + (follower_username ?? 'Someone') + ' started following you',
        href: follower_username ? '/profile/' + encodeURIComponent(follower_username) : '/community',
      }
    case 'submission_graded': {
      const sharpe = typeof oos_sharpe === 'number'
        ? ' — OOS Sharpe ' + (oos_sharpe > 0 ? '+' : '') + oos_sharpe.toFixed(3) : ''
      return { text: '“' + strategy_name + '” was graded' + sharpe, href: '/dashboard' }
    }
    default:
      return { text: 'New notification', href: '/dashboard' }
  }
}

export function mergeInbox(lists: Notice[][], limit: number) {
  return lists.flat().sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)).slice(0, limit)
}

export async function markRead(id?: string) {
  const result = await fetch('/api/notifications', {
    method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(id ? { id } : { all: true }),
  })
  if (!result.ok) throw new Error('Could not mark notifications as read')
  window.dispatchEvent(new Event('inbox-changed'))
}
