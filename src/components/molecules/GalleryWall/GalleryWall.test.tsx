import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import GalleryWall from './GalleryWall'

const pieces = [
  {
    id: 'one',
    title: 'First',
    details: ['Nudge, 2026', 'A second line'],
    media: <img src="/one.webp" alt="One" />,
    placement: { column: '1 / 9' },
  },
  {
    id: 'two',
    title: 'Second',
    media: <img src="/two.webp" alt="Two" />,
    placement: { column: '9 / 13', row: '1 / 3', drop: 3, narrowWidth: 60 },
  },
]

describe('GalleryWall', () => {
  it('is a named group of pieces, in the order given, each with its placard', () => {
    render(<GalleryWall pieces={pieces} label="Screens" />)
    const wall = screen.getByRole('group', { name: 'Screens' })
    const figures = within(wall).getAllByRole('figure')

    expect(figures.map((figure) => figure.dataset.testid)).toEqual(['piece-one', 'piece-two'])
    expect(within(figures[0]).getByRole('img', { name: 'One' })).toBeInTheDocument()

    // The placard is the figure's caption: its title, then its details.
    // (jsdom doesn't name figures from their captions, so check the pairing.)
    const placard = within(figures[0]).getByText('First').closest('figcaption')
    expect(placard).not.toBeNull()
    expect(placard).toHaveTextContent('FirstNudge, 2026A second line')
    expect(within(figures[1]).getByText('Second').closest('figcaption')).toHaveTextContent(/^Second$/)
  })

  it('hangs each piece where its placement says', () => {
    render(<GalleryWall pieces={pieces} label="Screens" />)
    const second = screen.getByTestId('piece-two')

    expect(second.style.getPropertyValue('--column')).toBe('9 / 13')
    expect(second.style.getPropertyValue('--row')).toBe('1 / 3')
    expect(second.style.getPropertyValue('--drop')).toBe('3rem')
    expect(second.style.getPropertyValue('--narrow-w')).toBe('60%')

    // Unset: the next free place, no drop, the full width of a narrow wall.
    const first = screen.getByTestId('piece-one')
    expect(first.style.getPropertyValue('--row')).toBe('auto')
    expect(first.style.getPropertyValue('--drop')).toBe('0rem')
    expect(first.style.getPropertyValue('--narrow-w')).toBe('100%')
  })

  it('adds no tab stops: nothing is covered, so there is nothing to bring forward', () => {
    render(<GalleryWall pieces={pieces} label="Screens" />)
    screen.getAllByRole('figure').forEach((figure) => expect(figure).not.toHaveAttribute('tabindex'))
  })
})
