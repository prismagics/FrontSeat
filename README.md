# FrontSeat

A small, no-build GitHub Pages site for reserving the front seat on a future drive.

## Run locally

Open `index.html` in a browser, or serve this folder with any static file server.

The form defaults to today, accepts a future departure date and 24-hour start/end window, validates that the end is later than the start, and blocks overlapping reservations.

## Email connection

The browser-only version stores reservations in `localStorage` and cannot send email by itself. To make the notification real, deploy a small backend endpoint and set `RESERVATION_ENDPOINT` in `script.js`. The endpoint should accept `{ date, start, end }`, reject overlaps server-side, persist the reservation, and send a notification to `[private notification email]`.

The overlap check is also implemented in the browser for immediate feedback, but the backend must be the final source of truth for a deployed site.
