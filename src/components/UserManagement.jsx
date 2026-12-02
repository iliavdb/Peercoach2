import { useEffect, useMemo, useState } from 'react'
import { accessRights, accessRoles, can } from '../data/accessControl.js'
import { roleLabels } from '../data/demoUsers.js'
import { loadManagedUsers, saveManagedUsers } from '../data/userManagement.js'

const roleOptions = Object.entries(roleLabels)
const emptyForm = { name: '', email: '', role: 'student' }

function getInitials(name) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('')
}

function UserManagement({ currentUser }) {
  const [users, setUsers] = useState(loadManagedUsers)
  const [searchQuery, setSearchQuery] = useState('')
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingUserId, setEditingUserId] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [formError, setFormError] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [statusMessage, setStatusMessage] = useState('')

  useEffect(() => {
    saveManagedUsers(users)
  }, [users])

  useEffect(() => {
    if (!isFormOpen && !deleteTarget) return undefined

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsFormOpen(false)
        setDeleteTarget(null)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isFormOpen, deleteTarget])

  const filteredUsers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    if (!query) return users

    return users.filter((user) => (
      user.name.toLowerCase().includes(query) || user.email.toLowerCase().includes(query)
    ))
  }, [searchQuery, users])

  const peercoachCount = users.filter((user) => user.role === 'peercoach').length
  const managerCount = users.filter((user) => user.role === 'beheerder' || user.role === 'coordinator').length
  const isOwnAccount = (user) => user.email.toLowerCase() === currentUser.email.toLowerCase()

  const changeRole = (userId, role) => {
    const targetUser = users.find((user) => user.id === userId)
    if (!targetUser || targetUser.role === role) return

    setUsers((currentUsers) => currentUsers.map((user) => (
      user.id === userId ? { ...user, role } : user
    )))
    setStatusMessage(`Rol van ${targetUser.name} gewijzigd naar ${roleLabels[role]}.`)
  }

  const openCreateForm = () => {
    setEditingUserId(null)
    setForm(emptyForm)
    setFormError('')
    setIsFormOpen(true)
  }

  const openEditForm = (user) => {
    setEditingUserId(user.id)
    setForm({ name: user.name, email: user.email, role: user.role })
    setFormError('')
    setIsFormOpen(true)
  }

  const closeForm = () => {
    setIsFormOpen(false)
    setEditingUserId(null)
    setForm(emptyForm)
    setFormError('')
  }

  const handleSubmit = (event) => {
    event.preventDefault()

    const name = form.name.trim()
    const email = form.email.trim().toLowerCase()

    if (!name || !email || !form.role) {
      setFormError('Vul alle velden in.')
      return
    }

    if (!/^[^\s@]+@(student\.zadkine\.nl|tcrmbo\.nl)$/i.test(email)) {
      setFormError('Gebruik een schoolmail: @student.zadkine.nl of @tcrmbo.nl.')
      return
    }

    const duplicateEmail = users.some((user) => (
      user.email.toLowerCase() === email && user.id !== editingUserId
    ))

    if (duplicateEmail) {
      setFormError('Er bestaat al een gebruiker met dit e-mailadres.')
      return
    }

    if (editingUserId) {
      const editingUser = users.find((user) => user.id === editingUserId)
      const nextRole = editingUser && isOwnAccount(editingUser) ? editingUser.role : form.role

      setUsers((currentUsers) => currentUsers.map((user) => (
        user.id === editingUserId ? { ...user, name, email, role: nextRole } : user
      )))
      setStatusMessage(`${name} is bijgewerkt.`)
    } else {
      setUsers((currentUsers) => [
        ...currentUsers,
        {
          id: `user-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
          name,
          email,
          role: form.role,
        },
      ])
      setStatusMessage(`${name} is toegevoegd.`)
    }

    closeForm()
  }

  const confirmDelete = () => {
    if (!deleteTarget || isOwnAccount(deleteTarget)) return

    setUsers((currentUsers) => currentUsers.filter((user) => user.id !== deleteTarget.id))
    setStatusMessage(`${deleteTarget.name} is verwijderd.`)
    setDeleteTarget(null)
  }

  const editingOwnAccount = Boolean(editingUserId) && users.some((user) => (
    user.id === editingUserId && isOwnAccount(user)
  ))

  return (
    <>
      <section className="portal-page-intro portal-page-intro--actions">
        <div>
          <p className="portal-eyebrow">GEBRUIKERSBEHEER</p>
          <h1>Gebruikers</h1>
          <p>Beheer alle accounts van de peercoachpool. Wijs rollen toe en houd toegang actueel.</p>
        </div>
        <button className="portal-primary-button" type="button" onClick={openCreateForm}>
          <span aria-hidden="true">+</span> Nieuwe gebruiker
        </button>
      </section>

      {statusMessage && (
        <p className="portal-status" role="status"><span aria-hidden="true">✓</span>{statusMessage}</p>
      )}

      <section className="portal-stats" aria-label="Gebruikers in cijfers">
        <article className="portal-stat">
          <span className="portal-stat__icon portal-stat__icon--orange" aria-hidden="true">♙</span>
          <div><p>Totaal gebruikers</p><strong>{users.length} <small>accounts</small></strong></div>
          <span className="portal-stat__hint">in het portaal</span>
        </article>
        <article className="portal-stat">
          <span className="portal-stat__icon portal-stat__icon--blue" aria-hidden="true">✳</span>
          <div><p>Peercoaches</p><strong>{peercoachCount} <small>actief</small></strong></div>
          <span className="portal-stat__hint">in de pool</span>
        </article>
        <article className="portal-stat">
          <span className="portal-stat__icon portal-stat__icon--purple" aria-hidden="true">◉</span>
          <div><p>Beheertoegang</p><strong>{managerCount} <small>gebruikers</small></strong></div>
          <span className="portal-stat__hint">met toegang</span>
        </article>
      </section>

      <section className="portal-card portal-full-card portal-users-card">
        <div className="portal-card__heading portal-users-card__heading">
          <div>
            <p className="portal-card__eyebrow">ALLE ACCOUNTS</p>
            <h2>Gebruikersoverzicht <span className="portal-count">{filteredUsers.length}</span></h2>
          </div>
          <div className="portal-users-search">
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              value={searchQuery}
              placeholder="Zoek op naam of e-mail"
              aria-label="Zoek gebruikers"
              onChange={(event) => setSearchQuery(event.target.value)}
            />
          </div>
        </div>

        <div className="portal-users-table-head" aria-hidden="true">
          <span>Gebruiker</span>
          <span>Rol</span>
          <span>Acties</span>
        </div>

        <div className="portal-users-list">
          {filteredUsers.map((user) => {
            const ownAccount = isOwnAccount(user)

            return (
              <article className="portal-user-row" key={user.id}>
                <div className="portal-user-row__identity">
                  <span className="portal-avatar portal-avatar--small">{getInitials(user.name)}</span>
                  <span>
                    <strong>{user.name} {ownAccount && <small className="portal-user-row__self">(jij)</small>}</strong>
                    <small>{user.email}</small>
                  </span>
                </div>
                <select
                  className={`portal-user-role portal-user-role--${user.role}`}
                  value={user.role}
                  aria-label={`Rol van ${user.name} toewijzen`}
                  disabled={ownAccount}
                  title={ownAccount ? 'Je kunt je eigen rol niet wijzigen.' : undefined}
                  onChange={(event) => changeRole(user.id, event.target.value)}
                >
                  {roleOptions.map(([value, label]) => (
                    <option value={value} key={value}>{label}</option>
                  ))}
                </select>
                <div className="portal-user-row__actions">
                  <button className="portal-secondary-button" type="button" onClick={() => openEditForm(user)}>
                    Bewerken
                  </button>
                  <button
                    className="portal-text-button portal-text-button--danger"
                    type="button"
                    disabled={ownAccount}
                    title={ownAccount ? 'Je kunt je eigen account niet verwijderen.' : undefined}
                    onClick={() => setDeleteTarget(user)}
                  >
                    Verwijderen
                  </button>
                </div>
              </article>
            )
          })}
        </div>

        {filteredUsers.length === 0 && (
          <p className="portal-empty">Geen gebruikers gevonden voor deze zoekopdracht.</p>
        )}
      </section>

      <section className="portal-card portal-full-card portal-access-card">
        <div className="portal-card__heading">
          <div>
            <p className="portal-card__eyebrow">TOEGANGSRECHTEN</p>
            <h2>Wie mag wat?</h2>
          </div>
          <span className="portal-role-chip">Alleen bevoegden</span>
        </div>
        <p className="portal-role-actions__intro">
          De rol van een gebruiker bepaalt welke onderdelen van het portaal toegankelijk zijn.
          Alleen de beheerder en coördinerend docent kunnen gebruikers en rollen beheren.
        </p>

        <div className="portal-access-scroll">
          <div className="portal-access-table" role="table" aria-label="Toegangsrechten per rol">
            <div className="portal-access-row portal-access-row--head" role="row">
              <span role="columnheader">Rol</span>
              {accessRights.map((right) => (
                <span role="columnheader" key={right.permission}>{right.label}</span>
              ))}
            </div>
            {accessRoles.map((role) => (
              <div className="portal-access-row" role="row" key={role}>
                <span className="portal-access-role" role="cell">
                  <span className={`portal-user-role portal-user-role--${role}`}>{roleLabels[role]}</span>
                </span>
                {accessRights.map((right) => (
                  <span className="portal-access-state" role="cell" key={right.permission}>
                    {can(role, right.permission) ? (
                      <span className="portal-access-yes" title={right.description} aria-label="Toegestaan">✓</span>
                    ) : (
                      <span className="portal-access-no" title={right.description} aria-label="Geen toegang">—</span>
                    )}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        <p className="portal-demo-note">
          Pas een rol aan in de gebruikerslijst om toegang direct te wijzigen. De nieuwe rechten gelden bij de volgende keer inloggen.
        </p>
      </section>

      {isFormOpen && (
        <div
          className="portal-modal"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeForm()
          }}
        >
          <form className="portal-modal__dialog" role="dialog" aria-modal="true" aria-labelledby="user-form-title" onSubmit={handleSubmit}>
            <div className="portal-card__heading">
              <div>
                <p className="portal-card__eyebrow">{editingUserId ? 'ACCOUNT AANPASSEN' : 'NIEUW ACCOUNT'}</p>
                <h2 id="user-form-title">{editingUserId ? 'Gebruiker bewerken' : 'Gebruiker aanmaken'}</h2>
              </div>
              <button className="portal-icon-button" type="button" aria-label="Sluiten" onClick={closeForm}>×</button>
            </div>

            <div className="portal-form-fields">
              <label className="portal-field" htmlFor="user-name">
                <span>Naam</span>
                <input
                  id="user-name"
                  type="text"
                  autoFocus
                  value={form.name}
                  placeholder="Voor- en achternaam"
                  onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                  required
                />
              </label>
              <label className="portal-field" htmlFor="user-email">
                <span>E-mailadres</span>
                <input
                  id="user-email"
                  type="email"
                  value={form.email}
                  placeholder="naam@student.zadkine.nl"
                  onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
                  required
                />
              </label>
              <label className="portal-field" htmlFor="user-role">
                <span>Rol</span>
                <select
                  id="user-role"
                  value={form.role}
                  disabled={editingOwnAccount}
                  title={editingOwnAccount ? 'Je kunt je eigen rol niet wijzigen.' : undefined}
                  onChange={(event) => setForm((current) => ({ ...current, role: event.target.value }))}
                >
                  {roleOptions.map(([value, label]) => (
                    <option value={value} key={value}>{label}</option>
                  ))}
                </select>
                {editingOwnAccount && (
                  <small className="portal-field__hint">Je eigen rol kan niet worden gewijzigd.</small>
                )}
              </label>
            </div>

            {formError && <p className="portal-form-error" role="alert">{formError}</p>}

            <div className="portal-modal__actions">
              <button className="portal-secondary-button" type="button" onClick={closeForm}>Annuleren</button>
              <button className="portal-primary-button" type="submit">
                {editingUserId ? 'Wijzigingen opslaan' : 'Gebruiker aanmaken'}
              </button>
            </div>
          </form>
        </div>
      )}

      {deleteTarget && (
        <div
          className="portal-modal"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setDeleteTarget(null)
          }}
        >
          <div className="portal-modal__dialog portal-modal__dialog--confirm" role="dialog" aria-modal="true" aria-labelledby="user-delete-title">
            <span className="portal-confirm__icon" aria-hidden="true">!</span>
            <h2 id="user-delete-title">Gebruiker verwijderen?</h2>
            <p>
              Weet je zeker dat je <strong>{deleteTarget.name}</strong> wilt verwijderen?
              Het account en de toegang tot het portaal komen te vervallen.
            </p>
            <div className="portal-modal__actions">
              <button className="portal-secondary-button" type="button" onClick={() => setDeleteTarget(null)}>Annuleren</button>
              <button className="portal-danger-button" type="button" onClick={confirmDelete}>Verwijderen</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default UserManagement
