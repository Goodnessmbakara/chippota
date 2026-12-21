import { useEffect, useState } from 'react'
import { previewCatalog, type PreviewCatalog } from '../../shared/preview-data'

function isPreviewCatalog(value: unknown): value is PreviewCatalog {
  if (!value || typeof value !== 'object') return false
  const catalog = value as PreviewCatalog
  return Boolean(catalog.lodge && catalog.tutorial && catalog.demo)
}

export function usePreviewCatalog() {
  const [catalog, setCatalog] = useState<PreviewCatalog>(previewCatalog)

  useEffect(() => {
    let cancelled = false

    fetch('/api/pools/preview')
      .then((response) => (response.ok ? response.json() : Promise.reject()))
      .then((payload: unknown) => {
        if (!cancelled && isPreviewCatalog(payload)) {
          setCatalog(payload)
        }
      })
      .catch(() => {
        // Keep bundled demo data when the API is unavailable.
      })

    return () => {
      cancelled = true
    }
  }, [])

  return catalog
}
