import { useCallback, useEffect, useRef, useState } from 'react'
import logo from '../assets/logo.png'
import {
  AVAILABLE_DAYS,
  getCurrentUserEmail,
  getSharedDays,
  isStudentEmail,
  isTeacherEmail,
  loadHelpRequests,
  loadMatchRequests,
  normalizeEmail,
  saveMatchRequest as storeMatchRequest,
} from '../utils/helpRequestStorage.js'
import './HelpRequests.css'

const CATEGORIES = [
  'Alle vragen',
  'Studie & vakken',
  'Stage',
  'Planning & motivatie',
  'Welzijn',
  'Loopbaan',
]

const CATEGORY_STYLES = {
  'Studie & vakken': { icon: '✎', color: 'orange' },
  Stage: { icon: '⚑', color: 'blue' },
  'Planning & motivatie': { icon: '◷', color: 'purple' },
  Welzijn: { icon: '♥', color: 'green' },
  Loopbaan: { icon: '➜', color: 'orange' },
}

const MATCH_STATUS_LABELS = {
  pending: 'In afwachting van docent',
  approved: 'Match goedgekeurd',
  rejected: 'Verzoek afgewezen',
}

const CATEGORY_KEYWORDS = [
  ['Stage', /stage/i],
  ['Planning & motivatie', /planning|motivatie|uitstell|deadline|starten/i],
  ['Welzijn', /welzijn|onzeker|stress|angst|vertrouwen/i],
  ['Loopbaan', /loopbaan|doorstromen|carrière|doorleren|werken/i],
]

function categoryForRequest(request) {
  const searchableText = `${request.vak ?? ''} ${request.titel ?? ''} ${request.omschrijving ?? ''}`
  return CATEGORY_KEYWORDS.find(([, pattern]) => pattern.test(searchableText))?.[0]
    ?? 'Studie & vakken'
}

function isRecent(value) {
  const date = new Date(value)
  return !Number.isNaN(date.getTime()) && Date.now() - date.getTime() < 2 * 24 * 60 * 60 * 1000
}

function appointmentLabel(matchRequest) {
  if (matchRequest.meetingDate) {
    const time = matchRequest.meetingTime ? ` om ${matchRequest.meetingTime}` : ''
    return `${formatMeetingDate(matchRequest.meetingDate)}${time}`
  }

  return matchRequest.meetingDay || 'Nog niet gepland'
}

function isOwnMatchRequest(matchRequest, email) {
  const normalizedEmail = normalizeEmail(email)
  if (!normalizedEmail) return false

  const coachEmail = normalizeEmail(
    matchRequest.coachAccountEmail || matchRequest.coachContact?.email,
  )

  return coachEmail === normalizedEmail
}

