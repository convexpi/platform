import { studyNames } from '@/lib/replication-citations'
import { notes } from '@/lib/replication-notes'

export function StudyPicker({ id, session = false }: { id: string; session?: boolean }) {
  return <form action={session ? '/challenge/session' : '/challenge'} className="flex items-center gap-3 max-w-full min-w-0">
    <select key={id} name="study" className="py-2 pl-3 pr-6 border rounded-lg bg-card text-sm min-w-0" defaultValue={id} aria-label="Choose a study">
      {studyNames.map(name => <option key={name} value={name}>{notes[name].label}</option>)}
    </select>
    <button className="text-sm font-medium text-teal-800 hover:underline">Open</button>
  </form>
}
