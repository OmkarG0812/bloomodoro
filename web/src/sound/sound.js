// Bloomodoro's sound effects, made in code with the Web Audio API.
// There are no audio files: every sound is a few short notes. Each note is a
// sine wave that fades in fast and dies away slowly, which sounds like a
// soft little bell.

const STORAGE_KEY = 'bloomodoro.sound'
const listeners = new Set()

let context = null
let volume = null // one volume knob that every note goes through

function audio() {
  if (!context) {
    const AudioContext = window.AudioContext || window.webkitAudioContext
    if (!AudioContext) return null
    context = new AudioContext()
    volume = context.createGain()
    volume.gain.value = 0.7
    volume.connect(context.destination)
  }
  if (context.state === 'suspended') context.resume()
  return context
}

// Browsers only allow sound after the student has clicked or typed. Waking
// the audio up on their first click means a sound that plays later on its
// own (the chime when a session ends) is allowed too.
if (typeof window !== 'undefined') {
  const wake = () => isSoundOn() && audio()
  window.addEventListener('pointerdown', wake, { capture: true })
  window.addEventListener('keydown', wake, { capture: true })
}

// ---------- Sound on / off (remembered in this browser) ----------

export function isSoundOn() {
  try {
    return localStorage.getItem(STORAGE_KEY) !== 'off'
  } catch {
    return true // storage can be blocked, e.g. in some private windows
  }
}

export function setSoundOn(on) {
  try {
    localStorage.setItem(STORAGE_KEY, on ? 'on' : 'off')
  } catch {
    // Can't remember it, but it still works until the page is closed
  }
  listeners.forEach((listener) => listener())
}

// Lets React components re-draw when the setting changes (see useSoundOn.js)
export function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

// ---------- Notes ----------

// Note frequencies in hertz. Most sounds use the C major pentatonic scale
// (C D E G A), where any notes sound nice together.
const C4 = 261.63
const E4 = 329.63
const G4 = 392
const A4 = 440
const C5 = 523.25
const E5 = 659.25
const G5 = 783.99
const A5 = 880
const C6 = 1046.5
const E6 = 1318.51
const G6 = 1567.98

// One note. `at` is how many seconds from now it starts; `slideTo` bends the
// pitch towards another frequency, which makes "pop" and "boop" sounds.
function note(frequency, { at = 0, length = 0.35, loudness = 0.18, wave = 'sine', slideTo } = {}) {
  const ctx = audio()
  if (!ctx) return
  const start = ctx.currentTime + at
  const oscillator = ctx.createOscillator()
  const envelope = ctx.createGain()

  oscillator.type = wave
  oscillator.frequency.setValueAtTime(frequency, start)
  if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, start + length * 0.6)

  // Fade in over 12 ms (no click), then die away like a struck bell
  envelope.gain.setValueAtTime(0.0001, start)
  envelope.gain.exponentialRampToValueAtTime(loudness, start + 0.012)
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + length)

  oscillator.connect(envelope)
  envelope.connect(volume)
  oscillator.start(start)
  oscillator.stop(start + length + 0.05)
}

// A bell: the note plus a quiet, shorter one an octave up for shimmer
function bell(frequency, options = {}) {
  const { loudness = 0.18, length = 0.35 } = options
  note(frequency, options)
  note(frequency * 2, { ...options, loudness: loudness * 0.25, length: length * 0.6 })
}

// Plays notes one after another, `gap` seconds apart
function melody(frequencies, gap, options) {
  frequencies.forEach((frequency, index) => bell(frequency, { ...options, at: index * gap }))
}

// A soft "shh" of noise, like leaves rustling. Random numbers are white
// noise; the filter keeps only the frequencies around `pitch`.
function hush({ at = 0, length = 0.3, loudness = 0.1, pitch = 2500 } = {}) {
  const ctx = audio()
  if (!ctx) return
  const start = ctx.currentTime + at
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate)
  const samples = buffer.getChannelData(0)
  for (let i = 0; i < samples.length; i += 1) samples[i] = Math.random() * 2 - 1

  const source = ctx.createBufferSource()
  source.buffer = buffer
  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = pitch
  filter.Q.value = 0.9
  const envelope = ctx.createGain()
  envelope.gain.setValueAtTime(0.0001, start)
  envelope.gain.exponentialRampToValueAtTime(loudness, start + length * 0.3)
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + length)

  source.connect(filter)
  filter.connect(envelope)
  envelope.connect(volume)
  source.start(start)
  source.stop(start + length + 0.05)
}

