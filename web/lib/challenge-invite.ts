export function invitation(label: string, url: string) {
  return [
    'Join me for a 15-minute ConvexPi research challenge on ' + label + '.',
    'Which year matters more? Make a private prediction, compare the results and decide what to test next. No code or account needed to try it.',
    url,
  ].join('\n')
}

// iCalendar content lines are limited to 75 octets including the continuation space.
function fold(line: string) {
  const encoder = new TextEncoder()
  let bytes = 0
  let output = ''
  for (const char of line) {
    const size = encoder.encode(char).length
    if (bytes + size > 75) {
      output += '\r\n '
      bytes = 1
    }
    output += char
    bytes += size
  }
  return output
}

const escapeText = (value: string) => value.replace(/[\\;,]/g, '\\$&').replace(/\r\n?|\n/g, '\\n')
const utc = (date: Date) => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')

export function sessionCalendar(label: string, url: string, start: Date) {
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ConvexPi//Research challenge//EN',
    'BEGIN:VEVENT', 'UID:' + crypto.randomUUID() + '@convexpi.ai', 'DTSTAMP:' + utc(new Date()),
    'DTSTART:' + utc(start), 'DTEND:' + utc(new Date(start.getTime() + 15 * 60_000)),
    'SUMMARY:' + escapeText('ConvexPi research challenge · ' + label),
    'DESCRIPTION:' + escapeText(invitation(label, url)), 'URL:' + url,
    'END:VEVENT', 'END:VCALENDAR', '',
  ].map(fold).join('\r\n')
}
