import HelpRequestForm from '../components/HelpRequestForm.jsx'
import {
  getCurrentUserEmail,
  getHelpRequest,
  isOwnHelpRequest,
  loadMatchRequests,
  updateHelpRequest,
} from '../utils/helpRequestStorage.js'

export default function HelpRequestEdit({ id, embedded = false, onComplete, onCancel }) {
  const request = getHelpRequest(id)
  const currentEmail = getCurrentUserEmail()
  const pageClassName = `request-page${embedded ? ' request-page--embedded' : ''}`
  const relatedMatchRequests = loadMatchRequests().filter(
    (matchRequest) => String(matchRequest.helpRequestId) === String(id),
  )
  const hasActiveMatchRequest = relatedMatchRequests.some((matchRequest) =>
    ['pending', 'approved'].includes(matchRequest.status ?? 'pending'),
  )
  const isOwner = Boolean(request && isOwnHelpRequest(request, currentEmail))
  const canEdit = isOwner && !['afgerond', 'matched'].includes(request?.status) && !hasActiveMatchRequest

  if (!canEdit) {
    const title = !request
      ? 'Hulpvraag niet gevonden'
      : !isOwner
        ? 'Geen toegang tot deze hulpvraag'
        : request.status === 'matched'
          ? 'Deze hulpvraag is gekoppeld'
          : hasActiveMatchRequest
            ? 'Er loopt een matchverzoek'
            : 'Deze vraag is afgerond'
    const message = !request
      ? 'Deze vraag bestaat niet meer of is verwijderd.'
      : !isOwner
        ? 'Je kunt alleen je eigen hulpvragen bewerken.'
        : request.status === 'matched'
          ? 'Aan deze hulpvraag is een peercoach gekoppeld, dus de gegevens staan vast.'
          : hasActiveMatchRequest
            ? 'Zolang een matchverzoek loopt, kun je de hulpvraag niet aanpassen.'
            : 'Afgeronde hulpvragen kunnen niet meer worden bewerkt.'

    return (
      <section className={pageClassName}>
        <div className="request-panel request-empty">
          <h1>{title}</h1>
          <p>{message}</p>
          {onCancel ? (
            <button className="request-button request-button--primary" type="button" onClick={onCancel}>Terug naar mijn hulpvragen</button>
          ) : (
            <a className="request-button request-button--primary" href="/mijn-hulpvragen">Terug naar mijn hulpvragen</a>
          )}
        </div>
      </section>
    )
  }

  function saveChanges(changes) {
    if (!updateHelpRequest(request.id, changes, currentEmail)) return false

    if (onComplete) {
      onComplete()
    } else {
      window.location.assign('/mijn-hulpvragen?melding=bijgewerkt')
    }

    return true
  }

  return (
    <section className={pageClassName} aria-labelledby="edit-request-title">
      <div className="request-page__heading">
        <p className="request-eyebrow">HULPVRAGEN</p>
        <h1 id="edit-request-title">Hulpvraag bewerken</h1>
        <p>Pas je vraag aan. De status en plaatsingsdatum blijven staan.</p>
      </div>
      <div className="request-panel">
        <HelpRequestForm
          initialValue={request}
          buttonText="Wijzigingen opslaan"
          onSave={saveChanges}
          onCancel={onCancel}
        />
      </div>
    </section>
  )
}
