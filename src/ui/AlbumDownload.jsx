import { useState } from 'react'
import { Download } from 'lucide-react'
import { DownloadMenu } from './DownloadMenu'
import { useDownloadKinds } from '../lib/useDownloadKinds'
import { useBulkActions } from '../lib/useBulkActions'
import { heroPill } from './heroStyles'

/**
 * Download the whole album, from the top of its page.
 *
 * Offers only the kinds this viewer may have (CAN_DOWNLOAD for the safe copy,
 * CAN_DOWNLOAD_ORIGINALS for the real files) and draws nothing if neither —
 * the same menu, and the same api checks, as the selection bar's download.
 * The album page loads up to 500 photographs and the zip takes up to 500, so
 * "the album" here is the photographs on the page.
 */
export function AlbumDownload({ paths }) {
  const kinds = useDownloadKinds()
  const [picking, setPicking] = useState(false)
  const { busy, download } = useBulkActions({ paths })
  if (!kinds.length || !paths.length) return null

  return (
    <span style={{ position: 'relative' }}>
      <button
        type="button"
        disabled={!!busy}
        onClick={() => (kinds.length === 1 ? download(kinds[0].kind) : setPicking(v => !v))}
        style={{ ...heroPill, opacity: busy ? 0.6 : 1 }}
      >
        <Download size={14} /> {busy ? 'Zipping…' : 'Download'}
      </button>
      {picking && <DownloadMenu kinds={kinds} onPick={download} onClose={() => setPicking(false)} />}
    </span>
  )
}
