import { C } from './tokens'

/**
 * A small rotating ring, for work happening beside something already on
 * screen.
 *
 * LoadingDots is the block-level stand-in for content that has not arrived
 * yet — it centres itself and takes a paragraph of space. This is the other
 * case: the page is already drawn, something is being fetched, and the sign
 * of it belongs on one line next to a sentence saying what.
 *
 * Keyframes travel with the component, as LoadingDots' do — there is no
 * global animation sheet. Reduced motion holds it still rather than removing
 * it: somebody who asked for less movement still needs to know it is working.
 */
export function Spinner({ size = 13 }) {
  return (
    <>
      <style>{`
        @keyframes ok-spin { to { transform: rotate(360deg) } }
        @media (prefers-reduced-motion: reduce) {
          .ok-spin { animation: none !important }
        }
      `}</style>
      <span
        className="ok-spin"
        aria-hidden="true"
        style={{
          width: size, height: size, flex: '0 0 auto', borderRadius: '50%',
          border: `2px solid ${C.border}`, borderTopColor: C.muted,
          animation: 'ok-spin 0.7s linear infinite',
        }}
      />
    </>
  )
}
