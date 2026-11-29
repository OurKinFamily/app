/**
 * How alike a face has to be before "Find more" offers it, remembered
 * between visits.
 *
 * localStorage rather than a URL parameter: the page is reached from a
 * person's "Find more" link, which carries only the person. A parameter
 * would be dropped on every new sweep and the threshold would snap back to
 * 50% each time.
 *
 * Reads are validated rather than trusted. This number drives a sweep over
 * tens of thousands of faces, and a corrupt entry asking for everything at
 * least 0% alike would return the whole archive.
 */
export const SIMILARITY_KEY = 'similar-faces-min-similarity'

export const DEFAULT_SIMILARITY = 0.5

export function readSimilarity() {
  try {
    const v = Number(localStorage.getItem(SIMILARITY_KEY))
    return Number.isFinite(v) && v > 0 && v <= 1 ? v : DEFAULT_SIMILARITY
  } catch {
    // Private window, or storage disabled. Not worth reporting.
    return DEFAULT_SIMILARITY
  }
}

export function writeSimilarity(v) {
  try {
    localStorage.setItem(SIMILARITY_KEY, String(v))
  } catch {
    /* private window */
  }
}
