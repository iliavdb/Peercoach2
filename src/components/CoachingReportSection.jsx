import { useEffect, useState } from 'react'
import {
  loadGuidanceReports,
  loadGuidanceStatus,
  saveGuidanceReport,
  updateGuidanceReport,
  completeGuidance,
} from '../utils/coachingReportStorage.js'

function getToday() {
  const date = new Date()
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}

function formatReportDate(value) {
  const date = new Date(`${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) return 'Datum onbekend'

  return new Intl.DateTimeFormat('nl-NL', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date)
}

function createEmptyForm() {
  return {
    date: getToday(),
    topics: '',
    progress: '',
    followUp: '',
    comments: '',
  }
}

export default function CoachingReportSection({ helpRequestId }) {
  const [reports, setReports] = useState(() => loadGuidanceReports(helpRequestId))
  const [guidanceStatus, setGuidanceStatus] = useState(() => loadGuidanceStatus(helpRequestId))
  const [form, setForm] = useState(createEmptyForm)
  const [formOpen, setFormOpen] = useState(false)
  const [editingReportId, setEditingReportId] = useState(null)
  const [confirmCompletion, setConfirmCompletion] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [saveNotice, setSaveNotice] = useState('')

  useEffect(() => {
    function refreshReports(event) {
      if (
        !event.key ||
        event.key === 'peercoach_begeleidingsverslagen' ||
        event.key === 'peercoach_actieve_begeleidingen'
      ) {
        setReports(loadGuidanceReports(helpRequestId))
        setGuidanceStatus(loadGuidanceStatus(helpRequestId))
      }
    }

    window.addEventListener('storage', refreshReports)
    return () => window.removeEventListener('storage', refreshReports)
  }, [helpRequestId])

  function updateField(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    setSaveError('')
  }

  function submitReport(event) {
    event.preventDefault()

    const cleanedReport = {
      helpRequestId,
      date: form.date,
      topics: form.topics.trim(),
      progress: form.progress.trim(),
      followUp: form.followUp.trim(),
      comments: form.comments.trim(),
    }

    if (!cleanedReport.date || cleanedReport.date > getToday()) {
      setSaveError('Kies de datum waarop het begeleidingsmoment heeft plaatsgevonden.')
      return
    }

    const savedReport = editingReportId
      ? updateGuidanceReport(helpRequestId, editingReportId, cleanedReport)
      : saveGuidanceReport(cleanedReport)
    if (!savedReport) {
      setSaveError(
        editingReportId
          ? 'Wijzigen is niet gelukt. Controleer de verplichte velden en browseropslag.'
          : 'Opslaan is niet gelukt. Controleer de verplichte velden en browseropslag.',
      )
      return
    }

    setReports(loadGuidanceReports(helpRequestId))
    setForm(createEmptyForm())
    setFormOpen(false)
    setEditingReportId(null)
    setSaveError('')
    setSaveNotice(
      editingReportId
        ? 'De wijzigingen in het begeleidingsverslag zijn opgeslagen.'
        : 'Het begeleidingsverslag is opgeslagen.',
    )
  }

  function editReport(report) {
    setForm({
      date: report.date,
      topics: report.topics,
      progress: report.progress,
      followUp: report.followUp ?? '',
      comments: report.comments ?? '',
    })
    setEditingReportId(report.id)
    setFormOpen(true)
    setSaveError('')
    setSaveNotice('')
  }

  function cancelForm() {
    setForm(createEmptyForm())
    setEditingReportId(null)
    setFormOpen(false)
    setSaveError('')
  }

  function finishGuidance() {
    const completedClaim = completeGuidance(helpRequestId)
    if (!completedClaim) {
      setSaveError('Afronden is niet gelukt. Controleer of er een verslag is opgeslagen en probeer opnieuw.')
      setConfirmCompletion(false)
      return
    }

    setGuidanceStatus({
      status: 'afgerond',
      completedAt: completedClaim.completedAt,
    })
    setConfirmCompletion(false)
    setSaveError('')
    setSaveNotice('Het begeleidingstraject is afgerond. De verslagen blijven beschikbaar om terug te lezen.')
  }

  const isCompleted = guidanceStatus?.status === 'afgerond'

  return (
    <section className="guidance-reports" aria-labelledby="guidance-reports-title">
      <div className="guidance-reports__heading">
        <div>
          <h3 id="guidance-reports-title">Begeleidingsverslagen</h3>
          <p>Leg per begeleidingsmoment vast wat jullie hebben besproken en afgesproken.</p>
        </div>
        {!formOpen && !isCompleted && (
          <div className="guidance-reports__heading-actions">
            <button
              className="help-dialog__secondary"
              type="button"
              onClick={() => {
                setFormOpen(true)
                setForm(createEmptyForm())
                setEditingReportId(null)
                setSaveError('')
                setSaveNotice('')
              }}
            >
              + Nieuw verslag
            </button>
            {reports.length > 0 && !confirmCompletion && (
              <button
                className="help-dialog__primary"
                type="button"
                onClick={() => {
                  setConfirmCompletion(true)
                  setSaveError('')
                }}
              >
                Begeleiding afronden
              </button>
            )}
          </div>
        )}
      </div>

      <div className={`guidance-reports__status${isCompleted ? ' guidance-reports__status--completed' : ''}`}>
        <strong>{isCompleted ? 'Traject afgerond' : 'Traject in behandeling'}</strong>
        {guidanceStatus?.completedAt && (
          <span>
            op {new Intl.DateTimeFormat('nl-NL', { dateStyle: 'long' }).format(new Date(guidanceStatus.completedAt))}
          </span>
        )}
      </div>

      {confirmCompletion && !isCompleted && (
        <div className="guidance-reports__confirm" role="group" aria-label="Afronden bevestigen">
          <p>Na afronden blijft het traject zichtbaar, maar kun je geen verslagen meer toevoegen of aanpassen.</p>
          <div>
            <button className="help-dialog__secondary" type="button" onClick={() => setConfirmCompletion(false)}>
              Annuleren
            </button>
            <button className="help-dialog__primary" type="button" onClick={finishGuidance}>
              Ja, traject afronden
            </button>
          </div>
        </div>
      )}

      {isCompleted && (
        <p className="guidance-reports__completed-note">
          Dit traject is afgerond. De verslagen blijven hieronder beschikbaar om terug te lezen.
        </p>
      )}

      {saveNotice && <p className="guidance-reports__notice" role="status">{saveNotice}</p>}
      {saveError && <p className="guidance-report-form__error" role="alert">{saveError}</p>}

      {formOpen && (
        <form className="guidance-report-form" onSubmit={submitReport}>
          <h4>{editingReportId ? 'Begeleidingsmoment aanpassen' : 'Nieuw begeleidingsmoment'}</h4>

          <div className="guidance-report-form__field">
            <label htmlFor="guidance-report-date">Datum begeleidingsmoment <span>*</span></label>
            <input
              id="guidance-report-date"
              name="date"
              type="date"
              value={form.date}
              max={getToday()}
              required
              onChange={updateField}
            />
          </div>

          <div className="guidance-report-form__field">
            <label htmlFor="guidance-report-topics">Besproken onderwerpen <span>*</span></label>
            <textarea
              id="guidance-report-topics"
              name="topics"
              value={form.topics}
              maxLength={1500}
              placeholder="Welke onderwerpen, opdrachten of vragen hebben jullie behandeld?"
              required
              onChange={updateField}
            />
            <span className="guidance-report-form__counter">{form.topics.length} / 1500</span>
          </div>

          <div className="guidance-report-form__field">
            <label htmlFor="guidance-report-progress">Voortgang <span>*</span></label>
            <textarea
              id="guidance-report-progress"
              name="progress"
              value={form.progress}
              maxLength={1500}
              placeholder="Wat begrijpt of kan de student nu beter? Waar is nog hulp bij nodig?"
              required
              onChange={updateField}
            />
            <span className="guidance-report-form__counter">{form.progress.length} / 1500</span>
          </div>

          <div className="guidance-report-form__field">
            <label htmlFor="guidance-report-follow-up">Vervolgafspraken <span>(optioneel)</span></label>
            <textarea
              id="guidance-report-follow-up"
              name="followUp"
              value={form.followUp}
              maxLength={1000}
              placeholder="Bijvoorbeeld: volgende week samen hoofdstuk 3 oefenen."
              onChange={updateField}
            />
          </div>

          <div className="guidance-report-form__field">
            <label htmlFor="guidance-report-comments">Opmerkingen <span>(optioneel)</span></label>
            <textarea
              id="guidance-report-comments"
              name="comments"
              value={form.comments}
              maxLength={1000}
              placeholder="Andere relevante opmerkingen over dit begeleidingsmoment."
              onChange={updateField}
            />
          </div>

          <div className="guidance-report-form__actions">
            <button
              className="help-dialog__secondary"
              type="button"
              onClick={cancelForm}
            >
              Annuleren
            </button>
            <button className="help-dialog__primary" type="submit">
              {editingReportId ? 'Wijzigingen opslaan' : 'Verslag opslaan'}
            </button>
          </div>
        </form>
      )}

      {reports.length === 0 ? (
        <p className="guidance-reports__empty">
          Er zijn nog geen begeleidingsverslagen. Sla na jullie volgende moment het eerste verslag op.
        </p>
      ) : (
        <div className="guidance-report-list">
          {reports.map((report) => (
            <article className="guidance-report" key={report.id}>
              <div className="guidance-report__top">
                <h4>Begeleidingsmoment</h4>
                <div className="guidance-report__actions">
                  <time dateTime={report.date}>{formatReportDate(report.date)}</time>
                  {!isCompleted && (
                    <button
                      className="guidance-report__edit"
                      type="button"
                      onClick={() => editReport(report)}
                    >
                      Bewerken
                    </button>
                  )}
                </div>
              </div>
              <dl>
                <div>
                  <dt>Besproken onderwerpen</dt>
                  <dd>{report.topics}</dd>
                </div>
                <div>
                  <dt>Voortgang</dt>
                  <dd>{report.progress}</dd>
                </div>
                {report.followUp && (
                  <div>
                    <dt>Vervolgafspraken</dt>
                    <dd>{report.followUp}</dd>
                  </div>
                )}
                {report.comments && (
                  <div>
                    <dt>Opmerkingen</dt>
                    <dd>{report.comments}</dd>
                  </div>
                )}
              </dl>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
