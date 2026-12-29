import { act, fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { caseStudies } from '../content/caseStudies'
import { experience } from '../content/experience'
import { hero, resultLine } from '../content/hero'
import { sections } from '../content/navigation'
import SongCard from './cases/SongCard'
import { cardPose } from './cases/cardPose'
import { jobLines, yearsOf } from './copy'
import CodeIntro from './intro/CodeIntro'
import TopBar from './nav/TopBar'
import OpenItem from './sections/OpenItem'
import SummaryList from './sections/SummaryList'
import SpringName from './sheet/SpringName'

describe('copy', () => {
  it('has one line for every role, with no figure the full entry doesn’t have', () => {
    expect(Object.keys(jobLines).sort()).toEqual(experience.map((entry) => entry.id).sort())
    for (const entry of experience) {
      const full = [entry.impact, ...entry.details].join(' ')
      for (const figure of jobLines[entry.id].match(/\d+/g) ?? []) expect(full).toContain(figure)
    }
  })

  it('shortens dates to years', () => {
    expect(yearsOf('Jan 2025 – Aug 2026')).toBe('2025 to 2026')
    expect(yearsOf('Jun 2022 – Nov 2022')).toBe('2022')
  })
})

describe('TopBar', () => {
  it('links every section and marks only the current one', () => {
    const { rerender } = render(<TopBar current="projects" onNavigate={vi.fn()} />)
    for (const { id, label } of sections) {
      const link = screen.getByRole('link', { name: label })
      expect(link).toHaveAttribute('href', `#${id}`)
      expect(link.hasAttribute('aria-current')).toBe(id === 'projects')
    }
    rerender(<TopBar current={null} onNavigate={vi.fn()} />)
    expect(document.querySelector('[aria-current]')).toBeNull()
  })
})

describe('OpenItem', () => {
  const props = { id: 'nudge', name: 'Nudge', line: 'One card.', onToggle: () => {} }

  it('opens from its "+" or a click anywhere on it, but not from its links', () => {
    const onToggle = vi.fn()
    render(
      <OpenItem {...props} open={false} onToggle={onToggle} link={<a href="#repo">Repo</a>}>
        Details
      </OpenItem>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Details: Nudge' }))
    expect(onToggle).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByText('One card.'))
    expect(onToggle).toHaveBeenCalledTimes(2)
    fireEvent.click(screen.getByRole('link', { name: 'Repo' }))
    expect(onToggle).toHaveBeenCalledTimes(2)
  })

  it('keeps its write-up out of the page until it’s open', () => {
    const { rerender } = render(
      <OpenItem {...props} open={false}>
        Write-up
      </OpenItem>,
    )
    expect(screen.getByText('Write-up')).not.toBeVisible()
    rerender(
      <OpenItem {...props} open>
        Write-up
      </OpenItem>,
    )
    expect(screen.getByText('Write-up')).toBeVisible()
  })
})

describe('SummaryList', () => {
  it('reports which row was picked', () => {
    const onPick = vi.fn()
    const rows = [
      { id: 'a', name: 'First', detail: '2024' },
      { id: 'b', name: 'Second', detail: '2025' },
    ]
    render(<SummaryList label="All" rows={rows} onPick={onPick} />)
    fireEvent.click(screen.getByRole('button', { name: /Second/ }))
    expect(onPick).toHaveBeenCalledWith(1)
  })
})

describe('SongCard', () => {
  const setup = (front: boolean) => {
    const onOpen = vi.fn()
    const onBringForward = vi.fn()
    render(<SongCard caseStudy={caseStudies[0]} front={front} onOpen={onOpen} onBringForward={onBringForward} />)
    return { card: screen.getByRole('button'), onOpen, onBringForward }
  }

  it('comes to the front from the side, and opens from the front', () => {
    const side = setup(false)
    fireEvent.click(side.card, { detail: 1 })
    expect(side.onBringForward).toHaveBeenCalledOnce()
    expect(side.onOpen).not.toHaveBeenCalled()
  })

  it('opens when it is the front one', () => {
    const front = setup(true)
    fireEvent.click(front.card, { detail: 1 })
    expect(front.onOpen).toHaveBeenCalledOnce()
  })

  it('opens from the keyboard wherever it is', () => {
    const side = setup(false)
    fireEvent.click(side.card, { detail: 0 })
    expect(side.onOpen).toHaveBeenCalledOnce()
  })
})

describe('cardPose', () => {
  it('faces the front card forward and mirrors the ones beside it', () => {
    expect(cardPose(0)).toMatchObject({ scale: 1, nearness: 1, opacity: 1 })
    expect(cardPose(1).shift).toBe(-cardPose(-1).shift)
    expect(cardPose(1).turn).toBe(-cardPose(-1).turn)
    expect(cardPose(2).layer).toBeLessThan(cardPose(1).layer)
  })
})

describe('CodeIntro', () => {
  it('plays the hero’s test run and then hands over, once', () => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] })
    const onDone = vi.fn()
    render(<CodeIntro onDone={onDone} />)
    act(() => vi.advanceTimersByTime(2200))
    for (const result of hero.run.results) {
      expect(screen.getByText((_, element) => element?.tagName === 'SPAN' && element.textContent === resultLine(result))).toBeInTheDocument()
    }
    expect(onDone).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(3000))
    expect(onDone).toHaveBeenCalledOnce()
    vi.useRealTimers()
  })

  it('is skipped by any key', () => {
    const onDone = vi.fn()
    render(<CodeIntro onDone={onDone} />)
    fireEvent.keyDown(window, { key: 'a' })
    expect(onDone).toHaveBeenCalledOnce()
  })
})

describe('SpringName', () => {
  it('reads as one name, however many letters it is drawn in', () => {
    render(<SpringName lines={['James', 'Usher']} />)
    expect(screen.getByText('James Usher')).toBeInTheDocument()
  })
})
