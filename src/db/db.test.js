import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach } from 'vitest'
import { db, addSession, getAllSessions, getAppState, setAppState, importSessions } from './db.js'

const s = (date, day) => ({ date, day, dayName: 'X', week: 1, block: 'Volume', entries: [], sessionNotes: '' })

beforeEach(async () => {
  await db.sessions.clear()
  await db.appState.clear()
})

describe('sessions store', () => {
  it('appends sessions and reads them back sorted by date', async () => {
    await addSession(s('2026-04-10', 1))
    await addSession(s('2026-04-08', 3))
    const all = await getAllSessions()
    expect(all.map((x) => x.date)).toEqual(['2026-04-08', '2026-04-10'])
  })
})

describe('appState', () => {
  it('returns defaults when empty', async () => {
    expect(await getAppState()).toMatchObject({ currentWeek: 1, lastCompletedDay: null })
  })
  it('merges patches', async () => {
    await setAppState({ currentWeek: 8 })
    await setAppState({ lastCompletedDay: 2 })
    expect(await getAppState()).toMatchObject({ currentWeek: 8, lastCompletedDay: 2 })
  })
})

describe('importSessions', () => {
  it('merges without losing existing history', async () => {
    await addSession(s('2026-04-08', 3))
    const total = await importSessions([s('2026-04-10', 1), s('2026-04-08', 3)])
    expect(total).toBe(2)
    const all = await getAllSessions()
    expect(all.map((x) => x.date)).toEqual(['2026-04-08', '2026-04-10'])
  })
})
