// Add your deployed backend endpoint here when you connect email/database storage.
const RESERVATION_ENDPOINT = 'https://script.google.com/macros/s/AKfycbwJ0lh7pSbiHtE_hsHOllRBRkZ375inOgUXlnguLy91BwMJLkPYek5Wp4Ufk7SefqBn2g/exec';
const STORAGE_KEY = 'frontseat-reservations-v2';

const form = document.querySelector('#reservation-form');
const confirmation = document.querySelector('#confirmation');
const confirmationCopy = document.querySelector('#confirmation-copy');
const dateInput = document.querySelector('#departure-date');
const startInput = document.querySelector('#start-time');
const endInput = document.querySelector('#end-time');
const validation = document.querySelector('#validation');
const message = document.querySelector('#form-message');
const newReservation = document.querySelector('#new-reservation');

const pad = number => String(number).padStart(2, '0');
const today = new Date();
dateInput.value = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
dateInput.min = dateInput.value;

function currentTimeRoundedUp() {
  const now = new Date();
  return Math.min(now.getHours() * 60 + now.getMinutes() + 1, 23 * 60 + 59);
}

const initialStart = currentTimeRoundedUp();
function setTime(input, totalMinutes) {
  const safeMinutes = Math.min(totalMinutes, 23 * 60 + 59);
  input.value = `${pad(Math.floor(safeMinutes / 60))}:${pad(safeMinutes % 60)}`;
}
setTime(startInput, initialStart);
setTime(endInput, initialStart + 20);

function getReservations() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
  catch { return []; }
}

function toMinutes(time) { const [hours, minutes] = time.split(':').map(Number); return hours * 60 + minutes; }
function overlaps(candidate, existing) { return candidate.date === existing.date && toMinutes(candidate.start) < toMinutes(existing.end) && toMinutes(candidate.end) > toMinutes(existing.start); }
function formatDate(date) { return new Date(`${date}T00:00:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' }); }

let endWasChanged = false;
startInput.addEventListener('input', () => { if (!endWasChanged) setTime(endInput, toMinutes(startInput.value) + 20); });
endInput.addEventListener('input', () => { endWasChanged = true; });

form.addEventListener('submit', async event => {
  event.preventDefault();
  validation.textContent = '';
  message.textContent = '';
  const reservation = { date: dateInput.value, start: startInput.value, end: endInput.value };

  if (reservation.date < dateInput.min) { validation.textContent = 'Choose today or a future date.'; return; }
  const now = new Date();
  const currentMinute = now.getHours() * 60 + now.getMinutes() + (now.getSeconds() > 0 ? 1 : 0);
  const minimumStart = currentMinute + 7;
  if (reservation.date === dateInput.min && toMinutes(reservation.start) < minimumStart) { validation.textContent = 'Reservations must be made at least 7 minutes in advance.'; return; }
  if (toMinutes(reservation.start) >= toMinutes(reservation.end)) { validation.textContent = 'End time must be later than start time.'; return; }
  if (getReservations().some(existing => overlaps(reservation, existing))) { validation.textContent = 'That window is already reserved. Choose another time.'; return; }

  if (RESERVATION_ENDPOINT) {
    message.textContent = 'Saving reservation…';
    try {
      const response = await fetch(`${RESERVATION_ENDPOINT}?${new URLSearchParams(reservation)}`, { method: 'GET' });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Reservation failed');
    } catch (error) {
      message.textContent = error.message === 'Reservation failed' ? 'That reservation could not be saved.' : 'The reservation could not be saved. Try again.';
      return;
    }
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify([...getReservations(), { ...reservation, createdAt: Date.now() }]));

  form.hidden = true;
  confirmation.hidden = false;
  confirmationCopy.textContent = `${formatDate(reservation.date)} · ${reservation.start}–${reservation.end}`;
});

newReservation.addEventListener('click', () => {
  form.reset();
  dateInput.value = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
  setTime(startInput, currentTimeRoundedUp());
  endWasChanged = false;
  setTime(endInput, currentTimeRoundedUp() + 20);
  validation.textContent = '';
  confirmation.hidden = true;
  form.hidden = false;
  startInput.focus();
});
