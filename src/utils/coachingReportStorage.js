import { getHelpRequest, loadHelpRequests, updateHelpRequest } from './helpRequestStorage.js'

const ACTIVE_CLAIMS_STORAGE_KEY = 'peercoach_actieve_begeleidingen'
const GUIDANCE_REPORTS_STORAGE_KEY = 'peercoach_begeleidingsverslagen'

function getPeercoachEmail() {
  return (
    window.localStorage.getItem('email') ||
    window.sessionStorage.getItem('email') ||
    ''
  ).trim().toLowerCase()
}

function getPeercoachIdentity() {
  return getPeercoachEmail() || 'demo-peercoach'
}

function loadList(storageKey) {
  try {
    const raw = window.localStorage.getItem(storageKey)
    const items = raw ? JSON.parse(raw) : []
    return Array.isArray(items) ? items : []
  } catch {
    return []
  }
}

function getClaimId(claim) {
  return claim.id || `${claim.peercoachIdentity}:${claim.helpRequestId}`
}

function findGuidanceClaim(helpRequestId, peercoachIdentity) {
  return loadList(ACTIVE_CLAIMS_STORAGE_KEY).find(
    (claim) => (
      String(claim.helpRequestId) === String(helpRequestId) &&
      claim.peercoachIdentity === peercoachIdentity
    ),
  )
}

function reportBelongsToClaim(report, claim) {
  return (
    String(report.helpRequestId) === String(claim.helpRequestId) &&
    report.peercoachIdentity === claim.peercoachIdentity &&
    (!report.claimId || report.claimId === getClaimId(claim))
  )
}

function isCompleted(claim) {
  return claim.status === 'afgerond' || claim.status === 'completed'
}

function isPendingMatch(claim) {
  return claim.status === 'wacht_op_docent' && claim.approved !== true
}

function getLocalDateKey(date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}

function isValidReport(report) {
  const dateParts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(report.date ?? '')
  if (!dateParts) return false

  const [, yearValue, monthValue, dayValue] = dateParts
  const date = new Date(Number(yearValue), Number(monthValue) - 1, Number(dayValue))

  return Boolean(
    date.getFullYear() === Number(yearValue) &&
    date.getMonth() === Number(monthValue) - 1 &&
    date.getDate() === Number(dayValue) &&
    report.date <= getLocalDateKey(new Date()) &&
    report.topics?.trim() &&
    report.progress?.trim()
  )
}

export function loadActiveHelpRequestIds() {
  const peercoachIdentity = getPeercoachIdentity()

  return loadList(ACTIVE_CLAIMS_STORAGE_KEY)
    .filter((claim) => (
      claim.peercoachIdentity === peercoachIdentity &&
      !isCompleted(claim) &&
      !isPendingMatch(claim)
    ))
    .map((claim) => claim.helpRequestId)
}

export function loadClaimedHelpRequestIds() {
  const peercoachIdentity = getPeercoachIdentity()

  return loadList(ACTIVE_CLAIMS_STORAGE_KEY)
    .filter((claim) => claim.peercoachIdentity === peercoachIdentity)
    .map((claim) => claim.helpRequestId)
}

export function loadCompletedHelpRequestIds() {
  return loadList(ACTIVE_CLAIMS_STORAGE_KEY)
    .filter(isCompleted)
    .map((claim) => claim.helpRequestId)
}

export function loadGuidanceStatus(helpRequestId) {
  const claim = findGuidanceClaim(helpRequestId, getPeercoachIdentity())
  if (!claim) return null

  return {
    status: isPendingMatch(claim)
      ? 'wacht_op_docent'
      : isCompleted(claim)
        ? 'afgerond'
        : 'in_behandeling',
    completedAt: claim.completedAt ?? null,
  }
}

