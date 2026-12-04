const STORAGE_KEY = 'peercoach_hulpvragen'
const MATCH_REQUESTS_STORAGE_KEY = 'peercoach_matchverzoeken'
const MATCHES_STORAGE_KEY = 'peercoach_matches'

export const AVAILABLE_DAYS = [
  { value: 'maandag', label: 'Maandag' },
  { value: 'dinsdag', label: 'Dinsdag' },
  { value: 'woensdag', label: 'Woensdag' },
  { value: 'donderdag', label: 'Donderdag' },
  { value: 'vrijdag', label: 'Vrijdag' },
]

export function normalizeEmail(value) {
  return (value ?? '').trim().toLowerCase()
}

export function isStudentEmail(value) {
  return /^[^\s@]+@student\.zadkine\.nl$/i.test(normalizeEmail(value))
}

export function isTeacherEmail(value) {
  return /^[^\s@]+@tcrmbo\.nl$/i.test(normalizeEmail(value))
}

export function getCurrentUserEmail() {
  return normalizeEmail(
    window.localStorage.getItem('email') ||
    window.sessionStorage.getItem('email') ||
    '',
  )
}

export function isOwnHelpRequest(request, email = getCurrentUserEmail()) {
  const normalizedEmail = normalizeEmail(email)
  const ownerEmail = normalizeEmail(
    request?.studentEmail || request?.contactgegevens?.email,
  )

  return Boolean(normalizedEmail && ownerEmail && normalizedEmail === ownerEmail)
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

    return Array.isArray(requests) ? requests.filter((request) => request && request.id) : []
  } catch {
    return []
  }
}

export function getHelpRequest(id) {
  return loadHelpRequests().find((request) => String(request.id) === String(id))
}

export function saveHelpRequest(request) {
  const studentEmail = getCurrentUserEmail()
  if (!isStudentEmail(studentEmail)) return false

  const newRequest = {
    ...request,
    studentEmail,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    status: 'open',
    aangemaaktOp: new Date().toISOString(),
  }

  return saveList([...loadHelpRequests(), newRequest])
}

export function updateHelpRequest(id, changes, ownerEmail = getCurrentUserEmail()) {
  const requests = loadHelpRequests()
  const existingRequest = requests.find((request) => String(request.id) === String(id))

  if (!existingRequest || !isOwnHelpRequest(existingRequest, ownerEmail)) return false

  return saveList(
    requests.map((request) =>
      String(request.id) === String(id) ? { ...request, ...changes } : request,
    ),
  )
}

