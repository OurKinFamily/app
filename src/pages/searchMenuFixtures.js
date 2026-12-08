/**
 * Frozen search fixtures for the style guide's search menu.
 *
 * Real names and covers copied out of the archive on 2026-12-08, not fetched:
 * the menu has to be judged against the shapes it will meet — "Austen S C Ward"
 * next to "Austin Troll", twelve albums all called "Austin, TX — <month>",
 * eleven scrapbooks all called "Ancestry" that only the owner tells apart.
 */

const face = p => `__faces/crops/${p}`
const her = (slug, rest) => `heritage/${slug}/${rest}`

export const PEOPLE = [
  ['Austen S C Ward', 'Austen', '2023/08/2023-08-11_12-51-34_001.jpg_face1.jpg'],
  ['Austin Troll', null, '2024/04/2024-04-08_13-35-42_002.mp4_face0.jpg'],
  ['Cayce Ward Young', 'Cayce', '2025/01/2025-01-01_12-00-00_010.jpg_face0.jpg'],
  ['Juniper Ward', 'Juniper', '2023/07/2023-07-15_16-20-41_001.jpg_face0.jpg'],
  ['Holly R Ward', 'Holly', '2013/01/2013-01-01_12-00-00_028.jpg_face2.jpg'],
  ['William Seaton Ward', 'Bill', '0000/2025-06-14_18-13-09_001.png_face0.jpg'],
  ['Susan Lee Haug Ward', 'Susan', '0000/2025-06-14_18-13-09_001.png_face1.jpg'],
  ['Levi River S Ward', 'Levi', '2018/12/2018-12-12_15-38-21_001.jpg_face0.jpg'],
  ['Kathleen Ward-Cooper', 'Kathleen', '2021/08/2021-08-24_13-27-17_001.jpg_face2.jpg'],
  ['Robert E. Ward', null, null],
  ['Edward A. Chooljian', 'Edward', '1985/01/1985-01-01-1752551044262-000.jpg_face0.jpg'],
  ['Bagdasar K. Chooljian', 'Bagdasar', '1925/01/1925-01-01-1752287208399-shooshan--bagdasar-chooljian-000.jpg_face0.jpg'],
  ['Dorothy Chooljian', 'Dottie', '1945/01/1945-01-01-1752288087984-000.jpg_face0.jpg'],
  ['Harold Chooljian', 'Harold', 'Yearbook_full_record_image_1948-arnold-trade-school-p24.jpg_face1.jpg'],
  ['Carole Kulas', 'Carole Kohanski', '2026/07/2026-07-03_13-25-11_001.jpg_face5.jpg'],
  ['Chester Henry Kulas', 'Chet', '1946/08/1946-08-22_10-49-21_006.jpg_face0.jpg'],
  ['Joseph (Józef) Lewandowski', 'Jaji', '1950/08/1950-08-22_10-49-21_009.jpg_face0.jpg'],
  ['Patricia Ann Forrence', 'Patty', '0000/2025-06-20_15-44-31_004.jpg_face1.jpg'],
  ['Stephen E. Young', 'Stephen', '0000/2025-06-07_17-20-33_001.png_face0.jpg'],
  ['Harry Pennypacker Young', 'Harry', '1955/01/1955-01-01_12-00-00_001.jpg_face0.jpg'],
].map(([title, known, avatar]) => ({
  title,
  // The nickname is matched as well as shown: "Patty" has to find Patricia.
  also: known && known !== title.split(' ')[0] ? known : null,
  subtitle: known && known !== title.split(' ')[0] ? `“${known}”` : null,
  thumb: avatar ? face(avatar) : null,
}))

export const PLACES = [
  ['Austin, TX', 11, 14], ['Haverhill, MA', 104, 0], ['Plaistow, NH', 148, 0],
  ['Asheville, NC', 0, 6], ['Boston, MA', 2, 4], ['Salem, MA', 38, 0],
  ['Hampton, NH', 34, 0], ['Newburyport, MA', 27, 0], ['Kingston, NH', 25, 0],
  ['Big Bend National Park, TX', 0, 1], ['Atkinson, NH', 0, 2],
].map(([title, photos, albums]) => ({
  title,
  subtitle: [photos && `${photos} photos`, albums && `${albums} albums`]
    .filter(Boolean).join(' · '),
}))

