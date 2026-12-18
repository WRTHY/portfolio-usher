import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import DeviceStage from './DeviceStage'

const front = { id: 'front', src: '/front.webp', width: 1600, height: 835, alt: 'The front window', title: 'App · Front' }
const back = { id: 'back', src: '/back.webp', width: 1345, height: 981, alt: 'The back window', title: 'App · Back' }
const phone = { id: 'phone', src: '/phone.webp', width: 800, height: 1276, alt: 'The phone' }

const renderStage = () => render(<DeviceStage front={front} back={back} phone={phone} glow="/glow.webp" label="Screens" />)

describe('DeviceStage', () => {
  it('is a named group of the three screens, in reading order, each at its own size', () => {
    renderStage()
    const stage = screen.getByRole('group', { name: 'Screens' })

    const images = within(stage).getAllByRole('img')
    expect(images.map((img) => img.getAttribute('alt'))).toEqual([front.alt, back.alt, phone.alt])
    images.forEach((img, i) => {
      const shot = [front, back, phone][i]
      expect(img).toHaveAttribute('src', shot.src)
      // Their own size, so the page holds their space before they load.
      expect(img).toHaveAttribute('width', String(shot.width))
      expect(img).toHaveAttribute('height', String(shot.height))
    })
  })

  it('shows only the screens: no captions, and title bars hidden from screen readers', () => {
    renderStage()
    expect(screen.queryByRole('figure')).toBeNull()
    expect(document.querySelector('figcaption')).toBeNull()

    // The title bars are decoration; the alt text already says what each shows.
    const titleBar = screen.getByText(front.title).parentElement
    expect(titleBar).toHaveAttribute('aria-hidden', 'true')
    expect(within(screen.getByTestId('screen-front')).getByRole('img')).toHaveAccessibleName(front.alt)
  })

  it('blurs the glow image behind them, hidden from screen readers', () => {
    const { container } = renderStage()
    const glow = container.querySelector<HTMLElement>('[style*="--glow"]')

    expect(glow).toHaveAttribute('aria-hidden', 'true')
    expect(glow?.style.getPropertyValue('--glow')).toBe("url('/glow.webp')")
  })
})
