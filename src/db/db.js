import Dexie from 'dexie'
import { mergeSessions } from '../lib/history.js'

export const db = new Dexie('CarlosTraining')
db.version(1).stores({
  sessions: '++id, date, day',
  appState: 'key',
})

export async function addSession(session) {
  return db.sessions.add(session)
}

export async function getAllSessions() {
  const all = await db.sessions.toArray()
  return all.sort((a, b) => a.date.localeCompare(b.date))
}

const DEFAULT_STATE = { key: 'state', currentWeek: 1, lastCompletedDay: null }

export async function getAppState() {
  const row = await db.appState.get('state')
  return { ...DEFAULT_STATE, ...(row ?? {}) }
}

export async function setAppState(patch) {
  const current = await getAppState()
  await db.appState.put({ ...current, ...patch, key: 'state' })
}

export async function importSessions(incoming) {
  const existing = await db.sessions.toArray()
  const merged = mergeSessions(
    existing.map(({ id, ...rest }) => rest),
    incoming.map(({ id, ...rest }) => rest)
  )
  await db.transaction('rw', db.sessions, async () => {
    await db.sessions.clear()
    await db.sessions.bulkAdd(merged)
  })
  return db.sessions.count()
}
