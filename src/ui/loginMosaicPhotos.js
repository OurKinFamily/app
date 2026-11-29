/**
 * The photographs behind the sign-in page: Youngs, Wards and Tachovskys,
 * three or more of the family in each, spread across the years.
 *
 * Copied out of the archive into public/login-mosaic/ on purpose: this page is
 * seen before anyone signs in, so it must never depend on the archive
 * endpoints, which sit behind sign-in and entitlements. These few are chosen
 * as safe to show anyone. Filenames are bare numbers so they say nothing
 * about who or when.
 */
export const LOGIN_MOSAIC = [
  '01.webp',
  '02.webp',
  '03.webp',
  '04.webp',
  '05.webp',
  '06.webp',
  '07.webp',
  '08.webp',
  '09.webp',
  '10.webp',
  '11.webp',
  '12.webp',
  '13.webp',
  '15.webp',
  '16.webp',
  '17.webp',
  '18.webp',
  '19.webp',
  '20.webp',
  '21.webp',
  '22.webp',
]

/**
 * Photographs given a size by hand, keyed by file so the choice follows the
 * photograph wherever it lands. Anything not listed takes the wall's pattern.
 * Sizes: one, wide, tall, big (2x2), huge (3x3).
 */
export const MOSAIC_SIZE = {
  '03.webp': 'big',
}

/** Photographs that lie on top of their neighbours where tilted prints overlap. */
export const MOSAIC_ON_TOP = [
  '14.webp',
]