export function claimHelpRequest(helpRequestId, requestDetails = {}) {
  const peercoachIdentity = getPeercoachEmail()
  if (!helpRequestId || !/^[^\s@]+@student\.zadkine\.nl$/i.test(peercoachIdentity)) return false

  const claims = loadList(ACTIVE_CLAIMS_STORAGE_KEY)
  const request = getHelpRequest(helpRequestId)
  if (request?.aangemaaktDoor === peercoachIdentity) return false

  const existingClaim = claims.find(
    (claim) => String(claim.helpRequestId) === String(helpRequestId),
  )

  if (existingClaim) return existingClaim.peercoachIdentity === peercoachIdentity
  if (request && request.status !== 'open') return false

  const requiresTeacherApproval = Boolean(request?.aangemaaktDoor)
  const claim = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    helpRequestId,
    peercoachIdentity,
    requestOwnerEmail: request?.aangemaaktDoor ?? '',
    requestTitle: requestDetails.title || request?.titel || `Hulpvraag ${helpRequestId}`,
    requestSubject: requestDetails.subject || request?.vak || '',
    status: requiresTeacherApproval ? 'wacht_op_docent' : 'in_behandeling',
    approved: !requiresTeacherApproval,
    aangemaaktOp: new Date().toISOString(),
  }

  try {
    window.localStorage.setItem(
      ACTIVE_CLAIMS_STORAGE_KEY,
      JSON.stringify([...claims, claim]),
    )
  } catch {
    return false
  }

  const nextRequestStatus = requiresTeacherApproval
    ? 'match_in_afwachting'
    : 'in_behandeling'

  if (request && !updateHelpRequest(helpRequestId, { status: nextRequestStatus })) {
    try {
      window.localStorage.setItem(ACTIVE_CLAIMS_STORAGE_KEY, JSON.stringify(claims))
    } catch {
      return false
    }
    return false
  }

  return true
}

export function loadPendingHelpMatches() {
  const requests = loadHelpRequests()

  return loadList(ACTIVE_CLAIMS_STORAGE_KEY)
    .filter(isPendingMatch)
    .map((claim) => {
      const request = requests.find(
        (item) => String(item.id) === String(claim.helpRequestId),
      )

      return {
        ...claim,
        requestTitle: claim.requestTitle || request?.titel || `Hulpvraag ${claim.helpRequestId}`,
        requestSubject: claim.requestSubject || request?.vak || '',
        requestOwnerEmail: claim.requestOwnerEmail || request?.aangemaaktDoor || '',
        requestDescription: request?.omschrijving || '',
      }
    })
    .sort((first, second) => (
      new Date(first.aangemaaktOp) - new Date(second.aangemaaktOp)
    ))
}

export function approveHelpMatch(helpRequestId, scheduledDate, scheduledTime) {
  const teacherEmail = (
    window.localStorage.getItem('email') ||
    window.sessionStorage.getItem('email') ||
    ''
  ).trim().toLowerCase()

  if (
    !/^[^\s@]+@tcrmbo\.nl$/i.test(teacherEmail) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(scheduledDate) ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(scheduledTime)
  ) {
    return false
  }

  const [, yearValue, monthValue, dayValue] = /^(\d{4})-(\d{2})-(\d{2})$/.exec(scheduledDate)
  const scheduledDateValue = new Date(
    Number(yearValue),
    Number(monthValue) - 1,
    Number(dayValue),
  )
  if (
    scheduledDateValue.getFullYear() !== Number(yearValue) ||
    scheduledDateValue.getMonth() !== Number(monthValue) - 1 ||
    scheduledDateValue.getDate() !== Number(dayValue)
  ) {
    return false
  }

  const scheduledAt = new Date(`${scheduledDate}T${scheduledTime}`)
  if (Number.isNaN(scheduledAt.getTime()) || scheduledAt <= new Date()) return false

  const requests = loadHelpRequests()
  const request = requests.find(
    (item) => String(item.id) === String(helpRequestId),
  )
  if (!request || request.status !== 'match_in_afwachting') return false

  const claims = loadList(ACTIVE_CLAIMS_STORAGE_KEY)
  const claimIndex = claims.findIndex(
    (claim) => (
      String(claim.helpRequestId) === String(helpRequestId) &&
      isPendingMatch(claim)
    ),
  )
  if (claimIndex === -1) return false

  const approvedAt = new Date().toISOString()
  const approvedClaim = {
    ...claims[claimIndex],
    status: 'in_behandeling',
    approved: true,
    scheduledDate,
    scheduledTime,
    approvedAt,
    approvedBy: teacherEmail,
  }
  const updatedClaims = claims.map((claim, index) => (
    index === claimIndex ? approvedClaim : claim
  ))

  try {
    window.localStorage.setItem(ACTIVE_CLAIMS_STORAGE_KEY, JSON.stringify(updatedClaims))
  } catch {
    return false
  }

  if (!updateHelpRequest(helpRequestId, { status: 'in_behandeling' })) {
    try {
      window.localStorage.setItem(ACTIVE_CLAIMS_STORAGE_KEY, JSON.stringify(claims))
    } catch {
      return false
    }
    return false
  }

  return approvedClaim
}