const months = [
  ['April 2013', 84, '2013/04/IMG_1913.JPG'],
  ['August 2012', 39, '2012/08/2012-08-20_19-49-12_001.jpg'],
  ['December 2018', 83, '2018/12/2018-12-10_16-44-53_001.jpg'],
  ['February 2013', 19, '2013/02/2013-02-18_18-50-51_001.jpg'],
  ['July 2016', 15, '2016/07/2016-07-30_19-19-25_001.jpg'],
  ['October 2021', 391, '2021/10/2021-10-17_12-55-49_001.jpg'],
  ['September 2016', 26, '2016/10/2016-10-02_21-33-35_001.jpg'],
  ['September 2022', 80, '2022/09/2022-09-20_18-17-56_001.jpg'],
]

export const ALBUMS = [
  ...months.map(([m, n, c]) => [`Austin, TX — ${m}`, n, c]),
  ['Asheville, NC — January 2011', 52, '2011/01/cayce_entire album backup jan 2010 1552.jpg'],
  ['Big Bend National Park, TX — March 2015', 323, '2015/03/2015-03-04_00-20-52_001.jpg'],
  ['Boston, MA — August 2017', 380, '2017/09/2017-09-22_14-23-43_001.jpg'],
  ["Amelia's 1st birthday", 63, '2023/02/2023-02-12_13-06-20_002.jpg'],
  ["Cayce's 37th birthday", 85, '2023/03/2023-03-21_18-12-41_002.jpg'],
].map(([title, n, cover]) => ({
  title, subtitle: `${n} photos`, thumb: `archive/${cover}`,
}))

const STEPHEN = 'stephen_e_young_3cf7e492-ca77-4e0a-814a-32619826d241'
const CAYCE = 'cayce_ward_young_e86a4c66-1df8-49ce-aca3-5b0ac64399b2'

export const SCRAPBOOKS = [
  ['The Thinker — Haverhill High School Yearbook, 1943', 'Edward Chooljian · Yearbook', 120,
    her('edward_chooljian_b3a9641e-7fd2-4846-add6-b7600294c265', 'the_thinker_1943/0001.jpg')],
  ['Haverhill High School Yearbook, Class of 1968', 'Diane McIntosh · Yearbook', 167,
    her('diane_mcintosh_4b04b696-6e64-41de-87b6-2b8073d206ca', 'haverhill_high_yearbook_1968/0001.jpg')],
  ['Timberlane Regional High School Yearbook, Class of 2004', 'Stephen Young · Yearbook', 125,
    her(STEPHEN, 'timberlane_yearbook_2004/timberlane-2004-yearbook-page-001.jpg')],
  ['Journal 1994–2001', 'Cayce Young · Journal', 111,
    her(CAYCE, '1994_06_01_2001_01_18/IMG_5078.JPG')],
  ['Journal 2012–2014', 'Cayce Young · Journal', 136,
    her(CAYCE, '2012_11_18_2014_01_28/01-05-2013_IMG_0030.JPG')],
  ['Ancestry', 'Harold Young · Ancestry', 16,
    her('harold_hartzell_young_59a45ba9-33ad-4d90-8beb-d939d4c58821', 'ancestry/43067_172028008877_0636-00162.jpg')],
  ['Ancestry', 'Cayce Young · Ancestry', 17,
    her(CAYCE, 'ancestry/calkins-munsell_128002174_1397586227.jpg')],
  ["Bagdasar's World", 'Bagdasar Chooljian · Context footage', 9,
    her('bagdasar_chooljian_4812cc6a-8699-4970-b8de-21e4c1c77349', 'bagdasars_world/c1908_ellis-island-immigration_footage-documentary.mp4.poster.jpg')],
  ['Chooljian Home Movies', 'Home movies', 111,
    'archive/1962/07/1962-07_chooljians_backyard_gathering_loving_memory.mp4.poster.jpg'],
  ['Astro', 'Stephen Young · Astrophotography', 685,
    her(STEPHEN, 'astro/0001-1750428098000.jpg')],
].map(([title, owner, n, cover]) => ({
  title, subtitle: `${owner} · ${n} pages`, thumb: cover,
}))

export const GROUPS = [
  ['Holy Angels', 'School'], ['Pollard Elementary', 'School'],
  ['Timberlane Regional', 'School'], ['TYSL - Timberlane Youth Soccer League', 'Team'],
  ['Phoenix Gymnastics', 'Club'], ['Seacoast Classical Academy', 'School'],
  ['UNCA', 'College'], ['Young Life', 'Club'], ['Capital One', 'Work'],
  ["St. David's Medical Center", 'Work'],
].map(([title, kind]) => ({ title, subtitle: kind }))
