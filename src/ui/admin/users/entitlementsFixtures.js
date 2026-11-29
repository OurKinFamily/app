/**
 * Stand-in entitlement catalogue, roles and per-user detail for the user page
 * while its design settles. The real list will live in the api, in code — each
 * flag means something only where a check reads it. Names are a first pass.
 */
import { NAV } from '../../../layouts/nav'

/**
 * Pages are entitlements too — one per sidebar entry, generated from the
 * sidebar's own list so a new page can't be added without its flag. The rail
 * hides what you can't open; the route guard sends you to /auth/no-access if
 * you type the address anyway. Opening a page is not the same as its data:
 * what's on it is still cut down by the visibility filters.
 */
const flagFor = label => 'CAN_OPEN_' + label.toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/_$/, '')
export const PAGE_GROUPS = NAV.map(section => ({
  group: `Pages · ${section.heading || 'Main'}`,
  items: section.items.map(item => [flagFor(item.label), `${item.label}  (${item.to})`, null]),
}))

/**
 * `on` says what an entitlement acts on, which decides whether it takes a
 * scope: 'photos' and 'people' can be narrowed; null is plain on/off.
 */
export const ENTITLEMENT_GROUPS = [
  ...PAGE_GROUPS,
  {
    group: 'Seeing',
    items: [
      ['CAN_VIEW_BIOGRAPHIES', 'Read biographies', 'people'],
      ['CAN_VIEW_FACES', 'See who is tagged in photos', 'photos'],
      ['CAN_VIEW_OTHERS_FAVORITES', "See other people's favourites", null],
    ],
  },
  {
    group: 'Editing photos',
    items: [
      ['CAN_EDIT_DATES', 'Change when a photo was taken', 'photos'],
      ['CAN_EDIT_LOCATIONS', 'Change where a photo was taken', 'photos'],
      ['CAN_EDIT_DESCRIPTIONS', 'Write captions and descriptions', 'photos'],
      ['CAN_TAG_FACES', 'Tag people in photos', 'photos'],
      ['CAN_ROTATE_CROP', 'Rotate, crop and adjust photos', 'photos'],
    ],
  },
  {
    group: 'Albums & uploads',
    items: [
      ['CAN_CREATE_ALBUMS', 'Make albums', null],
      ['CAN_UPLOAD', 'Upload photos and videos', null],
      ['CAN_DOWNLOAD_ORIGINALS', 'Download full-size originals', 'photos'],
    ],
  },
  {
    group: 'People',
    items: [
      ['CAN_EDIT_PEOPLE', 'Edit names, dates and facts about people', 'people'],
      ['CAN_EDIT_RELATIONSHIPS', 'Add or change family relationships', 'people'],
    ],
  },
  {
    group: 'Inviting & curating',
    items: [
      ['CAN_INVITE', 'Invite people (you approve before it sends)', null],
      ['CAN_REVIEW_JOIN_REQUESTS', 'Review requests to join', null],
      ['CAN_MANAGE_USERS', 'Manage users, roles and permissions', null],
    ],
  },
]

/**
 * The second layer: of the photos (or people) they can see, which this
 * entitlement reaches. Always inside what they can see — never past it.
 */
export const SCOPES = {
  photos: [
    ['all', 'all photos they can see'],
    ['in', "photos they're in"],
    ['family', 'photos of them & immediate family'],
    ['added', 'things they added'],
  ],
  people: [
    ['all', 'anyone they can see'],
    ['self', 'only themselves'],
    ['family', 'them & immediate family'],
    ['branch', 'their branch of the tree'],
  ],
}

/** Live roles: flag → scope (null for plain on/off flags). */
export const ROLES = {
  Family: {
    CAN_OPEN_GALLERY: null, CAN_OPEN_ALBUMS: null, CAN_OPEN_FAVOURITES: null,
    CAN_OPEN_PEOPLE: null, CAN_OPEN_PLACES: null, CAN_OPEN_FAMILY_TREE: null,
    CAN_OPEN_BIOGRAPHIES: null, CAN_OPEN_SCRAPBOOK: null,
    CAN_VIEW_BIOGRAPHIES: 'all', CAN_VIEW_FACES: 'all',
    CAN_EDIT_DESCRIPTIONS: 'in', CAN_CREATE_ALBUMS: null,
    CAN_DOWNLOAD_ORIGINALS: 'family', CAN_EDIT_PEOPLE: 'self',
  },
  Cousin: {
    CAN_OPEN_ALBUMS: null, CAN_OPEN_FAVOURITES: null, CAN_OPEN_PEOPLE: null,
    CAN_OPEN_FAMILY_TREE: null, CAN_OPEN_BIOGRAPHIES: null,
    CAN_VIEW_BIOGRAPHIES: 'family', CAN_VIEW_FACES: 'all',
  },
  Curator: { CAN_OPEN_USERS: null, CAN_INVITE: null, CAN_REVIEW_JOIN_REQUESTS: null, CAN_MANAGE_USERS: null },
}

/** One line on what each role is for. */
export const ROLE_ABOUT = {
  Family: 'Close family: the whole archive, captions on photos they\'re in, facts about themselves.',
  Cousin: 'Extended family: the tree, biographies of their side, and photos of their family.',
  Curator: 'Helps run the archive: invites, join requests, users.',
}

/** Per-user extras, keyed by user id. Anything missing = role defaults only. */
export const USER_DETAIL = {
  u4: {
    relation: 'Your mother',
    // Per-person overrides: { scope } adds or re-scopes, { off: true } removes.
    overrides: {
      CAN_EDIT_DATES: { scope: 'family' },
      CAN_EDIT_LOCATIONS: { scope: 'family' },
      CAN_TAG_FACES: { scope: 'all' },
      CAN_EDIT_DESCRIPTIONS: { scope: 'all' },
      CAN_DOWNLOAD_ORIGINALS: { off: true },
    },
    filters: [],
    stats: { logins30: 9, edits: 27, favourites: 41, joined: 'Oct 2026' },
    recent: [
      ['Changed the date', 'Thanksgiving at the farm', '3 days ago'],
      ['Tagged Dorothy', 'Kitchen, Salisbury', '3 days ago'],
      ['Changed the place', 'Lake Winnipesaukee', 'Last week'],
    ],
    audit: [
      ['Stephen', 'added CAN_TAG_FACES', 'Nov 20'],
      ['Stephen', 'removed CAN_DOWNLOAD_ORIGINALS', 'Nov 2'],
      ['Stephen', 'invited as Family', 'Oct 14'],
    ],
  },
  u6: {
    relation: 'Cousin',
    overrides: {},
    filters: [
      { kind: 'relative', label: 'Owen and his immediate family' },
      { kind: 'date', label: 'Taken 2000 or later' },
    ],
    stats: { logins30: 0, edits: 0, favourites: 3, joined: 'Jul 2026' },
    recent: [],
    audit: [
      ['Stephen', 'disabled the account', 'Aug 30'],
      ['Stephen', 'added filter: taken 2000 or later', 'Jul 12'],
      ['Stephen', 'invited as Cousin', 'Jul 10'],
    ],
  },
}
