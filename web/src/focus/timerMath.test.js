import { describe, expect, it } from 'vitest'
import {
  createTimer,
  elapsedMs,
  isFinished,
  pause,
  progress,
  remainingMs,
  resume,
} from './timerMath.js'

const MINUTE = 60 * 1000
const START = 1_000_000

describe('focus timer maths', () => {
  it('counts down from the start time', () => {
    const timer = createTimer('focus', 25, '  Physics ', START)
    expect(timer.subject).toBe('Physics')
    expect(remainingMs(timer, START + 10 * MINUTE)).toBe(15 * MINUTE)
    expect(progress(timer, START + 10 * MINUTE)).toBeCloseTo(0.4)
  })

  it('stops counting while paused', () => {
    let timer = createTimer('focus', 25, '', START)
    timer = pause(timer, START + 5 * MINUTE)
    // 20 minutes pass while paused...
    expect(elapsedMs(timer, START + 25 * MINUTE)).toBe(5 * MINUTE)
    timer = resume(timer, START + 25 * MINUTE)
    // ...and don't count after resuming either
    expect(elapsedMs(timer, START + 26 * MINUTE)).toBe(6 * MINUTE)
  })

  it('never goes past the end or below zero', () => {
    const timer = createTimer('focus', 25, '', START)
    expect(remainingMs(timer, START + 90 * MINUTE)).toBe(0)
    expect(isFinished(timer, START + 90 * MINUTE)).toBe(true)
    expect(elapsedMs(timer, START - MINUTE)).toBe(0)
  })

  it('ignores pausing twice or resuming when not paused', () => {
    const timer = createTimer('focus', 25, '', START)
    const paused = pause(timer, START + MINUTE)
    expect(pause(paused, START + 2 * MINUTE)).toBe(paused)
    expect(resume(timer, START + MINUTE)).toBe(timer)
  })
})
