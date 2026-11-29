/**
 * Stand-in data for the Users admin page while its design settles. Nothing
 * here is real; the api will replace all of it. Shapes are a first guess at
 * what that api returns.
 */
export const SAMPLE_REQUESTS = [
  {
    id: 'r1', name: 'Linda Chooljian', email: 'linda.c@example.com',
    message: "Hi! I'm Patty's cousin. She told me about the photos from the farm — would love to see them.",
    asked: '2 hours ago',
  },
  {
    id: 'r2', name: 'Mike Ward', email: 'mikew@example.com',
    message: '', asked: '3 days ago',
  },
]

export const SAMPLE_USERS = [
  {
    id: 'u1', name: 'Stephen E. Young', email: 'owner@example.com', owner: true,
    roles: [], status: 'active', lastSeen: 'Now', edits: 18204,
  },
  {
    id: 'u2', name: 'Stephen E. Young', email: 'stephen.personal@example.com',
    roles: ['Family'], status: 'active', lastSeen: 'Yesterday', edits: 3,
    note: 'Test account',
  },
  {
    id: 'u3', name: 'Cayce Ward Young', email: 'cayce@example.com',
    roles: ['Family', 'Curator'], status: 'active', lastSeen: '2 days ago', edits: 412,
  },
  {
    id: 'u4', name: 'Patty Forrence', email: 'patty@example.com',
    roles: ['Family'], status: 'active', lastSeen: 'Last week', edits: 27,
  },
  {
    id: 'u5', name: 'Susan Ward', email: 'susan.ward@example.com',
    roles: ['Family'], status: 'active', lastSeen: '3 weeks ago', edits: 0,
  },
  {
    id: 'u6', name: 'Owen Tachovsky', email: 'owen.t@example.com',
    roles: ['Cousin'], status: 'disabled', lastSeen: 'Aug 2026', edits: 0,
  },
]

export const SAMPLE_INVITES = [
  {
    id: 'i1', name: 'Holly R Ward', email: 'holly@example.com',
    roles: ['Family'], sent: '5 days ago', by: 'Stephen',
  },
  {
    id: 'i2', name: 'Eli Tachovsky', email: 'eli.t@example.com',
    roles: ['Cousin'], sent: 'Oct 2026', by: 'Cayce', awaitingApproval: true,
  },
]