export function loadApprovedMatchesForUser(email) {
  const normalizedEmail = (email ?? '').trim().toLowerCase()
  if (!normalizedEmail) return []

  const requests = loadHelpRequests()
  return loadList(ACTIVE_CLAIMS_STORAGE_KEY)
    .filter((claim) => (
      claim.approved === true &&
      (
        claim.peercoachIdentity === normalizedEmail ||
        claim.requestOwnerEmail === normalizedEmail
      ) &&
      claim.scheduledDate &&
      claim.scheduledTime
    ))
    .map((claim) => {
      const request = requests.find(
        (item) => String(item.id) === String(claim.helpRequestId),
      )

      return {
        ...claim,
        requestTitle: claim.requestTitle || request?.titel || `Hulpvraag ${claim.helpRequestId}`,
        requestSubject: claim.requestSubject || request?.vak || '',
        requestOwnerEmail: claim.requestOwnerEmail || request?.aangemaaktDoor || '',
      }
    })
    .sort((first, second) => (
      `${first.scheduledDate}T${first.scheduledTime}`
        .localeCompare(`${second.scheduledDate}T${second.scheduledTime}`)
    ))
}

export function loadGuidanceReports(helpRequestId) {
  const peercoachIdentity = getPeercoachIdentity()
  const claim = findGuidanceClaim(helpRequestId, peercoachIdentity)
  if (!claim) return []

  return loadList(GUIDANCE_REPORTS_STORAGE_KEY)
    .filter((report) => reportBelongsToClaim(report, claim))
    .sort((first, second) => (
      String(second.date ?? '').localeCompare(String(first.date ?? '')) ||
      new Date(second.createdAt) - new Date(first.createdAt)
    ))
}

export function loadGuidancePrograms({ includeAllPeercoaches = false } = {}) {
  const peercoachIdentity = getPeercoachIdentity()
  const requests = loadHelpRequests()
  const reports = loadList(GUIDANCE_REPORTS_STORAGE_KEY)

  return loadList(ACTIVE_CLAIMS_STORAGE_KEY)
    .filter((claim) => includeAllPeercoaches || claim.peercoachIdentity === peercoachIdentity)
    .filter((claim) => !isPendingMatch(claim))
    .map((claim) => {
      const request = requests.find(
        (item) => String(item.id) === String(claim.helpRequestId),
      )

      return {
        ...claim,
        status: isCompleted(claim) ? 'afgerond' : 'in_behandeling',
        requestTitle: claim.requestTitle || request?.titel || `Hulpvraag ${claim.helpRequestId}`,
        requestSubject: claim.requestSubject || request?.vak || '',
        reports: reports
          .filter((report) => reportBelongsToClaim(report, claim))
          .sort((first, second) => (
            String(first.date ?? '').localeCompare(String(second.date ?? '')) ||
            new Date(first.createdAt) - new Date(second.createdAt)
          )),
      }
    })
    .sort((first, second) => (
      Number(first.status === 'afgerond') - Number(second.status === 'afgerond') ||
      new Date(second.aangemaaktOp) - new Date(first.aangemaaktOp)
    ))
}

