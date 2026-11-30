import { useEffect, useState } from 'react'
import {
  approveHelpMatch,
  loadPendingHelpMatches,
} from '../utils/coachingReportStorage.js'
import { isTeacherAccount } from '../utils/helpRequestStorage.js'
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
        event.key === 'peercoach_hulpvragen'
      ) {
        setMatches(loadPendingHelpMatches())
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
    </section>
  )
}

export default TeacherMatches