export function deleteHelpRequest(id, ownerEmail = getCurrentUserEmail()) {
  const requests = loadHelpRequests()
  const existingRequest = requests.find((request) => String(request.id) === String(id))

  if (!existingRequest || !isOwnHelpRequest(existingRequest, ownerEmail)) return false

  if (!saveList(requests.filter((request) => String(request.id) !== String(id)))) return false

  try {
    const remainingMatchRequests = loadMatchRequests().filter(
      (matchRequest) => String(matchRequest.helpRequestId) !== String(id),
    )
    const remainingMatches = loadMatches().filter(
      (match) => String(match.helpRequestId) !== String(id),
    )

    window.localStorage.setItem(
      MATCH_REQUESTS_STORAGE_KEY,
      JSON.stringify(remainingMatchRequests),
    )
    window.localStorage.setItem(MATCHES_STORAGE_KEY, JSON.stringify(remainingMatches))
  } catch {
    // De hulpvraag zelf is verwijderd; alleen het opschonen van koppelingen is niet gelukt.
  }

  return true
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

export function loadMatches() {
  try {
    const raw = window.localStorage.getItem(MATCHES_STORAGE_KEY)
    const matches = raw ? JSON.parse(raw) : []

    return Array.isArray(matches) ? matches : []
  } catch {
    return []
  }
}

export function getMatchForHelpRequest(helpRequestId) {
  return loadMatches().find(
    (match) => String(match.helpRequestId) === String(helpRequestId),
  )
}

export function getMatchesForCoach(coachEmail) {
  const normalizedEmail = (coachEmail ?? '').trim().toLowerCase()
  if (!normalizedEmail) return []

  return loadMatches().filter(
    (match) => (match.coachAccountEmail ?? '').trim().toLowerCase() === normalizedEmail,
  )
}

function saveMatches(matches) {
  try {
    window.localStorage.setItem(MATCHES_STORAGE_KEY, JSON.stringify(matches))
    return true
  } catch {
    return false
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
  const currentEmail = getCurrentUserEmail()
  if (!isStudentEmail(currentEmail)) return false

  const alreadyRequested = loadMatchRequests().some(
    (existingRequest) =>
      String(existingRequest.helpRequestId) === String(helpRequest?.id) &&
      (existingRequest.coachAccountEmail || existingRequest.coachContact?.email || '')
        .trim()
        .toLowerCase() === currentEmail,
  )

  if (
    !helpRequest ||
    helpRequest.status !== 'open' ||
    helpRequest.matchId ||
    alreadyRequested ||
    !sharedDays.includes(matchRequest.meetingDay) ||
    (ownerEmail && ownerEmail === currentEmail)
  ) {
    return false
  }

  const newMatchRequest = {
    ...matchRequest,
    meetingDay: sharedDays[0],
    studentEmail: ownerEmail,
    coachAccountEmail: currentEmail,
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

export function updateMatchRequest(id, status, meetingTime, rejectionReason = '') {
  if (!['approved', 'rejected'].includes(status)) return false

  const matchRequests = loadMatchRequests()
  const currentRequest = matchRequests.find(
    (matchRequest) => String(matchRequest.id) === String(id),
  )

  if (!currentRequest || (currentRequest.status ?? 'pending') !== 'pending') return false

  const helpRequest = getHelpRequest(currentRequest.helpRequestId)
  const learnerContact = helpRequest?.contactgegevens
  const coachContact = currentRequest.coachContact
  const meetingDate = status === 'approved'
    ? getNextMeetingDate(currentRequest.meetingDay, meetingTime)
    : null

  if (status === 'approved') {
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
    const now = new Date().toISOString()
    const allMatches = loadMatches().filter(
      (match) => String(match.matchRequestId) !== String(currentRequest.id),
    )
    const updatedRequest = {
      ...currentRequest,
      status,
      statusBijgewerktOp: now,
    }

    if (status === 'approved') {
      const match = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        matchRequestId: currentRequest.id,
        helpRequestId: currentRequest.helpRequestId,
        helpRequestTitle: currentRequest.helpRequestTitle ?? helpRequest?.titel ?? '',
        studentEmail: (
          currentRequest.studentEmail ||
          helpRequest?.studentEmail ||
          learnerContact.email ||
          ''
        ).trim().toLowerCase(),
        studentContact: {
          naam: learnerContact.naam,
          email: learnerContact.email,
          beschikbaarheid: learnerContact.beschikbaarheid ?? '',
        },
        coachAccountEmail: (
          currentRequest.coachAccountEmail ||
          coachContact.email ||
          ''
        ).trim().toLowerCase(),
        coachContact: { ...coachContact },
        meetingDay: currentRequest.meetingDay,
        meetingDate,
        meetingTime,
        status: 'active',
        aangemaaktOp: now,
      }

      if (!saveMatches([...allMatches, match])) return false

      updatedRequest.matchId = match.id
      updatedRequest.match = match
      updatedRequest.meetingDate = meetingDate
      updatedRequest.meetingTime = meetingTime
    } else {
      delete updatedRequest.match
      delete updatedRequest.matchId
      delete updatedRequest.meetingDate
      delete updatedRequest.meetingTime
      updatedRequest.rejectionReason = rejectionReason
      saveMatches(allMatches)
    }

    const updatedRequests = matchRequests.map((matchRequest) => {
      if (String(matchRequest.id) === String(id)) return updatedRequest

      // Eén hulpvraag leidt tot maximaal één match: sluit andere open aanvragen.
      if (
        status === 'approved' &&
        (matchRequest.status ?? 'pending') === 'pending' &&
        String(matchRequest.helpRequestId) === String(currentRequest.helpRequestId)
      ) {
        return {
          ...matchRequest,
          status: 'rejected',
          rejectionReason: 'De hulpvraag is al gekoppeld aan een andere peercoach.',
          statusBijgewerktOp: now,
        }
      }

      return matchRequest
    })
    window.localStorage.setItem(MATCH_REQUESTS_STORAGE_KEY, JSON.stringify(updatedRequests))

    if (status === 'approved') {
      updateHelpRequest(
        currentRequest.helpRequestId,
        {
          status: 'matched',
          matchId: updatedRequest.matchId,
          matchedCoachAccountEmail: updatedRequest.match.coachAccountEmail,
          matchedOp: now,
        },
        currentRequest.studentEmail || learnerContact.email,
      )
    }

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
