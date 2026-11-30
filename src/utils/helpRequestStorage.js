const STORAGE_KEY = 'peercoach_hulpvragen'
const REMOVED_OPEN_REQUESTS_STORAGE_KEY = 'peercoach_verwijderde_open_hulpvragen'

export function getCurrentUserEmail() {
  return (
    window.localStorage.getItem('email') ||
    window.sessionStorage.getItem('email') ||
    ''
  ).trim().toLowerCase()
}

export function isTeacherAccount() {
  return /^[^\s@]+@tcrmbo\.nl$/i.test(getCurrentUserEmail())
}

export function isStudentAccount() {
  return /^[^\s@]+@student\.zadkine\.nl$/i.test(getCurrentUserEmail())
}

export function loadHelpRequests() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    const requests = raw ? JSON.parse(raw) : []

    return Array.isArray(requests) ? requests : []
  } catch {
    return []
  }
}

export function getHelpRequest(id) {
  return loadHelpRequests().find((request) => String(request.id) === String(id))
}

export function loadMyHelpRequests() {
  const ownerEmail = getCurrentUserEmail()
  if (!ownerEmail) return []

  return loadHelpRequests().filter(
    (request) => request.aangemaaktDoor === ownerEmail,
  )
}

export function getMyHelpRequest(id) {
  return loadMyHelpRequests().find((request) => String(request.id) === String(id))
}

export function saveHelpRequest(request) {
  const ownerEmail = getCurrentUserEmail()
  if (!ownerEmail) return false

  const newRequest = {
    ...request,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    aangemaaktDoor: ownerEmail,
    status: 'open',
    aangemaaktOp: new Date().toISOString(),
  }

  return saveList([...loadHelpRequests(), newRequest])
}

export function updateHelpRequest(id, changes) {
  const requests = loadHelpRequests()
  const exists = requests.some((request) => String(request.id) === String(id))

  if (!exists) return false

  return saveList(
    requests.map((request) =>
      String(request.id) === String(id) ? { ...request, ...changes } : request,
    ),
  )
}

export function updateMyHelpRequest(id, changes) {
  const ownerEmail = getCurrentUserEmail()
  const requests = loadHelpRequests()
  const ownedRequest = requests.find(
    (request) => (
      String(request.id) === String(id) &&
      request.aangemaaktDoor === ownerEmail
    ),
  )

  if (!ownerEmail || !ownedRequest || ownedRequest.status !== 'open') return false

  return saveList(
    requests.map((request) => (
      String(request.id) === String(id)
        ? { ...request, ...changes, aangemaaktDoor: ownerEmail }
        : request
    )),
  )
}

function removeHelpRequest(id) {
  const requests = loadHelpRequests()
  const remaining = requests.filter((request) => String(request.id) !== String(id))

  if (remaining.length === requests.length) return false

  return saveList(remaining)
}

export function loadRemovedOpenHelpRequestIds() {
  try {
    const raw = window.localStorage.getItem(REMOVED_OPEN_REQUESTS_STORAGE_KEY)
    const ids = raw ? JSON.parse(raw) : []
    return Array.isArray(ids) ? ids : []
  } catch {
    return []
  }
}

export function deleteOpenHelpRequest(id) {
  if (!id || !isTeacherAccount()) return false

  const request = getHelpRequest(id)
  if (request) {
    if (request.status !== 'open') return false
    return removeHelpRequest(id)
  }

  const removedIds = loadRemovedOpenHelpRequestIds()
  if (removedIds.some((removedId) => String(removedId) === String(id))) return false

  try {
    window.localStorage.setItem(
      REMOVED_OPEN_REQUESTS_STORAGE_KEY,
      JSON.stringify([...removedIds, id]),
    )
    return true
  } catch {
    return false
  }
}

export function deleteMyHelpRequest(id) {
  const ownerEmail = getCurrentUserEmail()
  if (!ownerEmail) return false

  const requests = loadHelpRequests()
  const ownedRequest = requests.find(
    (request) => (
      String(request.id) === String(id) &&
      request.aangemaaktDoor === ownerEmail
    ),
  )

  if (!ownedRequest || ownedRequest.status !== 'open') return false
  const remaining = requests.filter((request) => String(request.id) !== String(id))

  return saveList(remaining)
}

function saveList(requests) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(requests))
    return true
  } catch {
    return false
  }
}