function formatMeetingDate(value) {
  const date = new Date(`${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) return 'Datum onbekend'

  return new Intl.DateTimeFormat('nl-NL', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date)
}

const OPEN_HELP_REQUESTS = [
  {
    id: 'HV-2041',
    category: 'Studie & vakken',
    title: 'Ik snap de oefeningen van elektrotechniek niet',
    summary:
      'De formules met weerstand en spanning blijven lastig. Ik heb donderdag een toets en weet niet waar ik moet beginnen.',
    question:
      'We krijgen opdrachten over serieschakelingen en parallelschakelingen. Ik snap de theorie wel als de docent het voordoet, maar zodra ik het alleen moet doen weet ik niet welke formule ik moet gebruiken. Kan iemand met mij mee oefenen en uitleggen hoe je dit stap voor stap aanpakt?',
    level: 'Niveau 2 · Elektrotechniek',
    posted: '2 uur geleden',
    wanted: 'Uitleg en samen oefenen',
    isNew: true,
  },
  {
    id: 'HV-2038',
    category: 'Stage',
    title: 'Hoe vraag ik feedback aan mijn stagebegeleider?',
    summary:
      'Mijn stage loopt goed, maar ik durf niet goed te vragen wat ik beter kan. Ik wil graag groeien deze periode.',
    question:
      'Over twee weken heb ik een voortgangsgesprek op mijn stage. Ik wil van tevoren feedback ophalen bij mijn begeleider, maar ik weet niet hoe ik dat gesprek moet beginnen zonder onzeker over te komen. Heeft iemand tips of voorbeeldvragen die ik kan gebruiken?',
    level: 'Niveau 3 · Werktuigbouwkunde',
    posted: '5 uur geleden',
    wanted: 'Tips voor een feedbackgesprek',
    isNew: true,
  },
  {
    id: 'HV-2033',
    category: 'Planning & motivatie',
    title: 'Ik stel alles uit tot de dag voor de deadline',
    summary:
      'Elke keer denk ik dat ik nog genoeg tijd heb, en dan moet alles in één avond. Ik wil dit patroon doorbreken.',
    question:
      'Ik heb moeite om op tijd te beginnen met projecten en huiswerk. Ik weet dat uitstellen niet helpt, maar ik krijg mezelf er niet toe om te starten. Wat werkt voor jullie? Ik zoek vooral een manier om kleine stappen te zetten zonder dat het overweldigend voelt.',
    level: 'Niveau 2 · Bouwkunde',
    posted: '1 dag geleden',
    wanted: 'Samen een planning maken',
    isNew: false,
  },
  {
    id: 'HV-2029',
    category: 'Welzijn',
    title: 'Ik voel me onzeker in groepjes tijdens projecten',
    summary:
      'Tijdens groepswerk zeg ik weinig, ook als ik het antwoord weet. Ik wil graag meer durven zeggen.',
    question:
      'In projectgroepen ben ik meestal stil, omdat ik bang ben dat mijn idee niet goed genoeg is. Daardoor doen anderen vooral het woord. Ik wil hier graag aan werken, maar weet niet hoe. Herkent iemand dit en heb je tips om wat zelfverzekerder te worden in een groep?',
    level: 'Niveau 1 · Procestechniek',
    posted: '1 dag geleden',
    wanted: 'Ervaringen en tips',
    isNew: false,
  },
  {
    id: 'HV-2024',
    category: 'Loopbaan',
    title: 'Twijfel tussen doorstromen naar niveau 4 of gaan werken',
    summary:
      'Ik haal mijn diploma bijna, maar ik weet niet of ik wil doorleren of meteen aan het werk wil.',
    question:
      'Ik zit in mijn laatste jaar en moet binnenkort kiezen: doorstromen naar niveau 4 of een baan zoeken. Beide lijken aantrekkelijk. Hoe hebben jullie deze keuze aangepakt? Ik wil vooral weten waar ik op moet letten en met wie ik hierover kan praten.',
    level: 'Niveau 3 · Mechatronica',
    posted: '2 dagen geleden',
    wanted: 'Meedenken over de keuze',
    isNew: false,
  },
  {
    id: 'HV-2017',
    category: 'Studie & vakken',
    title: 'Wiskunde: hoe oefen ik handiger met breuken?',
    summary:
      'Ik maak veel slordigheidsfouten met breuken. Ik zoek een rustige manier om extra te oefenen.',
    question:
      'Bij wiskunde gaan de opdrachten met breuken vaak mis, vooral als er meerdere stappen nodig zijn. Ik heb het gevoel dat ik de basis mis. Kan iemand mij uitleggen hoe ik dit het beste kan oefenen, en misschien een paar oefeningen met mij doornemen?',
    level: 'Niveau 2 · Laboratoriumtechniek',
    posted: '3 dagen geleden',
    wanted: 'Basisuitleg en oefeningen',
    isNew: false,
  },
]

const LockIcon = ({ size = 14 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <rect x="4.5" y="10.5" width="15" height="9.5" rx="2.4" />
    <path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7" />
  </svg>
)

function HelpRequests({ embedded = false }) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('Alle vragen')
  const [selectedRequest, setSelectedRequest] = useState(null)
  const [matchRequests, setMatchRequests] = useState(loadMatchRequests)
  const [motivation, setMotivation] = useState('')
  const [coachContact, setCoachContact] = useState(() => ({
    naam: '',
    email: getCurrentUserEmail(),
    beschikbaarheid: '',
  }))
  const [coachAvailableDays, setCoachAvailableDays] = useState([])
  const [matchError, setMatchError] = useState('')
  const [studentRequests, setStudentRequests] = useState(loadHelpRequests)
  const dialogCloseRef = useRef(null)
  const lastFocusedRef = useRef(null)
  const currentEmail = getCurrentUserEmail()
  const isTeacher = isTeacherEmail(currentEmail)
  const MainContent = embedded ? 'div' : 'main'

  const closeDialog = useCallback(() => {
    setSelectedRequest(null)
    setMotivation('')
    setCoachContact({ naam: '', email: getCurrentUserEmail(), beschikbaarheid: '' })
    setCoachAvailableDays([])
    setMatchError('')
  }, [])

  useEffect(() => {
    function refreshRequests() {
      setMatchRequests(loadMatchRequests())
      setStudentRequests(loadHelpRequests())
    }

    window.addEventListener('storage', refreshRequests)
    return () => window.removeEventListener('storage', refreshRequests)
  }, [])

  const allRequests = [
    ...studentRequests
      .filter((request) => {
        const ownerEmail = normalizeEmail(request.studentEmail || request.contactgegevens?.email)
        return request.status === 'open' && (!currentEmail || ownerEmail !== currentEmail)
      })
      .map((request) => ({
        id: `student-${request.id}`,
        sourceId: request.id,
        category: categoryForRequest(request),
        title: request.titel,
        summary: request.omschrijving,
        question: request.omschrijving,
        level: request.vak,
        posted:
          request.aangemaaktOp && !Number.isNaN(new Date(request.aangemaaktOp).getTime())
            ? `Geplaatst op ${new Date(request.aangemaaktOp).toLocaleDateString('nl-NL')}`
            : 'Recent geplaatst',
        wanted: request.taal ? `Hulp bij ${request.taal}` : 'Uitleg en samen oefenen',
        isNew: isRecent(request.aangemaaktOp),
      })),
    ...OPEN_HELP_REQUESTS.map((request) => ({ ...request, sourceId: request.id })),
  ]

  useEffect(() => {
    if (!selectedRequest) return undefined

    lastFocusedRef.current = document.activeElement
    dialogCloseRef.current?.focus()
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') closeDialog()
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      lastFocusedRef.current?.focus?.()
    }
  }, [selectedRequest, closeDialog])

  const normalizedQuery = query.trim().toLowerCase()
  const filteredRequests = allRequests.filter((request) => {
    const matchesCategory = category === 'Alle vragen' || request.category === category
    const matchesQuery =
      normalizedQuery === '' ||
      `${request.title} ${request.summary} ${request.question} ${request.category} ${request.level} ${request.wanted}`
        .toLowerCase()
        .includes(normalizedQuery)

    return matchesCategory && matchesQuery
  })

  const selectedMatchRequest = selectedRequest
    ? matchRequests.find(
      (matchRequest) =>
        String(matchRequest.helpRequestId) === String(selectedRequest.sourceId) &&
        isOwnMatchRequest(matchRequest, currentEmail),
    )
    : null
  const selectedStudentRequest = selectedRequest
    ? studentRequests.find(
      (request) => String(request.id) === String(selectedRequest.sourceId),
    )
    : null
  const canSeeLearnerIdentity = Boolean(
    selectedMatchRequest?.status === 'approved' &&
    (selectedMatchRequest.match || selectedMatchRequest.matchId) &&
    isOwnMatchRequest(selectedMatchRequest, currentEmail),
  )
  const selectedStyle = selectedRequest
    ? CATEGORY_STYLES[selectedRequest.category] ?? CATEGORY_STYLES['Studie & vakken']
    : CATEGORY_STYLES['Studie & vakken']

  const matchRequest = (event) => {
    event.preventDefault()
    if (!selectedRequest) return
    if (!isStudentEmail(currentEmail)) {
      setMatchError('Log in met je studentaccount voordat je een hulpvraag accepteert.')
      return
    }

    const cleanedMotivation = motivation.trim()
    const cleanedCoachContact = {
      naam: coachContact.naam.trim(),
      email: coachContact.email.trim(),
      beschikbaarheid: coachContact.beschikbaarheid.trim(),
    }
    const sharedDays = getSharedDays(
      selectedStudentRequest?.availableDays,
      coachAvailableDays,
    )
    if (
      !cleanedMotivation ||
      !cleanedCoachContact.naam ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanedCoachContact.email) ||
      coachAvailableDays.length === 0 ||
      sharedDays.length === 0
    ) {
      setMatchError(
        sharedDays.length === 0
          ? 'Kies minimaal één dag die ook bij de beschikbaarheid van de student staat.'
          : 'Vul je motivatie, naam, een geldig e-mailadres en minimaal één beschikbare dag in.',
      )
      return
    }

    const savedMatchRequest = storeMatchRequest({
      helpRequestId: selectedRequest.sourceId,
      helpRequestTitle: selectedRequest.title,
      motivation: cleanedMotivation,
      coachContact: cleanedCoachContact,
      coachAvailableDays,
      meetingDay: sharedDays[0],
    })

    if (!savedMatchRequest) {
      setMatchError('Indienen is niet gelukt. Controleer de beschikbaarheid en browseropslag en probeer het opnieuw.')
      return
    }

    setMatchRequests((current) => [...current, savedMatchRequest])
    setMatchError('')
  }

  return (
    <div className={`help-standalone${embedded ? ' help-standalone--embedded' : ''}`}>
      {!embedded && (
        <header className="help-topbar">
          <a className="help-brand" href="/portaal" aria-label="PeerCoach, naar het portaal">
            <img src={logo} alt="" />
            <span>
              <strong>PeerCoach</strong>
              <small>Techniek College Rotterdam</small>
            </span>
          </a>
          <div className="help-topbar__actions">
            <span className="help-topbar__role">
              <LockIcon size={12} />
              {isTeacher ? 'Docentweergave' : 'Peercoach-weergave'}
            </span>
            <a className="help-topbar__link" href="/mijn-matches">
              Mijn matches
            </a>
            <a className="help-topbar__link" href="/portaal">
              Naar het portaal
            </a>
          </div>
        </header>
      )}

      <MainContent className={`help-main${embedded ? ' help-main--embedded' : ''}`}>
        <section className="help-intro">
          <p className="help-eyebrow">{isTeacher ? 'DOCENTWEERGAVE' : 'ALS PEERCOACH'}</p>
          <h1>Open hulpvragen</h1>
          <p>
            {isTeacher
              ? 'Bekijk open hulpvragen en de gegevens van de student die de vraag heeft geplaatst.'
              : 'Bekijk de vragen van leerlingen en kies onbevooroordeeld welke vraag bij jou past. Je ziet alleen de inhoud, nooit wie de vraag stelt.'}
          </p>
        </section>

      <section className="help-privacy" aria-labelledby="help-privacy-title">
        <span className="help-privacy__icon">
          {isTeacher ? '✓' : <LockIcon size={20} />}
        </span>
        <div className="help-privacy__content">
          <h2 id="help-privacy-title">{isTeacher ? 'Vertrouwelijke docentinzage' : 'Anoniem by design'}</h2>
          <p>
            {isTeacher
              ? 'Als docent zie je de naam en contactgegevens van de aanvrager om het matchverzoek te beoordelen.'
              : 'Geen naam, e-mailadres of studentnummer van de leerling. Pas na een bevestigde match delen jullie gegevens met elkaar.'}
          </p>
        </div>
        <span className="help-privacy__chip">{isTeacher ? 'Alleen voor docenten' : 'Privacy beschermd'}</span>
      </section>

      <section className="help-toolbar" aria-label="Hulpvragen filteren">
        <label className="help-search">
          <span className="help-sr-only">Zoek in hulpvragen</span>
          <svg
            className="help-search__icon"
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="6.5" />
            <path d="m16 16 4.5 4.5" />
          </svg>
          <input
            type="search"
            placeholder="Zoek op onderwerp of trefwoord..."
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>

        <div className="help-filters" role="group" aria-label="Filter op categorie">
          {CATEGORIES.map((option) => (
            <button
              key={option}
              type="button"
              className={`help-filter${category === option ? ' help-filter--active' : ''}`}
              aria-pressed={category === option}
              onClick={() => setCategory(option)}
            >
              {option}
            </button>
          ))}
        </div>
      </section>

      <div className="help-results-heading">
        <p className="help-result-count">
          <strong>{filteredRequests.length}</strong> van {allRequests.length} open vragen
        </p>
        <span className="help-anon-hint">
          {isTeacher ? 'Aanvragers zichtbaar voor docenten' : <><LockIcon size={12} /> Alle vragen zijn anoniem</>}
        </span>
      </div>

      {filteredRequests.length > 0 ? (
        <div className="help-grid">
          {filteredRequests.map((request) => {
            const style = CATEGORY_STYLES[request.category] ?? CATEGORY_STYLES['Studie & vakken']
            const requestOwner = isTeacher
              ? studentRequests.find((studentRequest) => String(studentRequest.id) === String(request.sourceId))?.contactgegevens
              : null
            const existingMatchRequest = matchRequests.find(
              (matchRequest) =>
                String(matchRequest.helpRequestId) === String(request.sourceId) &&
                isOwnMatchRequest(matchRequest, currentEmail),
            )
            const isMatched = Boolean(existingMatchRequest)

            return (
              <article className={`help-card${isMatched ? ' help-card--matched' : ''}`} key={request.id}>
                <div className="help-card__top">
                  <span className={`help-card__icon help-card__icon--${style.color}`} aria-hidden="true">
                    {style.icon}
                  </span>
                  <span className="help-card__category">{request.category}</span>
                  {request.isNew && !isMatched && <span className="help-card__new">Nieuw</span>}
                  {requestOwner?.naam ? (
                    <span className="help-card__anon">Aanvrager: {requestOwner.naam}</span>
                  ) : (
                    <span className="help-card__anon">
                      <LockIcon size={11} />
                      Anoniem
                    </span>
                  )}
                </div>

                <h2>{request.title}</h2>
                <p className="help-card__summary">{request.summary}</p>
                {requestOwner?.email && (
                  <p className="help-card__requester">
                    Ingediend door {requestOwner.naam} · {requestOwner.email}
                  </p>
                )}

                <div className="help-card__meta">
                  <span>{request.level}</span>
                  <span aria-hidden="true">·</span>
                  <span>{request.posted}</span>
                </div>

                <div className="help-card__footer">
                  <span className="help-card__wanted">{request.wanted}</span>
                  <button type="button" className="help-card__button" onClick={() => setSelectedRequest(request)}>
                    Bekijk vraag <span aria-hidden="true">→</span>
                  </button>
                </div>

                {isMatched && (
                  <p className={`help-card__matched-note${existingMatchRequest.status === 'rejected' ? ' help-card__matched-note--rejected' : ''}`}>
                    <span aria-hidden="true">{existingMatchRequest.status === 'rejected' ? '×' : '✓'}</span>{' '}
                    {MATCH_STATUS_LABELS[existingMatchRequest.status] ?? MATCH_STATUS_LABELS.pending}
                  </p>
                )}
              </article>
            )
          })}
        </div>
      ) : (
        <div className="help-empty">
          <span aria-hidden="true">⌕</span>
          <h2>Geen hulpvragen gevonden</h2>
          <p>Probeer een andere zoekterm of kies een andere categorie.</p>
          <button
            type="button"
            onClick={() => {
              setQuery('')
              setCategory('Alle vragen')
            }}
          >
            Alle vragen tonen
          </button>
        </div>
      )}

      {selectedRequest && (
        <div className="help-dialog-backdrop" onClick={closeDialog}>
          <div
            className="help-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="help-dialog-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              ref={dialogCloseRef}
              type="button"
              className="help-dialog__close"
              onClick={closeDialog}
              aria-label="Hulpvraag sluiten"
            >
              ×
            </button>

            <div className="help-card__top">
              <span
                className={`help-card__icon help-card__icon--${selectedStyle.color}`}
                aria-hidden="true"
              >
                {selectedStyle.icon}
              </span>
              <span className="help-card__category">{selectedRequest.category}</span>
              {isTeacher && selectedStudentRequest?.contactgegevens?.naam ? (
                <span className="help-card__anon">Aanvrager: {selectedStudentRequest.contactgegevens.naam}</span>
              ) : (
                <span className="help-card__anon">
                  <LockIcon size={11} />
                  Anoniem
                </span>
              )}
            </div>

            <h2 id="help-dialog-title">{selectedRequest.title}</h2>
            <p className="help-dialog__meta">
              {selectedRequest.level} <span aria-hidden="true">·</span> {selectedRequest.posted}
            </p>

            <p className="help-dialog__question">{selectedRequest.question}</p>
            {isTeacher && selectedStudentRequest?.contactgegevens && (
              <section className="help-dialog__requester" aria-label="Gegevens van de aanvrager">
                <h3>Aanvrager</h3>
                <p>{selectedStudentRequest.contactgegevens.naam}</p>
                <a href={`mailto:${selectedStudentRequest.contactgegevens.email}`}>
                  {selectedStudentRequest.contactgegevens.email}
                </a>
              </section>
            )}

            <div className="help-dialog__wanted">
              <span>Gevraagde hulp</span>
              <strong>{selectedRequest.wanted}</strong>
            </div>
            {selectedStudentRequest?.availableDays?.length > 0 && (
              <p className="help-dialog__availability">
                Beschikbaar op:{' '}
                {AVAILABLE_DAYS
                  .filter((day) => selectedStudentRequest.availableDays.includes(day.value))
                  .map((day) => day.label)
                  .join(', ')}
              </p>
            )}

            {selectedMatchRequest ? (
              <>
                <div
                  className={`help-dialog__success${selectedMatchRequest.status === 'rejected' ? ' help-dialog__success--rejected' : ''}`}
                  role="status"
                >
                  <span className="help-dialog__success-icon" aria-hidden="true">
                    {selectedMatchRequest.status === 'rejected' ? '×' : '✓'}
                  </span>
                  <div>
                    <strong>{MATCH_STATUS_LABELS[selectedMatchRequest.status ?? 'pending']}</strong>
                    <p>
                      {selectedMatchRequest.status === 'approved'
                        ? `De docent heeft het verzoek goedgekeurd. Jullie afspraak is ${appointmentLabel(selectedMatchRequest)}.`
                        : selectedMatchRequest.status === 'rejected'
                          ? 'Er is geen match ontstaan. De leerlinggegevens blijven verborgen.'
                          : 'Je verzoek is opgeslagen. De contactgegevens van de leerling blijven verborgen tot goedkeuring.'}
                    </p>
                  </div>
                </div>
                {canSeeLearnerIdentity && selectedStudentRequest?.contactgegevens && (
                  <section className="help-match-contact" aria-label="Leerlinggegevens na goedkeuring">
                    <h3>Gegevens om de begeleiding te starten</h3>
                    <p><strong>Leerling:</strong> {selectedStudentRequest.contactgegevens.naam}</p>
                    <p>
                      <strong>E-mail:</strong>{' '}
                      <a href={`mailto:${selectedStudentRequest.contactgegevens.email}`}>
                        {selectedStudentRequest.contactgegevens.email}
                      </a>
                    </p>
                    {selectedStudentRequest.contactgegevens.beschikbaarheid && (
                      <p><strong>Beschikbaarheid:</strong> {selectedStudentRequest.contactgegevens.beschikbaarheid}</p>
                    )}
                    {selectedMatchRequest.meetingDay && (
                      <p>
                        <strong>Afspraak:</strong>{' '}
                        {appointmentLabel(selectedMatchRequest)}
                      </p>
                    )}
                    {selectedMatchRequest.coachContact?.beschikbaarheid && (
                      <p><strong>Jouw voorgestelde moment:</strong> {selectedMatchRequest.coachContact.beschikbaarheid}</p>
                    )}
                  </section>
                )}
                <button type="button" className="help-dialog__primary" onClick={closeDialog}>
                  Sluiten
                </button>
              </>
            ) : isTeacher ? (
              <div className="help-dialog__example-note">
                <p>
                  Je bekijkt deze vraag als docent. De aanvrager is hierboven zichtbaar;
                  een matchverzoek kan alleen door een peercoach worden ingediend.
                </p>
                <button type="button" className="help-dialog__primary" onClick={closeDialog}>Sluiten</button>
              </div>
            ) : selectedStudentRequest ? (
              <>
                <p className="help-dialog__privacy">
                  <LockIcon size={12} /> De hulpvraag is anoniem. Vertel waarom jij hierbij kunt helpen.
                </p>
                <form className="help-match-form" onSubmit={matchRequest}>
                  <label htmlFor="match-motivation">Waarom ben jij geschikt om te helpen? <span aria-hidden="true">*</span></label>
                  <textarea
                    id="match-motivation"
                    value={motivation}
                    onChange={(event) => {
                      setMotivation(event.target.value)
                      setMatchError('')
                    }}
                    placeholder="Beschrijf kort je ervaring of hoe jij met deze vraag kunt meedenken."
                    maxLength={1000}
                    required
                    aria-invalid={Boolean(matchError)}
                    aria-describedby={matchError ? 'match-motivation-error' : undefined}
                  />
                  <label htmlFor="match-coach-name">Jouw naam <span aria-hidden="true">*</span></label>
                  <input
                    id="match-coach-name"
                    type="text"
                    autoComplete="name"
                    value={coachContact.naam}
                    maxLength={100}
                    required
                    onChange={(event) => {
                      setCoachContact((current) => ({ ...current, naam: event.target.value }))
                      setMatchError('')
                    }}
                  />
                  <label htmlFor="match-coach-email">Jouw e-mailadres <span aria-hidden="true">*</span></label>
                  <input
                    id="match-coach-email"
                    type="email"
                    autoComplete="email"
                    value={coachContact.email}
                    maxLength={254}
                    required
                    onChange={(event) => {
                      setCoachContact((current) => ({ ...current, email: event.target.value }))
                      setMatchError('')
                    }}
                  />
                  <label htmlFor="match-coach-availability">Voorstel voor een eerste afspraak <span>(optioneel)</span></label>
                  <input
                    id="match-coach-availability"
                    type="text"
                    value={coachContact.beschikbaarheid}
                    placeholder="Bijvoorbeeld: donderdag na de les"
                    maxLength={160}
                    onChange={(event) => {
                      setCoachContact((current) => ({ ...current, beschikbaarheid: event.target.value }))
                    }}
                  />
                  <fieldset className="help-match-form__days">
                    <legend>Op welke dagen kun jij? <span aria-hidden="true">*</span></legend>
                    <p>Kies een dag die ook bij de student beschikbaar is.</p>
                    <div>
                      {AVAILABLE_DAYS.map((day) => (
                        <label key={day.value}>
                          <input
                            type="checkbox"
                            value={day.value}
                            checked={coachAvailableDays.includes(day.value)}
                            onChange={(event) => {
                              setCoachAvailableDays((current) => event.target.checked
                                ? [...current, day.value]
                                : current.filter((selectedDay) => selectedDay !== day.value))
                              setMatchError('')
                            }}
                          />
                          {day.label}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  {matchError && <p className="help-match-form__error" id="match-motivation-error" role="alert">{matchError}</p>}
                  <div className="help-dialog__actions">
                    <button type="button" className="help-dialog__secondary" onClick={closeDialog}>
                      Misschien later
                    </button>
                    <button type="submit" className="help-dialog__primary">
                      Matchverzoek indienen
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <div className="help-dialog__example-note">
                <p>Dit is een voorbeeldvraag. Alleen gepubliceerde studentvragen kunnen een matchverzoek ontvangen.</p>
                <button type="button" className="help-dialog__primary" onClick={closeDialog}>Sluiten</button>
              </div>
            )}
          </div>
        </div>
      )}
      </MainContent>
    </div>
  )
}

export default HelpRequests
