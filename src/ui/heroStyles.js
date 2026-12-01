/** Styles shared by the pages whose header is a HeroMosaic. */

/** The shell both heroes share: dark, rounded at the top, words on top. */
export const heroShell = {
  position: 'relative', borderRadius: '14px 14px 0 0', overflow: 'hidden',
  marginBottom: 18, background: '#0b0d10', minHeight: 300,
}

/** The centred column of white words over the mosaic. */
export const heroContent = {
  position: 'relative', display: 'flex', flexDirection: 'column',
  alignItems: 'center', justifyContent: 'center', textAlign: 'center',
  padding: '34px 24px 30px', color: '#fff', gap: 0,
}

export const heroTitle = {
  fontSize: 40, fontWeight: 600, margin: 0, lineHeight: 1,
  letterSpacing: '-0.8px', textShadow: '0 2px 18px rgba(0,0,0,.45)',
}

/** A button over the mosaic: frosted, so it reads over any photograph without competing with the name. */
export const heroPill = {
  display: 'inline-flex', alignItems: 'center', gap: 7,
  height: 32, padding: '0 13px', borderRadius: 16,
  border: '1px solid rgba(255,255,255,.28)', background: 'rgba(0,0,0,.35)',
  backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)',
  color: '#fff', fontSize: 13, cursor: 'pointer',
}
