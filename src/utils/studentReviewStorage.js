import {
  getCurrentUserEmail,
  isStudentAccount,
  isTeacherAccount,
} from './helpRequestStorage.js'
import { loadApprovedMatchesForUser } from './coachingReportStorage.js'

export const STUDENT_REVIEWS_STORAGE_KEY = 'peercoach_studentbeoordelingen'

function loadReviews() {
  try {
    const raw = window.localStorage.getItem(STUDENT_REVIEWS_STORAGE_KEY)
    const reviews = raw ? JSON.parse(raw) : []
    return Array.isArray(reviews) ? reviews : []
  } catch {
    return []
  }
}

function getReviewDueAt(match) {
  const scheduledAt = new Date(`${match.scheduledDate}T${match.scheduledTime}`)
  if (Number.isNaN(scheduledAt.getTime())) return null

  return new Date(scheduledAt.getTime() + 30 * 60 * 1000)
}

export function loadPendingStudentReviews(email = getCurrentUserEmail()) {
  const normalizedEmail = email.trim().toLowerCase()
  if (!isStudentAccount() || normalizedEmail !== getCurrentUserEmail()) return []

  const reviews = loadReviews()
  const now = Date.now()

  return loadApprovedMatchesForUser(normalizedEmail)
    .filter((match) => match.requestOwnerEmail === normalizedEmail)
    .map((match) => ({ ...match, reviewDueAt: getReviewDueAt(match) }))
    .filter((match) => (
      match.reviewDueAt &&
      match.reviewDueAt.getTime() <= now &&
      !reviews.some((review) => review.matchId === match.id)
    ))
}

export function saveStudentReview(helpRequestId, rating, comments) {
  const reviewerEmail = getCurrentUserEmail()
  const normalizedComments = typeof comments === 'string' ? comments.trim() : ''

  if (
    !isStudentAccount() ||
    !Number.isInteger(rating) ||
    rating < 1 ||
    rating > 5 ||
    !normalizedComments ||
    normalizedComments.length > 1500
  ) {
    return false
  }

  const match = loadApprovedMatchesForUser(reviewerEmail).find(
    (item) => (
      String(item.helpRequestId) === String(helpRequestId) &&
      item.requestOwnerEmail === reviewerEmail
    ),
  )
  const reviewDueAt = match && getReviewDueAt(match)
  if (!match || !reviewDueAt || reviewDueAt.getTime() > Date.now()) return false

  const reviews = loadReviews()
  if (reviews.some((review) => review.matchId === match.id)) return false

  const review = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    matchId: match.id,
    helpRequestId: match.helpRequestId,
    reviewerEmail,
    rating,
    comments: normalizedComments,
    submittedAt: new Date().toISOString(),
  }

  try {
    window.localStorage.setItem(
      STUDENT_REVIEWS_STORAGE_KEY,
      JSON.stringify([...reviews, review]),
    )
    return review
  } catch {
    return false
  }
}

export function loadTeacherStudentReviews() {
  if (!isTeacherAccount()) return []

  return loadReviews()
    .flatMap((review) => {
      const match = loadApprovedMatchesForUser(review.reviewerEmail)
        .find((item) => item.id === review.matchId)
      return match ? [{ ...review, match }] : []
    })
    .sort((first, second) => (
      new Date(second.submittedAt) - new Date(first.submittedAt)
    ))
}
