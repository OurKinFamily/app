/**
 * Stand-in edit history for the user page's Edits tab. The real thing comes
 * from the change log (Core Rule 2: every change keeps its old and new value).
 * Photo paths and person ids are real so the links land somewhere.
 *
 * Each edit: what was done (verb), to what (target: a photo or a person),
 * from → to, and when. A batch is many targets changed in one go.
 */
const PHOTO = path => ({ kind: 'photo', path, to: `/photo/${path}` })
const PERSON = (name, id) => ({ kind: 'person', name, to: `/people/${id}/overview` })

const DOROTHY = PERSON('Dorothy Chooljian', '17326313-d7b1-4c9b-a8ff-43bb2f578cd7')
const BILL = PERSON('Bill Ward', '5d10c5d1-790b-4054-b3d7-7c1623bba645')
const PATTY = PERSON('Patricia Ann Forrence', '3d74152e-793b-4ec7-894a-e35a5404e8a3')

export const SAMPLE_EDITS = {
  u4: [
    { day: 'Today', items: [
      { id: 'e1', when: '2:14 pm', verb: 'date', title: 'Christmas morning',
        target: PHOTO('archive/1999/12/1999-12-25_12-00-00_001.jpg'),
        from: 'December 1999', to: 'December 25, 1999' },
      { id: 'e2', when: '2:11 pm', verb: 'tag', target: PHOTO('archive/2015/12/2015-12-19_18-06-48_004.jpg'),
        title: 'Holiday party', person: DOROTHY },
    ] },
    { day: 'Tuesday', items: [
      { id: 'e3', when: '7:40 pm', verb: 'place', batch: 24, title: 'Summer at the lake',
        target: PHOTO('archive/2018/06/2018-06-16_13-00-31_001.jpg'),
        from: 'no place', to: 'Lake Winnipesaukee, NH' },
      { id: 'e4', when: '7:02 pm', verb: 'caption', title: 'Kitchen, Salisbury',
        target: PHOTO('archive/2024/03/2024-03-31_06-10-05_001.jpg'),
        from: '', to: 'Mom’s kitchen the morning after Easter.' },
    ] },
    { day: 'November 20', items: [
      { id: 'e5', when: '10:15 am', verb: 'fact', target: PATTY,
        field: 'birthplace', from: 'Massachusetts', to: 'Haverhill, Massachusetts' },
      { id: 'e6', when: '10:09 am', verb: 'untag', target: PHOTO('archive/2011/01/cayce_entire album backup jan 2010 1466.jpg'),
        title: 'New Year’s', person: BILL, undone: true },
    ] },
  ],
}
