# Manara LMS — front end

Front end for the Manara learning platform: course catalogue, course page, lesson player, graded quizzes, certificate, checkout, and the instructor side (teaching dashboard, course builder, quiz builder), plus sign in, create account and reset password. Plain HTML, CSS and JavaScript pages served by a small Express app.

This repo is the front end only. It has no database, no mock accounts and no browser storage: every screen reads and writes through the REST API listed in ROUTES.md, and the session is a cookie the server sets. Until that API exists the app stops at the login screen, which is the point.

The screens follow the LMS ERD: Instructor, Course, Syllabus, Tag, Lesson, Quiz, Question, Student, Enrollment, Certificate, Skill.

## Requirements

- Node.js 20 or newer

## Setup

1. Install dependencies:

   ```sh
   npm install
   ```

2. Start the server:

   ```sh
   npm run dev
   ```

Open `http://localhost:3000`.

## Useful commands

- `npm run dev` — run the server with `node --watch`
- `node index.js` — run the server once

## Nothing is stored in the browser

- No `localStorage`, no `sessionStorage`, no `IndexedDB`, no cookies written by JavaScript, no service worker. You can check it yourself: open DevTools → Application, use the app, and Local Storage, Session Storage and Cookies stay empty.
- The signed-in user is read from the server on every page load with `GET /auth/me`. The session cookie is `HttpOnly`, so JavaScript never reads it and never writes it.
- A page that needs a user redirects to `/login.html?next=<page>` when `/auth/me` says nobody is signed in. A student who opens an instructor page goes to `/home.html`.
- Page state that a screen keeps while you use it (an attempt in progress, the builder draft, the language, a toast) lives in memory and is gone when you leave the page.

## How the front end talks to the API

- `pages/js/api.js` — one `fetch` wrapper: same-origin `API_URL`, `credentials: "include"` so the session cookie travels, JSON in and out, errors thrown as `Error` with `.status`.
- `pages/js/auth.js` — `loadSession`, `login`, `register`, `forgotPassword`, `logout`.
- `pages/js/store.js` — every course, enrollment, attempt, note, saved-course, payout and platform-stats call. The function names and return shapes are what the pages already use, so implementing the server is the only work left.
- `pages/js/layout.js` — the page guard, the header and footer, the language switch and the chatbot.

ROUTES.md lists every endpoint with its method, path, request body and response shape.

## Language and chatbot

- The AR/EN button in the header switches the whole UI. Arabic is right to left. The choice lives in memory for the open page and the page is redrawn in place, so nothing is saved and every page starts in English. Strings live in `pages/js/i18n-ar.js`, keyed by the English text. Text typed by users (course titles, names) is not translated.
- The chat assistant is the round button at the bottom corner of every page. It is front end only (`pages/js/chatbot.js`) with canned replies in English and Arabic, and its conversation is kept in memory.

## Layout

The layout is made for desktop (about 1280px and wider). Fonts (Inter, Instrument Serif, JetBrains Mono) are bundled in `pages/css/fonts`.
