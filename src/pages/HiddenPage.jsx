import { GalleryPage } from './GalleryPage'

/**
 * Hidden — the gallery's set-aside clutter (screenshots, receipts,
 * duplicates), to find something and bring it back.
 *
 * The gallery again, showing only hidden photos, as Favorites shows only
 * hearted ones. Unhiding from the lightbox takes the photo out of this view.
 * The api only answers with hidden photos for someone with
 * CAN_VIEW_HIDDEN_PHOTOS.
 */
export function HiddenPage() {
  return (
    <GalleryPage
      title="Hidden"
      params="only_hidden=true&min_confidence=all"
      basePath="/admin/hidden"
      onlyHidden
      emptyMessage="Nothing hidden. Photos hidden from the gallery (the eye-slash in a photo’s top bar) collect here."
    />
  )
}
