import { demoAccounts } from './demoUsers.js'

export const managedUsersStorageKey = 'peercoach-managed-users'

const extraManagedUsers = [
  {
    id: 'user-yassin',
    name: 'Yassin El Amrani',
    email: 'yassin.elamrani@student.zadkine.nl',
    role: 'peercoach',
  },
  {
    id: 'user-samira',
    name: 'Samira Akbari',
    email: 'samira.akbari@student.zadkine.nl',
    role: 'student',
  },
  {
    id: 'user-dylan',
    name: 'Dylan Visser',
    email: 'dylan.visser@student.zadkine.nl',
    role: 'student',
  },
]

export const defaultManagedUsers = [
  ...demoAccounts.map((account) => ({
    id: `demo-${account.email}`,
    name: account.name,
    email: account.email,
    role: account.role,
  })),
  ...extraManagedUsers,
]

export function loadManagedUsers() {
  try {
    const storedUsers = window.localStorage.getItem(managedUsersStorageKey)
    if (!storedUsers) return defaultManagedUsers

    const parsedUsers = JSON.parse(storedUsers)
    return Array.isArray(parsedUsers) ? parsedUsers : defaultManagedUsers
  } catch {
    return defaultManagedUsers
  }
}

export function saveManagedUsers(users) {
  try {
    window.localStorage.setItem(managedUsersStorageKey, JSON.stringify(users))
  } catch {
    // De demo blijft werken, ook als opslag in de browser niet beschikbaar is.
  }
}
