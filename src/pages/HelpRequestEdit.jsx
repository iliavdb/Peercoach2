import HelpRequestForm from '../components/HelpRequestForm.jsx'
import { getMyHelpRequest, updateMyHelpRequest } from '../utils/helpRequestStorage.js'

export default function HelpRequestEdit({ id, onSaved, onCancel }) {
  const request = getMyHelpRequest(id)

  if (!request || request.status !== 'open') {
    return (
      <section className="request-page">
        <div className="request-panel request-empty">
          <h1>{request ? 'Deze hulpvraag kan niet worden bewerkt' : 'Hulpvraag niet gevonden'}</h1>
          <p>
            {request
              ? 'Zodra een matchverzoek is ingediend of de begeleiding is gestart, kan deze vraag niet meer worden bewerkt.'
              : 'Deze vraag bestaat niet meer of is verwijderd.'}
          </p>
          <button
            className="request-button request-button--primary"
            type="button"
            onClick={onCancel}
          >
            Terug naar mijn hulpvragen
          </button>
        </div>
      </section>
    )
  }

  function saveChanges(changes) {
    if (!updateMyHelpRequest(request.id, changes)) return false
    onSaved?.()
    return true
  }

  return (
    <section className="request-page" aria-labelledby="edit-request-title">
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
