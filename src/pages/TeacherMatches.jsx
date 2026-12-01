import { useEffect, useState } from 'react'
import {
  approveHelpMatch,
  loadPendingHelpMatches,
} from '../utils/coachingReportStorage.js'
import { isTeacherAccount } from '../utils/helpRequestStorage.js'
import {
  loadTeacherStudentReviews,
  STUDENT_REVIEWS_STORAGE_KEY,
} from '../utils/studentReviewStorage.js'
import './TeacherMatches.css'

function getTodayDate() {
  const now = new Date()
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-')
}

function TeacherMatches() {
  const [matches, setMatches] = useState(loadPendingHelpMatches)
  const [reviews, setReviews] = useState(loadTeacherStudentReviews)
  const [scheduleValues, setScheduleValues] = useState({})
  const [errors, setErrors] = useState({})
  const [notice, setNotice] = useState('')
  const hasTeacherAccess = isTeacherAccount()

  useEffect(() => {
    if (!hasTeacherAccess) {
      window.location.replace('/login')
      return undefined
    }

    function refreshMatches(event) {
      if (
        !event.key ||
        event.key === 'peercoach_actieve_begeleidingen' ||
        event.key === 'peercoach_hulpvragen' ||
        event.key === STUDENT_REVIEWS_STORAGE_KEY
      ) {
        setMatches(loadPendingHelpMatches())
        setReviews(loadTeacherStudentReviews())
      }
    }

    window.addEventListener('storage', refreshMatches)
    return () => window.removeEventListener('storage', refreshMatches)
  }, [hasTeacherAccess])

  if (!hasTeacherAccess) return null

  function updateSchedule(matchId, field, value) {
    setScheduleValues((current) => ({
      ...current,
      [matchId]: {
        date: current[matchId]?.date ?? '',
        time: current[matchId]?.time ?? '',
        ...current[matchId],
        [field]: value,
      },
    }))
  }

  function approveMatch(event, match) {
    event.preventDefault()
    const values = scheduleValues[match.id] ?? {}

    if (!approveHelpMatch(match.helpRequestId, values.date, values.time)) {
      setErrors((current) => ({
        ...current,
        [match.id]: 'Kies een datum en tijd in de toekomst. Het matchverzoek kon niet worden goedgekeurd.',
      }))
      return
    }

    setMatches(loadPendingHelpMatches())
    setErrors((current) => {
      const next = { ...current }
      delete next[match.id]
      return next
    })
    setNotice(`De match voor ${match.requestTitle} is goedgekeurd en ingepland.`)
  }

  return (
    <section className="teacher-matches" aria-labelledby="teacher-matches-title">
      <header className="teacher-matches__header">
        <p className="portal-eyebrow">ALLEEN VOOR DOCENTEN</p>
        <h1 id="teacher-matches-title">Matchverzoeken</h1>
        <p>
          Bekijk welke student een hulpvraag heeft opgepakt. Keur de match goed en plan
          samen een datum en tijd in.
        </p>
      </header>

      {notice && <p className="teacher-matches__notice" role="status">{notice}</p>}

      <div className="teacher-matches__section-heading">
        <h2>Wacht op jouw goedkeuring</h2>
        <span>{matches.length}</span>
      </div>

      {matches.length === 0 ? (
        <div className="teacher-matches__empty">
          <span aria-hidden="true">✓</span>
          <h2>Geen open matchverzoeken</h2>
          <p>Nieuwe verzoeken van studenten verschijnen hier zodra ze een hulpvraag oppakken.</p>
        </div>
      ) : (
        <div className="teacher-matches__list">
          {matches.map((match) => {
            const values = scheduleValues[match.id] ?? { date: '', time: '' }

            return (
              <article className="teacher-match-card" key={match.id}>
                <div className="teacher-match-card__heading">
                  <div>
                    <p>{match.requestSubject || 'Hulpvraag'}</p>
                    <h2>{match.requestTitle}</h2>
                  </div>
                  <span>Wacht op goedkeuring</span>
                </div>

                {match.requestDescription && (
                  <p className="teacher-match-card__description">{match.requestDescription}</p>
                )}

                <dl className="teacher-match-card__students">
                  <div>
                    <dt>Student met hulpvraag</dt>
                    <dd>{match.requestOwnerEmail || 'Onbekende student'}</dd>
                  </div>
                  <div>
                    <dt>Student die de hulp oppakt</dt>
                    <dd>{match.peercoachIdentity}</dd>
                  </div>
                </dl>

                <form
                  className="teacher-match-card__form"
                  onSubmit={(event) => approveMatch(event, match)}
                >
                  <h3>Kies het begeleidingsmoment</h3>
                  <div className="teacher-match-card__fields">
                    <label>
                      Datum
                      <input
                        type="date"
                        min={getTodayDate()}
                        required
                        value={values.date}
                        onChange={(event) => updateSchedule(match.id, 'date', event.target.value)}
                      />
                    </label>
                    <label>
                      Tijd
                      <input
                        type="time"
                        required
                        value={values.time}
                        onChange={(event) => updateSchedule(match.id, 'time', event.target.value)}
                      />
                    </label>
                  </div>
                  <p className="teacher-match-card__hint">
                    Het moment duurt 60 minuten en verschijnt na goedkeuring in beide roosters.
                  </p>
                  {errors[match.id] && (
                    <p className="teacher-match-card__error" role="alert">{errors[match.id]}</p>
                  )}
                  <button type="submit">Match goedkeuren en inplannen</button>
                </form>
              </article>
            )
          })}
        </div>
      )}

      <section className="teacher-matches__reviews" aria-labelledby="teacher-reviews-title">
        <div className="teacher-matches__section-heading">
          <h2 id="teacher-reviews-title">Ontvangen beoordelingen</h2>
          <span>{reviews.length}</span>
        </div>
        {reviews.length === 0 ? (
          <p className="teacher-matches__reviews-empty">
            Ingestuurde beoordelingen van studenten verschijnen hier. Alleen docenten kunnen deze lezen.
          </p>
        ) : (
          <div className="teacher-matches__list">
            {reviews.map((review) => (
              <article className="teacher-review-card" key={review.id}>
                <div className="teacher-review-card__heading">
                  <div>
                    <p>{review.match.requestSubject || 'PeerCoach-begeleiding'}</p>
                    <h3>{review.match.requestTitle}</h3>
                  </div>
                  <span className="teacher-review-card__rating" aria-label={`${review.rating} van de 5 sterren`}>
                    {'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}
                    <small>{review.rating}/5</small>
                  </span>
                </div>
                <dl className="teacher-match-card__students">
                  <div>
                    <dt>Student met hulpvraag</dt>
                    <dd>{review.reviewerEmail}</dd>
                  </div>
                  <div>
                    <dt>Beoordeelde peercoach</dt>
                    <dd>{review.match.peercoachIdentity}</dd>
                  </div>
                </dl>
                <p className="teacher-review-card__comments">{review.comments}</p>
                <time className="teacher-review-card__date" dateTime={review.submittedAt}>
                  Ingestuurd op {new Intl.DateTimeFormat('nl-NL', {
                    dateStyle: 'long',
                    timeStyle: 'short',
                  }).format(new Date(review.submittedAt))}
                </time>
              </article>
            ))}
          </div>
        )}
      </section>
    </section>
  )
}

export default TeacherMatches