export function saveGuidanceReport(report) {
  const peercoachIdentity = getPeercoachIdentity()
  const claim = findGuidanceClaim(report.helpRequestId, peercoachIdentity)

  if (
    !claim ||
    isCompleted(claim) ||
    !isValidReport(report)
  ) {
    return false
  }

  const savedReport = {
    ...report,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    claimId: getClaimId(claim),
    peercoachIdentity,
    createdAt: new Date().toISOString(),
  }

  try {
    const reports = loadList(GUIDANCE_REPORTS_STORAGE_KEY)
    window.localStorage.setItem(
      GUIDANCE_REPORTS_STORAGE_KEY,
      JSON.stringify([...reports, savedReport]),
    )
    return savedReport
  } catch {
    return false
  }
}

export function updateGuidanceReport(helpRequestId, reportId, changes) {
  const peercoachIdentity = getPeercoachIdentity()
  const claim = findGuidanceClaim(helpRequestId, peercoachIdentity)
  const reports = loadList(GUIDANCE_REPORTS_STORAGE_KEY)
  const reportIndex = claim && !isCompleted(claim)
    ? reports.findIndex(
      (report) => (
        String(report.id) === String(reportId) &&
        String(report.helpRequestId) === String(helpRequestId) &&
        report.peercoachIdentity === peercoachIdentity &&
        (!report.claimId || report.claimId === getClaimId(claim))
      ),
    )
    : -1

  if (!claim || reportIndex === -1 || !isValidReport(changes)) return false

  const updatedReport = {
    ...reports[reportIndex],
    date: changes.date,
    topics: changes.topics.trim(),
    progress: changes.progress.trim(),
    followUp: (changes.followUp ?? '').trim(),
    comments: (changes.comments ?? '').trim(),
    updatedAt: new Date().toISOString(),
  }
  const updatedReports = reports.map((report, index) => (
    index === reportIndex ? updatedReport : report
  ))

  try {
    window.localStorage.setItem(
      GUIDANCE_REPORTS_STORAGE_KEY,
      JSON.stringify(updatedReports),
    )
    return updatedReport
  } catch {
    return false
  }
}

export function completeGuidance(helpRequestId) {
  const peercoachIdentity = getPeercoachIdentity()
  const claims = loadList(ACTIVE_CLAIMS_STORAGE_KEY)
  const claimIndex = claims.findIndex(
    (claim) => (
      String(claim.helpRequestId) === String(helpRequestId) &&
      claim.peercoachIdentity === peercoachIdentity
    ),
  )
  if (claimIndex === -1) return false

  const claim = claims[claimIndex]
  if (isCompleted(claim)) return claim

  const reports = loadList(GUIDANCE_REPORTS_STORAGE_KEY)
  if (!reports.some((report) => reportBelongsToClaim(report, claim))) return false

  const completedClaim = {
    ...claim,
    status: 'afgerond',
    completedAt: new Date().toISOString(),
  }
  const updatedClaims = claims.map((item, index) => (
    index === claimIndex ? completedClaim : item
  ))
  const request = getHelpRequest(helpRequestId)

  try {
    window.localStorage.setItem(
      ACTIVE_CLAIMS_STORAGE_KEY,
      JSON.stringify(updatedClaims),
    )
  } catch {
    return false
  }

  if (request && request.status !== 'afgerond' && !updateHelpRequest(helpRequestId, { status: 'afgerond' })) {
    try {
      window.localStorage.setItem(ACTIVE_CLAIMS_STORAGE_KEY, JSON.stringify(claims))
    } catch {
      return false
    }
    return false
  }

  return completedClaim
}
