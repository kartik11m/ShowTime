import { Link, useNavigate } from 'react-router-dom'

export default function PosterLink({movie, preview, children, trailerPosition, ...props}) {
  const navigate = useNavigate()
  const to = (preview ? '/preview/' : '/movies/') + movie._id

  function open(event) {
    if (props['aria-disabled']) return event.preventDefault()
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ||
        !document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const source = event.currentTarget.closest('.tr-panel')?.querySelector('.tr-media') ||
      event.currentTarget.querySelector('img') ||
      event.currentTarget.closest('.wheel')?.querySelector('[data-current] img') ||
      event.currentTarget.closest('.stage')?.querySelector('.frames [aria-pressed=true] img')
    if (!source) return
    event.preventDefault()
    const name=trailerPosition?'selected-trailer':'selected-poster'
    const state={movie,trailerStart:trailerPosition?.()}
    source.style.viewTransitionName = name
    // BrowserRouter commits asynchronously. Wait for the new poster before capturing it.
    let destination
    const transition = document.startViewTransition(() => new Promise(resolve => {
      const observer = new MutationObserver(() => {
        const poster = document.querySelector('.detail-poster')
        if (poster?.dataset.movie === String(movie._id)) {
          destination = trailerPosition ? document.querySelector('.premiere .panorama') : poster
          destination.style.viewTransitionName = name
          finish()
        }
      })
      const timeout = setTimeout(finish, 1000)
      function finish() {
        clearTimeout(timeout)
        observer.disconnect()
        resolve()
      }
      observer.observe(document.getElementById('root'), {childList:true, subtree:true})
      navigate(to, {state})
    }))
    transition.finished.finally(() => {
      source.style.removeProperty('view-transition-name')
      destination?.style.removeProperty('view-transition-name')
    })
  }

  return <Link {...props} to={to} state={{movie}} onClick={open}>{children}</Link>
}
