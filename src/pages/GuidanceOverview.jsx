import { useEffect, useState } from 'react'
import { loadGuidancePrograms } from '../utils/coachingReportStorage.js'
import './GuidanceOverview.css'

function isTeacherAccount() {
  const email = (localStorage.getItem('email') || sessionStorage.getItem('email') || '').trim()
  return /^[^\s@]+@tcrmbo\.nl$/i.test(email)
}

function formatDate(value) {
  const dateValue = /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value
  const date = new Date(dateValue)
  if (Number.isNaN(date.getTime())) return 'Datum onbekend'

  return new Intl.DateTimeFormat('nl-NL', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date)
}

function GuidanceProgramCard({ program, teacherView }) {
  const latestReport = program.reports[program.reports.length - 1]
  const isCompleted = program.status === 'afgerond'

  return (
    <article className="guidance-program">
      <div className="guidance-program__heading">
        <div>
          <p className="guidance-program__subject">{program.requestSubject || 'PeerCoach-begeleiding'}</p>
          <h3>{program.requestTitle}</h3>
        </div>
        <span className={`guidance-program__status${isCompleted ? ' guidance-program__status--completed' : ''}`}>
          {isCompleted ? 'Afgerond' : 'In behandeling'}
        </span>
      </div>

      <dl className="guidance-program__details">
        <div>
          <dt>Gestart</dt>
          <dd>{formatDate(program.aangemaaktOp)}</dd>
        </div>
        <div>
          <dt>Peercoach</dt>
          <dd>{program.peercoachIdentity}</dd>
        </div>
        {program.completedAt && (
          <div>
            <dt>Afgerond op</dt>
            <dd>{formatDate(program.completedAt)}</dd>
          </div>
        )}
      </dl>

      {latestReport && (
        <section className="guidance-program__progress" aria-label="Laatste voortgang">
          <h4>Laatste voortgang · {formatDate(latestReport.date)}</h4>
          <p>{latestReport.progress}</p>
        </section>
      )}

      <details className="guidance-program__reports" open={teacherView && isCompleted}>
        <summary>Begeleidingsverslagen <span>{program.reports.length}</span></summary>
        {program.reports.length === 0 ? (
          <p className="guidance-program__empty">Er zijn nog geen verslagen toegevoegd.</p>
        ) : (
          <div className="guidance-program__report-list">
            {program.reports.map((report) => (
              <article className="guidance-program__report" key={report.id}>
                <time dateTime={report.date}>{formatDate(report.date)}</time>
                <dl>
                  <div><dt>Besproken onderwerpen</dt><dd>{report.topics}</dd></div>
                  <div><dt>Voortgang</dt><dd>{report.progress}</dd></div>
                  {report.followUp && <div><dt>Vervolgafspraken</dt><dd>{report.followUp}</dd></div>}
                  {report.comments && <div><dt>Opmerkingen</dt><dd>{report.comments}</dd></div>}
                </dl>
              </article>
            ))}
          </div>
        )}
      </details>
    </article>
  )
}

export default function GuidanceOverview({ teacherView = false }) {
  const [programs, setPrograms] = useState(
    () => loadGuidancePrograms({ includeAllPeercoaches: teacherView }),
  )
  const hasTeacherAccess = isTeacherAccount()

  useEffect(() => {
    if (teacherView && !hasTeacherAccess) {
      window.location.replace('/login')
      return undefined
    }

    function refreshPrograms(event) {
      if (
        !event.key ||
        event.key === 'peercoach_actieve_begeleidingen' ||
        event.key === 'peercoach_begeleidingsverslagen' ||
        event.key === 'peercoach_hulpvragen'
      ) {
        setPrograms(loadGuidancePrograms({ includeAllPeercoaches: teacherView }))
      }
    }

    window.addEventListener('storage', refreshPrograms)
    return () => window.removeEventListener('storage', refreshPrograms)
  }, [hasTeacherAccess, teacherView])

  if (teacherView && !hasTeacherAccess) return null

  const activePrograms = programs.filter((program) => program.status !== 'afgerond')
  const completedPrograms = programs.filter((program) => program.status === 'afgerond')

  function renderGroup(title, entries, emptyMessage) {
    const headingId = `guidance-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`

    return (
      <section className="guidance-overview__group" aria-labelledby={headingId}>
        <div className="guidance-overview__group-heading">
          <h2 id={headingId}>{title}</h2>
          <span>{entries.length}</span>
        </div>
        {entries.length === 0 ? (
          <p className="guidance-overview__empty">{emptyMessage}</p>
        ) : (
          <div className="guidance-overview__list">
            {entries.map((program) => (
              <GuidanceProgramCard
                key={program.id || `${program.peercoachIdentity}-${program.helpRequestId}`}
                program={program}
                teacherView={teacherView}
              />
            ))}
          </div>
        )}
      </section>
    )
  }

  return (
    <main className="guidance-overview">
      <header className="guidance-overview__header">
        <a href={teacherView ? '/portaal' : '/hulpvragen'}>← {teacherView ? 'Terug naar portaal' : 'Open hulpvragen'}</a>
        <p>{teacherView ? 'DOCENTENOVERZICHT' : 'PEERCOACH-OVERZICHT'}</p>
        <h1>{teacherView ? 'Voortgang peercoach-trajecten' : 'Mijn begeleidingstrajecten'}</h1>
        <span>
          {teacherView
            ? 'Volg actieve trajecten en bekijk de verslagen en eindverslagen van studenten.'
            : 'Bekijk de status en verslagen van hulpvragen die je hebt opgepakt.'}
        </span>
      </header>

      <div className="guidance-overview__summary" aria-label="Trajecten in cijfers">
        <div><strong>{activePrograms.length}</strong><span>In behandeling</span></div>
        <div><strong>{completedPrograms.length}</strong><span>Afgerond</span></div>
        <div><strong>{programs.reduce((total, program) => total + program.reports.length, 0)}</strong><span>Verslagen</span></div>
      </div>

      {renderGroup(
        'In behandeling',
        activePrograms,
        'Er zijn op dit moment geen actieve begeleidingstrajecten.',
      )}
      {renderGroup(
        'Afgerond',
        completedPrograms,
        'Afgeronde trajecten verschijnen hier en blijven beschikbaar om terug te lezen.',
      )}
    </main>
  )
}