const SOUNDS = {
  // Focus timer
  start: () => melody([E5, G5], 0.12, { length: 0.45, loudness: 0.16 }),
  pause: () => note(A4, { length: 0.18, loudness: 0.12 }),
  resume: () => melody([A4, C5], 0.08, { length: 0.22, loudness: 0.12 }),
  finish: () => melody([C5, E5, G5, C6], 0.18, { length: 1.4, loudness: 0.16 }),
  breakOver: () => melody([G5, E5, C5], 0.22, { length: 1.2, loudness: 0.14 }),
  plant: () => {
    note(G4, { length: 0.3, slideTo: C5, loudness: 0.2 })
    bell(C6, { at: 0.22, length: 0.5, loudness: 0.14 })
  },
  reward: () => melody([G5, A5, C6, E6, G6], 0.08, { length: 0.6, loudness: 0.12 }),

  // The garden island: picking things up, putting them down, and tapping them
  lift: () => note(480, { length: 0.14, slideTo: 820, loudness: 0.12, wave: 'triangle' }),
  drop: () => {
    note(300, { length: 0.2, slideTo: 150, loudness: 0.2 })
    bell(G5, { at: 0.06, length: 0.35, loudness: 0.08 })
  },
  swap: () => {
    note(520, { length: 0.12, slideTo: 860, loudness: 0.12 })
    note(860, { at: 0.12, length: 0.14, slideTo: 520, loudness: 0.12 })
  },
  rustle: () => {
    hush({ length: 0.35, loudness: 0.1, pitch: 3200 })
    bell(E6, { at: 0.05, length: 0.4, loudness: 0.05 })
  },
  hoot: () => {
    note(392, { length: 0.3, slideTo: 360, loudness: 0.16 })
    note(392, { at: 0.34, length: 0.45, slideTo: 350, loudness: 0.14 })
  },
  bloop: () => {
    note(320, { length: 0.14, slideTo: 900, loudness: 0.15 })
    note(520, { at: 0.13, length: 0.12, slideTo: 1100, loudness: 0.07 })
  },
  boing: () => note(220, { length: 0.3, slideTo: 660, loudness: 0.13, wave: 'triangle' }),
  chime: () => melody([E6, G6, C6, A5, E6], 0.14, { length: 1.6, loudness: 0.06 }),
  whee: () => melody([G5, C6, E6], 0.09, { length: 0.4, loudness: 0.09 }),
  knock: () => {
    note(210, { length: 0.08, loudness: 0.2, wave: 'triangle' })
    note(210, { at: 0.12, length: 0.08, loudness: 0.16, wave: 'triangle' })
  },
  ting: () => bell(A5, { length: 0.6, loudness: 0.1 }),
  lantern: () => melody([E5, A5], 0.1, { length: 0.9, loudness: 0.09 }),

  // Tasks
  pop: () => note(600, { length: 0.12, slideTo: 950, loudness: 0.15 }),
  taskDone: () => melody([C6, E6], 0.07, { length: 0.35, loudness: 0.13 }),
  untick: () => note(E5, { length: 0.15, slideTo: C5, loudness: 0.1 }),

  // Flashcards
  flip: () => note(900, { length: 0.07, slideTo: 1300, loudness: 0.08, wave: 'triangle' }),
  remembered: () => melody([E5, A5], 0.08, { length: 0.35, loudness: 0.13 }),
  notYet: () => note(A4, { length: 0.25, slideTo: G4, loudness: 0.1, wave: 'triangle' }),

  // Games
  match: () => melody([E6, G6], 0.06, { length: 0.4, loudness: 0.11 }),
  miss: () => note(E4, { length: 0.25, slideTo: C4, loudness: 0.12, wave: 'triangle' }),
  win: () => melody([C5, E5, G5, C6, E6], 0.1, { length: 0.8, loudness: 0.13 }),
}

// Plays one of the sounds above by name, e.g. play('taskDone')
export function play(name) {
  if (!isSoundOn() || typeof window === 'undefined') return
  try {
    SOUNDS[name]?.()
  } catch {
    // A sound failing should never break the page
  }
}

// The four blossoms in Sakuroo Says each sing their own note
export const BLOSSOM_NOTES = [C5, E5, G5, C6]

export function playNote(frequency, length = 0.45) {
  if (!isSoundOn() || typeof window === 'undefined') return
  try {
    bell(frequency, { length, loudness: 0.17 })
  } catch {
    // ignore, as above
  }
}
