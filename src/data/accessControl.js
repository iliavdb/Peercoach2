import { roleLabels } from './demoUsers.js'

export const permissions = {
  viewPortal: 'viewPortal',
  manageUsers: 'manageUsers',
  assignRoles: 'assignRoles',
}

export const rolePermissions = {
  student: [permissions.viewPortal],
  peercoach: [permissions.viewPortal],
  docent: [permissions.viewPortal],
  coordinator: [permissions.viewPortal, permissions.manageUsers, permissions.assignRoles],
  beheerder: [permissions.viewPortal, permissions.manageUsers, permissions.assignRoles],
}

export const accessRights = [
  {
    permission: permissions.viewPortal,
    label: 'Portaal bekijken',
    description: 'Toegang tot het eigen PeerCoach-portaal.',
  },
  {
    permission: permissions.manageUsers,
    label: 'Gebruikers beheren',
    description: 'Accounts aanmaken, bewerken en verwijderen.',
  },
  {
    permission: permissions.assignRoles,
    label: 'Rollen toewijzen',
    description: 'Rollen wijzigen en toegang actueel houden.',
  },
]

export const accessRoles = Object.keys(rolePermissions)

export function can(role, permission) {
  return rolePermissions[role]?.includes(permission) ?? false
}

export function getRoleLabel(role) {
  return roleLabels[role] || role
}
