import { useEffect, useState } from 'react'
import {
  loadHelpRequests,
  loadMatchRequests,
  updateMatchRequest,
} from '../utils/helpRequestStorage.js'
import './MatchRequestOverview.css'

const STATUS_LABELS = {
  pending: 'In afwachting van docent',
  approved: 'Match goedgekeurd',
  rejected: 'Verzoek afgewezen',
}

const STATUS_ORDER = ['pending', 'approved', 'rejected']

const NOTICES = {
  approved: 'Match goedgekeurd. De leerling en peercoach ontvangen nu elkaars gegevens.',
  rejected: 'Matchverzoek afgewezen. Er wordt geen match gedeeld.',
}

function formatDate(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Datum onbekend'

  return new Intl.DateTimeFormat('nl-NL', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

function formatAppointment(dateValue, timeValue) {
  if (!dateValue) return ''

  const date = new Date(`${dateValue}T${timeValue || '00:00'}:00`)
  if (Number.isNaN(date.getTime())) return dateValue

  return new Intl.DateTimeFormat('nl-NL', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    ...(timeValue ? { hour: '2-digit', minute: '2-digit' } : {}),
  }).format(date)
}

function statusOf(matchRequest) {
  return matchRequest.status ?? 'pending'
}

export default function MatchRequestOverview({ embedded = false }) {
  const [matchRequests, setMatchRequests] = useState(loadMatchRequests)
  const [helpRequests, setHelpRequests] = useState(loadHelpRequests)
  const [filter, setFilter] = useState('all')
  const [meetingTimes, setMeetingTimes] = useState({})
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    function refresh() {
      setMatchRequests(loadMatchRequests())
      setHelpRequests(loadHelpRequests())
    }

    window.addEventListener('storage', refresh)
    return () => window.removeEventListener('storage', refresh)
  }, [])

  const counts = STATUS_ORDER.reduce((result, status) => {
    result[status] = matchRequests.filter((matchRequest) => statusOf(matchRequest) === status).length
    return result
  }, {})

  const visibleRequests = [...matchRequests]
    .filter((matchRequest) => filter === 'all' || statusOf(matchRequest) === filter)
    .sort((first, second) => new Date(second.aangemaaktOp) - new Date(first.aangemaaktOp))

  function getRelatedHelpRequest(matchRequest) {
    return helpRequests.find(
      (request) => String(request.id) === String(matchRequest.helpRequestId),
    )
  }

  function decideMatchRequest(matchRequest, status) {
    const meetingTime = meetingTimes[matchRequest.id] ?? ''
    const updatedMatchRequest = updateMatchRequest(matchRequest.id, status, meetingTime)

    if (!updatedMatchRequest) {
      setError(
        status === 'approved'
          ? 'Kies een geldige afspraaktijd en controleer of de leerling- en peercoachcontactgegevens aanwezig zijn.'
          : 'De status is niet opgeslagen. Vernieuw de pagina en probeer het opnieuw.',
      )
      return
    }

    setMatchRequests((current) => current.map((item) => (
      String(item.id) === String(matchRequest.id) ? updatedMatchRequest : item
    )))
    setError('')
    setNotice(NOTICES[status])
  }

  return (
    <section className={`match-page${embedded ? ' match-page--embedded' : ''}`} aria-labelledby="match-title">
      <header className="match-page__heading">
        <div>
          <p className="match-eyebrow">COÖRDINATIE</p>
          <h1 id="match-title">Matchverzoeken beheren</h1>
          <p>
            Hier zie je alle ingediende matchverzoeken, inclusief de bijbehorende anonieme
            hulpvraag en de motivatie van de peercoach. Keur een verzoek goed met een
            afspraaktijd of wijs het af. De identiteit van de leerling wordt pas na goedkeuring
            gedeeld.
          </p>
        </div>
        {!embedded && (
          <a className="match-button match-button--secondary" href="/portaal">← Terug naar portaal</a>
        )}
      </header>

      {error && <p className="match-alert" role="alert">{error}</p>}
      {notice && <p className="match-notice" role="status">{notice}</p>}

      <div className="match-stats" aria-label="Statusoverzicht van matchverzoeken">
        <div className="match-stat">
          <strong>{matchRequests.length}</strong>
          <span>Totaal</span>
        </div>
        <div className="match-stat match-stat--pending">
          <strong>{counts.pending}</strong>
          <span>In afwachting</span>
        </div>
        <div className="match-stat match-stat--approved">
          <strong>{counts.approved}</strong>
          <span>Goedgekeurd</span>
        </div>
        <div className="match-stat match-stat--rejected">
          <strong>{counts.rejected}</strong>
          <span>Afgewezen</span>
        </div>
      </div>

      <div className="match-toolbar">
        <p>
          <strong>{visibleRequests.length}</strong>{' '}
          {visibleRequests.length === 1 ? 'verzoek' : 'verzoeken'} getoond
        </p>
        <label className="match-filter">
          <span>Toon status</span>
          <select value={filter} onChange={(event) => setFilter(event.target.value)}>
            <option value="all">Alle verzoeken</option>
            <option value="pending">In afwachting</option>
            <option value="approved">Goedgekeurd</option>
            <option value="rejected">Afgewezen</option>
          </select>
        </label>
      </div>

      {visibleRequests.length === 0 ? (
        <div className="match-empty">
          <span aria-hidden="true">✦</span>
          <h2>Geen matchverzoeken</h2>
          <p>
            {matchRequests.length === 0
              ? 'Er zijn nog geen matchverzoeken ingediend.'
              : 'Er zijn geen verzoeken met deze status.'}
          </p>
        </div>
      ) : (
        <div className="match-list">
          {visibleRequests.map((matchRequest) => {
            const request = getRelatedHelpRequest(matchRequest)
            const status = statusOf(matchRequest)
            const meetingTime = meetingTimes[matchRequest.id] ?? ''
            const canApprove = Boolean(
              request?.contactgegevens?.naam &&
              request.contactgegevens.email &&
              matchRequest.coachContact?.naam &&
              matchRequest.coachContact.email,
            )

            return (
              <article className={`match-card match-card--${status}`} key={matchRequest.id}>
                <div className="match-card__top">
                  <span className={`match-badge match-badge--${status}`}>{STATUS_LABELS[status]}</span>
                  <time dateTime={matchRequest.aangemaaktOp}>
                    Ingediend op {formatDate(matchRequest.aangemaaktOp)}
                  </time>
                </div>

                <p className="match-card__label">Anonieme hulpvraag</p>
                <h2>{request?.titel ?? matchRequest.helpRequestTitle ?? 'Anonieme hulpvraag'}</h2>
                <p className="match-card__question">
                  {request?.omschrijving ?? 'De oorspronkelijke hulpvraag is niet meer beschikbaar.'}
                </p>

                <div className="match-card__grid">
                  <div>
                    <h3>Leerling (aanvrager)</h3>
                    {status === 'approved' ? (
                      request?.contactgegevens?.naam ? (
                        <p>
                          {request.contactgegevens.naam}
                          {request.contactgegevens.email && (
                            <>
                              <br />
                              <a href={`mailto:${request.contactgegevens.email}`}>{request.contactgegevens.email}</a>
                            </>
                          )}
                        </p>
                      ) : (
                        <p className="match-muted">Contactgegevens niet beschikbaar.</p>
                      )
                    ) : (
                      <p className="match-locked">
                        <span className="match-anon-badge">Anoniem</span>
                        De identiteit van de leerling wordt pas na goedkeuring gedeeld.
                      </p>
                    )}
                  </div>
                  <div>
                    <h3>Peercoach</h3>
                    <p>
                      {matchRequest.coachContact?.naam || 'Onbekend'}
                      {matchRequest.coachContact?.email && (
                        <>
                          <br />
                          <a href={`mailto:${matchRequest.coachContact.email}`}>{matchRequest.coachContact.email}</a>
                        </>
                      )}
                    </p>
                    {matchRequest.coachContact?.beschikbaarheid && (
                      <p className="match-muted">Voorstel: {matchRequest.coachContact.beschikbaarheid}</p>
                    )}
                  </div>
                </div>

                <h3>Motivatie van de peercoach</h3>
                <p className="match-card__motivation">{matchRequest.motivation}</p>

                <p className="match-muted">
                  Gedeelde beschikbare dag: <strong>{matchRequest.meetingDay}</strong>
                </p>

                {status === 'approved' && matchRequest.meetingDate && (
                  <p className="match-appointment">
                    Afspraak: <strong>{formatAppointment(matchRequest.meetingDate, matchRequest.meetingTime)}</strong>
                  </p>
                )}

                {status === 'rejected' && (
                  <p className="match-muted">
                    {matchRequest.rejectionReason || 'Er is geen match ontstaan. De leerlinggegevens blijven verborgen.'}
                  </p>
                )}

                {status === 'pending' && (
                  <div className="match-card__actions">
                    <label className="match-time">
                      <span>Afspraaktijd</span>
                      <input
                        type="time"
                        value={meetingTime}
                        required
                        aria-label={`Afspraaktijd voor ${request?.titel ?? 'de hulpvraag'}`}
                        onChange={(event) => {
                          setMeetingTimes((current) => ({
                            ...current,
                            [matchRequest.id]: event.target.value,
                          }))
                          setError('')
                        }}
                      />
                    </label>
                    <div className="match-actions">
                      <button
                        className="match-button match-button--danger"
                        type="button"
                        onClick={() => decideMatchRequest(matchRequest, 'rejected')}
                      >
                        Afwijzen
                      </button>
                      <button
                        className="match-button match-button--primary"
                        type="button"
                        disabled={!canApprove || !meetingTime}
                        title={!canApprove
                          ? 'Contactgegevens van leerling en peercoach zijn nodig.'
                          : !meetingTime
                            ? 'Kies eerst een tijd voor de afspraak.'
                            : undefined}
                        onClick={() => decideMatchRequest(matchRequest, 'approved')}
                      >
                        Goedkeuren
                      </button>
                    </div>
                    {!canApprove && (
                      <p className="match-warning">
                        Goedkeuren kan zodra de leerling- en peercoachcontactgegevens beschikbaar zijn.
                      </p>
                    )}
                  </div>
                )}
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
