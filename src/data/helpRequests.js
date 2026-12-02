const STORAGE_KEY = 'peercoach.helpRequests.v1'

export const vakken = [
  'Elektrotechniek',
  'Werktuigbouwkunde',
  'Bouwkunde',
  'Mechatronica',
  'Wiskunde',
  'Nederlands',
  'Engels',
  'Programmeren',
  'Stage',
]

export const programmeertalen = [
  'JavaScript',
  'Python',
  'Java',
  'C#',
  'C++',
  'PHP',
  'SQL',
  'HTML/CSS',
]

function readAll() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    const parsed = stored ? JSON.parse(stored) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function loadHelpRequests(owner) {
  return readAll().filter((request) => request && request.owner === owner)
}

export function saveHelpRequests(owner, requests) {
  try {
    const otherRequests = readAll().filter((request) => request && request.owner !== owner)
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...otherRequests, ...requests]))
  } catch {
    // De demo blijft werken als lokale opslag niet beschikbaar is.
  }
}

export function createHelpRequest({ owner, vak, programmeertaal, omschrijving }) {
  const now = new Date().toISOString()

  return {
    id: globalThis.crypto?.randomUUID?.() ?? `HV-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    owner,
    vak,
    programmeertaal,
    omschrijving,
    status: 'open',
    createdAt: now,
    updatedAt: now,
  }
}
