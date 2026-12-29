import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import CueButton from './CueButton'
import Knob from './Knob'
import VolumeSlider from './VolumeSlider'

afterEach(() => vi.useRealTimers())

describe('Knob', () => {
  it('starts in the middle, turns with the arrow keys and centres on a double click', () => {
    const onChange = vi.fn()
    render(<Knob label="Channel 1 high" onChange={onChange} />)
    const knob = screen.getByRole('slider', { name: 'Channel 1 high' })
    expect(knob).toHaveAttribute('aria-valuenow', '50')

    fireEvent.keyDown(knob, { key: 'ArrowUp' })
    expect(knob).toHaveAttribute('aria-valuenow', '55')
    fireEvent.keyDown(knob, { key: 'End' })
    expect(onChange).toHaveBeenLastCalledWith(1)
    fireEvent.doubleClick(knob)
    expect(knob).toHaveAttribute('aria-valuenow', '50')
  })
})

describe('VolumeSlider', () => {
  it('starts at zero and never goes below it', () => {
    const onChange = vi.fn()
    render(<VolumeSlider label="Volume 1" onChange={onChange} />)
    const slider = screen.getByRole('slider', { name: 'Volume 1' })
    expect(slider).toHaveAttribute('aria-valuenow', '0')
    fireEvent.keyDown(slider, { key: 'ArrowDown' })
    expect(onChange).toHaveBeenLastCalledWith(0)
    fireEvent.keyDown(slider, { key: 'PageUp' })
    expect(slider).toHaveAttribute('aria-valuenow', '20')
  })
})

describe('CueButton', () => {
  it('lights up while pressed, and long enough to be seen on a quick tap', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
    render(<CueButton label="Cue 1" />)
    const button = screen.getByRole('button', { name: 'Cue 1' })
    fireEvent.pointerDown(button)
    fireEvent.pointerUp(button)
    expect(button).toHaveAttribute('data-down')
    act(() => vi.advanceTimersByTime(200))
    expect(button).not.toHaveAttribute('data-down')
  })
})
