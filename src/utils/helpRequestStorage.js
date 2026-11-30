const STORAGE_KEY = 'peercoach_hulpvragen'
const MATCH_REQUESTS_STORAGE_KEY = 'peercoach_matchverzoeken'

export const AVAILABLE_DAYS = [
  { value: 'maandag', label: 'Maandag' },
  { value: 'dinsdag', label: 'Dinsdag' },
  { value: 'woensdag', label: 'Woensdag' },
  { value: 'donderdag', label: 'Donderdag' },
  { value: 'vrijdag', label: 'Vrijdag' },
]

export function getCurrentUserEmail() {
  return (
    window.localStorage.getItem('email') ||
    window.sessionStorage.getItem('email') ||
    ''
  ).trim().toLowerCase()
}

export function getSharedDays(firstDays = [], secondDays = []) {
  const firstAvailability = Array.isArray(firstDays) ? firstDays : []
  const secondAvailability = Array.isArray(secondDays) ? secondDays : []

  return AVAILABLE_DAYS
    .map((day) => day.value)
    .filter((day) => firstAvailability.includes(day) && secondAvailability.includes(day))
}

function getNextMeetingDate(day, time) {
  const weekdayIndexes = {
    zondag: 0,
    maandag: 1,
    dinsdag: 2,
    woensdag: 3,
    donderdag: 4,
    vrijdag: 5,
    zaterdag: 6,
  }
  const weekdayIndex = weekdayIndexes[day]
  const timeParts = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time ?? '')

  if (weekdayIndex === undefined || !timeParts) return null

  const now = new Date()
  const meetingDate = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + ((weekdayIndex - now.getDay() + 7) % 7),
    Number(timeParts[1]),
    Number(timeParts[2]),
  )

  if (meetingDate <= now) meetingDate.setDate(meetingDate.getDate() + 7)

  return [
    meetingDate.getFullYear(),
    String(meetingDate.getMonth() + 1).padStart(2, '0'),
    String(meetingDate.getDate()).padStart(2, '0'),
  ].join('-')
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

export function saveHelpRequest(request) {
  const newRequest = {
    ...request,
    studentEmail: getCurrentUserEmail(),
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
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

export function deleteHelpRequest(id) {
  const requests = loadHelpRequests()
  const remaining = requests.filter((request) => String(request.id) !== String(id))

  if (remaining.length === requests.length) return false

  return saveList(remaining)
}

export function loadMatchRequests() {
  try {
    const raw = window.localStorage.getItem(MATCH_REQUESTS_STORAGE_KEY)
    const matchRequests = raw ? JSON.parse(raw) : []

    return Array.isArray(matchRequests) ? matchRequests : []
  } catch {
    return []
  }
}

export function saveMatchRequest(matchRequest) {
  const helpRequest = getHelpRequest(matchRequest.helpRequestId)
  const sharedDays = getSharedDays(helpRequest?.availableDays, matchRequest.coachAvailableDays)
  const ownerEmail = (
    helpRequest?.studentEmail ||
    helpRequest?.contactgegevens?.email ||
    ''
  ).trim().toLowerCase()

  if (
    !helpRequest ||
    !sharedDays.includes(matchRequest.meetingDay) ||
    (ownerEmail && ownerEmail === getCurrentUserEmail())
  ) {
    return false
  }

  const newMatchRequest = {
    ...matchRequest,
    meetingDay: sharedDays[0],
    studentEmail: ownerEmail,
    coachAccountEmail: getCurrentUserEmail(),
    status: 'pending',
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    aangemaaktOp: new Date().toISOString(),
  }

  try {
    const matchRequests = loadMatchRequests()
    window.localStorage.setItem(
      MATCH_REQUESTS_STORAGE_KEY,
      JSON.stringify([...matchRequests, newMatchRequest]),
    )
    return newMatchRequest
  } catch {
    return false
  }
}

export function updateMatchRequest(id, status, meetingTime) {
  if (!['approved', 'rejected'].includes(status)) return false

  const matchRequests = loadMatchRequests()
  const currentRequest = matchRequests.find(
    (matchRequest) => String(matchRequest.id) === String(id),
  )
  const meetingDate = status === 'approved'
    ? getNextMeetingDate(currentRequest?.meetingDay, meetingTime)
    : null

  if (!currentRequest || (currentRequest.status ?? 'pending') !== 'pending') return false

  if (status === 'approved') {
    const helpRequest = getHelpRequest(currentRequest.helpRequestId)
    const learnerContact = helpRequest?.contactgegevens
    const coachContact = currentRequest.coachContact

    if (
      !learnerContact?.naam ||
      !learnerContact.email ||
      !coachContact?.naam ||
      !coachContact.email ||
      !meetingDate ||
      !getSharedDays(
        helpRequest.availableDays,
        currentRequest.coachAvailableDays,
      ).includes(currentRequest.meetingDay)
    ) {
      return false
    }
  }

  try {
    const updatedRequest = {
      ...currentRequest,
      status,
      statusBijgewerktOp: new Date().toISOString(),
    }

    if (status === 'approved') {
      updatedRequest.match = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        helpRequestId: currentRequest.helpRequestId,
        meetingDay: currentRequest.meetingDay,
        meetingDate,
        meetingTime,
        aangemaaktOp: new Date().toISOString(),
      }
      updatedRequest.meetingDate = updatedRequest.match.meetingDate
      updatedRequest.meetingTime = meetingTime
    } else {
      delete updatedRequest.match
    }

    const updatedRequests = matchRequests.map((matchRequest) =>
      String(matchRequest.id) === String(id)
        ? updatedRequest
        : matchRequest,
    )
    window.localStorage.setItem(MATCH_REQUESTS_STORAGE_KEY, JSON.stringify(updatedRequests))
    return updatedRequest
  } catch {
    return false
  }
}

function saveList(requests) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(requests))
    return true
  } catch {
    return false
  }
}
