// Only construct the large daily file on request. Keep responses out of link URLs.
export function downloadFile(name: string, text: string) {
  const type = name.endsWith('.csv') ? 'text/csv' : 'text/plain'
  const url = URL.createObjectURL(new Blob([text], { type: type + ';charset=utf-8' }))
  const link = document.createElement('a')
  link.download = name
  link.href = url
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
