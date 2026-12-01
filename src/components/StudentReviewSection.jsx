import { useState } from 'react'
import { saveStudentReview } from '../utils/studentReviewStorage.js'
import './StudentReviewSection.css'

function formatDueTime(value) {
  return new Intl.DateTimeFormat('nl-NL', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(value)
}

export default function StudentReviewSection({ matches, onSubmitted }) {
  const [forms, setForms] = useState({})
  const [errors, setErrors] = useState({})

  if (matches.length === 0) return null

  function updateForm(matchId, changes) {
    setForms((current) => ({
      ...current,
      [matchId]: { rating: 0, comments: '', ...current[matchId], ...changes },
    }))
    setErrors((current) => ({ ...current, [matchId]: '' }))
  }

  function submitReview(event, match) {
    event.preventDefault()
    const form = forms[match.id] ?? { rating: 0, comments: '' }
    const review = saveStudentReview(match.helpRequestId, form.rating, form.comments)

    if (!review) {
      setErrors((current) => ({
        ...current,
        [match.id]: 'Beoordelen is niet gelukt. Kies 1 tot en met 5 sterren en vul de toelichting in.',
      }))
      return
    }

    onSubmitted()
  }

  return (
    <section className="student-reviews" aria-labelledby="student-reviews-title">
      <div className="student-reviews__heading">
        <div>
          <p className="portal-card__eyebrow">JOUW ERVARING</p>
          <h2 id="student-reviews-title">Beoordeel je peercoach</h2>
        </div>
        <span>{matches.length} open</span>
      </div>
      <p className="student-reviews__privacy">
        Je beoordeling is alleen zichtbaar voor docenten.
      </p>
      <div className="student-reviews__list">
        {matches.map((match) => {
          const form = forms[match.id] ?? { rating: 0, comments: '' }
          const counterpart = match.peercoachIdentity || 'de andere student'

          return (
            <article className="student-review-card" key={match.id}>
              <div className="student-review-card__heading">
                <h3>{match.requestTitle}</h3>
                <time dateTime={`${match.scheduledDate}T${match.scheduledTime}`}>
                  Afspraak {formatDueTime(new Date(`${match.scheduledDate}T${match.scheduledTime}`))}
                </time>
              </div>
              <p>Hoe was de hulp van {counterpart}?</p>
              <form onSubmit={(event) => submitReview(event, match)}>
                <fieldset className="student-review-card__rating">
                  <legend>Jouw beoordeling <span aria-hidden="true">*</span></legend>
                  <div role="group" aria-label="Kies 1 tot en met 5 sterren">
                    {[1, 2, 3, 4, 5].map((rating) => (
                      <button
                        className={rating <= form.rating ? 'is-selected' : ''}
                        type="button"
                        key={rating}
                        aria-label={`${rating} ${rating === 1 ? 'ster' : 'sterren'}`}
                        aria-pressed={form.rating === rating}
                        onClick={() => updateForm(match.id, { rating })}
                      >
                        ★
                      </button>
                    ))}
                  </div>
                </fieldset>
                <label className="student-review-card__comments">
                  Verdere informatie <span aria-hidden="true">*</span>
                  <textarea
                    value={form.comments}
                    maxLength={1500}
                    required
                    placeholder="Vertel de docent hoe je de begeleiding hebt ervaren."
                    onChange={(event) => updateForm(match.id, { comments: event.target.value })}
                  />
                </label>
                {errors[match.id] && <p className="student-review-card__error" role="alert">{errors[match.id]}</p>}
                <button className="student-review-card__submit" type="submit">
                  Beoordeling naar docent sturen
                </button>
              </form>
            </article>
          )
        })}
      </div>
    </section>
  )
}
