import { useCan } from '../contexts/MeContext'

/**
 * The kinds of download this viewer may have, for the Download menu:
 *   original  the real file, details intact (CAN_DOWNLOAD_ORIGINALS)
 *   share     a copy with every hidden detail removed (CAN_DOWNLOAD)
 */
export function useDownloadKinds() {
  const original = useCan('CAN_DOWNLOAD_ORIGINALS')
  const share = useCan('CAN_DOWNLOAD')
  // Share first: the safe one to pass on is the one to reach for.
  return [
    share && { kind: 'share', label: 'Download to share', safe: true, detail: 'Camera and location removed. The date stays.' },
    original && { kind: 'original', label: 'Download original', detail: 'The file as it is, with its camera and place.' },
  ].filter(Boolean)
}
