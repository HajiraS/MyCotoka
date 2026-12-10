import { useEffect } from 'react'

const SITE = 'MyCotoka'
const DEFAULT_DESCRIPTION =
  'MyCotoka is a Device as a Service dashboard: track your device fleet, the clients leasing them and every subscription in one place.'

function setMeta(name, content) {
  let tag = document.head.querySelector(`meta[name="${name}"]`)
  if (!tag) {
    tag = document.createElement('meta')
    tag.setAttribute('name', name)
    document.head.appendChild(tag)
  }
  tag.setAttribute('content', content)
}

/** Sets <title> and <meta name="description"> for the current page. */
export default function usePageMeta(title, description = DEFAULT_DESCRIPTION) {
  useEffect(() => {
    document.title = title ? `${title} · ${SITE}` : `${SITE} · Device as a Service`
    setMeta('description', description)
  }, [title, description])
}
