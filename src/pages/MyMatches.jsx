import { useEffect, useState } from 'react'
import {
  getCurrentUserEmail,
  getMatchesForCoach,
} from '../utils/helpRequestStorage.js'

const STATUS_LABELS = {
  active: 'Match actief',
  afgerond: 'Afgerond',
}

function formatDate(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Datum onbekend'

  return new Intl.DateTimeFormat('nl-NL', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date)
}

function formatAppointment(match) {
  if (!match.meetingDate) return match.meetingDay || 'Nog niet gepland'

  const date = new Date(`${match.meetingDate}T${match.meetingTime || '00:00'}:00`)
  if (Number.isNaN(date.getTime())) return match.meetingDate

  return new Intl.DateTimeFormat('nl-NL', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    ...(match.meetingTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  }).format(date)
}

export default function MyMatches() {
  const currentEmail = getCurrentUserEmail()
  const [matches, setMatches] = useState(() => getMatchesForCoach(currentEmail))

  useEffect(() => {
    function refreshMatches() {
      setMatches(getMatchesForCoach(getCurrentUserEmail()))
    }

    window.addEventListener('storage', refreshMatches)
    return () => window.removeEventListener('storage', refreshMatches)
  }, [])

  return (
    <section className="request-page" aria-labelledby="my-matches-title">
      <div className="request-page__heading request-page__heading--actions">
        <div>
          <p className="request-eyebrow">ALS PEERCOACH</p>
          <h1 id="my-matches-title">Mijn matches</h1>
          <p>
            Hier zie je de hulpvragen waaraan je gekoppeld bent. De leerlinggegevens
            worden pas zichtbaar nadat een docent je matchverzoek heeft goedgekeurd.
          </p>
        </div>
        <a className="request-button request-button--secondary" href="/hulpvragen">
          Open hulpvragen
        </a>
      </div>

      {!currentEmail ? (
        <div className="request-panel request-empty">
          <span aria-hidden="true">✦</span>
          <h2>Log in om je matches te zien</h2>
          <p>Log in met je peercoachaccount om je goedgekeurde matches te bekijken.</p>
          <a className="request-button request-button--primary" href="/login">Inloggen</a>
        </div>
      ) : matches.length === 0 ? (
        <div className="request-panel request-empty">
          <span aria-hidden="true">✦</span>
          <h2>Nog geen match</h2>
          <p>
            Zodra een docent je matchverzoek goedkeurt, verschijnt de match hier met de
            gegevens van de leerling.
          </p>
          <a className="request-button request-button--primary" href="/hulpvragen">
            Bekijk open hulpvragen
          </a>
        </div>
      ) : (
        <div className="request-list">
          {matches.map((match) => (
            <article className="request-card" key={match.id}>
              <div className="request-card__top">
                <div className="request-card__tags">
                  <span className="request-badge request-badge--subject">
                    {match.meetingDay || 'Match'}
                  </span>
                </div>
                <span className="request-badge request-badge--done">
                  {STATUS_LABELS[match.status] ?? STATUS_LABELS.active}
                </span>
              </div>

              <h2>{match.helpRequestTitle || 'Begeleiding'}</h2>
              <p className="request-card__date">
                Match aangemaakt op {formatDate(match.aangemaaktOp)}
              </p>

              <div className="request-match__contact">
                <strong>Leerling</strong>
                <span>{match.studentContact?.naam || 'Onbekend'}</span>
                {match.studentContact?.email && (
                  <a href={`mailto:${match.studentContact.email}`}>
                    {match.studentContact.email}
                  </a>
                )}
                {match.studentContact?.beschikbaarheid && (
                  <span>Beschikbaarheid: {match.studentContact.beschikbaarheid}</span>
                )}
              </div>

              <p className="request-match__closed">
                Afspraak: <strong>{formatAppointment(match)}</strong>
              </p>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
