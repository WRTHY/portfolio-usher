import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import StatStrip from './StatStrip'

const stats = [
  { value: '285', label: 'unit tests' },
  { value: '69%', label: 'of seeded bugs caught' },
]

describe('StatStrip', () => {
  it('pairs each value with its label, in order, under the given name', () => {
    render(<StatStrip stats={stats} label="Test health" />)
    const strip = screen.getByLabelText('Test health')

    expect(within(strip).getAllByRole('term').map((term) => term.textContent)).toEqual(['unit tests', 'of seeded bugs caught'])
    expect(within(strip).getAllByRole('definition').map((value) => value.textContent)).toEqual(['285', '69%'])
    // Each value sits with its own label, not just in the same order.
    expect(screen.getByText('285').parentElement).toHaveTextContent('unit tests')
    // No source given: nothing to follow.
    expect(screen.queryByRole('link')).toBeNull()
  })

  it('given a source, links each figure to it in a new tab, named by what it counts', () => {
    render(<StatStrip stats={stats} label="Test health" href="https://example.com/health" hrefLabel="Dashboard" />)

    const links = screen.getAllByRole('link')
    expect(links.map((link) => link.getAttribute('aria-label'))).toEqual(['285 unit tests: Dashboard', '69% of seeded bugs caught: Dashboard'])
    for (const link of links) {
      expect(link).toHaveAttribute('href', 'https://example.com/health')
      expect(link).toHaveAttribute('target', '_blank')
      expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    }
    // Still a value paired with its label.
    expect(screen.getAllByRole('definition').map((value) => value.textContent)).toEqual(['285', '69%'])
  })
})
