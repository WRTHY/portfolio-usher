import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import LoopingClip from './LoopingClip'

const props = { src: '/clip.mp4', poster: '/clip.webp', label: 'A bar filling up', width: 800, height: 400 }

// Answers the reduced-motion query as given, the way a browser set to
// reduce motion would.
const prefersReducedMotion = (reduce: boolean) =>
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query) =>
      ({
        matches: reduce,
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
      }) as unknown as MediaQueryList,
  )

describe('LoopingClip', () => {
  afterEach(() => vi.restoreAllMocks())

  it('plays the clip muted, on a loop, named for screen readers', () => {
    prefersReducedMotion(false)
    const { container } = render(<LoopingClip {...props} />)
    const video = container.querySelector('video')!

    expect(video).toHaveAttribute('src', '/clip.mp4')
    expect(video).toHaveAttribute('poster', '/clip.webp')
    expect(video).toHaveAttribute('aria-label', 'A bar filling up')
    expect(video.autoplay).toBe(true)
    expect(video.muted).toBe(true)
    expect(video.loop).toBe(true)
  })

  it('shows the still instead, with no video, under reduced motion', () => {
    prefersReducedMotion(true)
    const { container } = render(<LoopingClip {...props} />)

    expect(container.querySelector('video')).toBeNull()
    expect(screen.getByRole('img', { name: 'A bar filling up' })).toHaveAttribute('src', '/clip.webp')
  })
})
