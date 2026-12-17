import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import PrintTable from './PrintTable'

const prints = [
  { id: 'one', caption: 'First', media: <img src="/one.webp" alt="One" />, placement: { x: 0, y: 4, width: 56, rotate: -3, layer: 3 } },
  {
    id: 'two',
    caption: 'Second',
    media: <img src="/two.webp" alt="Two" />,
    placement: { x: 81, y: 22, width: 19, rotate: 7, layer: 5, narrowWidth: 45 },
  },
]

describe('PrintTable', () => {
  it('is a named group of captioned prints, in the order given', () => {
    render(<PrintTable prints={prints} label="Screens" />)
    const table = screen.getByRole('group', { name: 'Screens' })
    const figures = within(table).getAllByRole('figure')

    expect(figures.map((figure) => figure.dataset.testid)).toEqual(['print-one', 'print-two'])
    expect(within(figures[0]).getByRole('img', { name: 'One' })).toBeInTheDocument()
    expect(within(figures[0]).getByText('First').tagName).toBe('FIGCAPTION')
  })

  it('lays each print where its placement says, at its tilt and layer', () => {
    render(<PrintTable prints={prints} label="Screens" />)
    const second = screen.getByTestId('print-two')

    expect(second.style.getPropertyValue('--x')).toBe('81%')
    expect(second.style.getPropertyValue('--y')).toBe('22%')
    expect(second.style.getPropertyValue('--w')).toBe('19%')
    expect(second.style.getPropertyValue('--rotate')).toBe('7deg')
    expect(second.style.getPropertyValue('--layer')).toBe('5')
    expect(second.style.getPropertyValue('--narrow-w')).toBe('45%')
    // Unset, a print takes most of the narrow row.
    expect(screen.getByTestId('print-one').style.getPropertyValue('--narrow-w')).toBe('80%')
  })

  it('makes every print a tab stop', () => {
    render(<PrintTable prints={prints} label="Screens" />)
    screen.getAllByRole('figure').forEach((figure) => expect(figure).toHaveAttribute('tabindex', '0'))
  })
})
