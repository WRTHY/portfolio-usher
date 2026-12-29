/** Its own key, so seeing the live site's opener doesn't skip this one. */
export const INTRO_SEEN_KEY = 'ju-controller-intro-seen'

/** Whether the intro plays on this load: the first visit of a browser
 *  session, or whenever the URL has ?intro; never with reduced motion. */
export function shouldPlayIntro(): boolean {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
  if (/[?&]intro\b/.test(window.location.search)) return true
  try {
    return sessionStorage.getItem(INTRO_SEEN_KEY) !== '1'
  } catch {
    return true
  }
}
