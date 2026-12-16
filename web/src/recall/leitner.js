import { addDays, localDateString, startOfDay } from '../lib/dates.js'

// Spaced repetition with Leitner boxes.
//
// Every card lives in a box from 1 to 5. Remember it and it moves up a box;
// forget it and it goes back to box 1. Cards in higher boxes wait longer
// before they come back, so you spend your time on the cards you find hard.
//
// Days a card waits after landing in each box (index = box number)
export const WAIT_DAYS = [null, 0, 1, 3, 7, 14]
export const TOP_BOX = 5

// The card's new box and due date ("YYYY-MM-DD") after an answer
export function nextSchedule(box, remembered, today = new Date()) {
  const newBox = remembered ? Math.min(box + 1, TOP_BOX) : 1
  const dueDate = localDateString(addDays(startOfDay(today), WAIT_DAYS[newBox]))
  return { box: newBox, dueDate }
}

// "YYYY-MM-DD" strings compare correctly as text
export function isDue(card, today = localDateString()) {
  return card.due_date <= today
}

export function dueCards(cards, today = localDateString()) {
  return cards.filter((card) => isDue(card, today))
}

// Study order: hardest cards (lowest box) first, oldest first within a box
export function studyOrder(cards) {
  return [...cards].sort((a, b) => a.box - b.box || a.created_at.localeCompare(b.created_at))
}
