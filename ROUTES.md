# Manara LMS Front-end

Static front-end for the Manara learning platform, served with Express 5. No database and no API yet.

## Project Structure

```
├── index.js                   ← Express app entry point (logger, pages router, error handler)
├── routes/
│   └── pages.routes.js        ← Static HTML pages router (no auth middlewares)
└── pages/
    ├── home.html              ← Course catalogue
    ├── course.html            ← Course page (instructor, syllabus, skills, curriculum)
    ├── lesson.html            ← Lesson player
    ├── quiz.html              ← Quiz
    ├── quiz-result.html       ← Quiz result
    ├── my-learning.html       ← Enrollments and progress
    ├── certificate.html       ← Certificate
    ├── checkout.html          ← Enrollment and payment
    ├── teaching-dashboard.html← Instructor dashboard
    ├── course-builder.html    ← Course builder
    ├── quiz-builder.html      ← Quiz builder
    ├── design-system.html     ← Colors, type, components, ERD-to-screen map
    ├── login.html             ← Sign in
    ├── register.html          ← Create account (student or instructor)
    ├── forgot-password.html   ← Reset password
    ├── 404.html
    ├── css/                   ← app.css (design system), auth.css, fonts.css + fonts/
    └── js/
        ├── auth.js            ← Session + auth calls (demo mode or real API)
        ├── layout.js          ← Page guard + account menu in the header
        ├── login.js
        ├── register.js
        └── forgot-password.js
```

## Pages

| Route | Access |
| --- | --- |
| `/` (redirects to `/home.html`) | public |
| `/home.html`, `/course.html`, `/design-system.html` | public |
| `/login.html`, `/register.html`, `/forgot-password.html` | guests (signed-in users are sent on) |
| `/lesson.html`, `/quiz.html`, `/quiz-result.html`, `/my-learning.html`, `/certificate.html`, `/checkout.html` | signed in |
| `/teaching-dashboard.html`, `/course-builder.html`, `/quiz-builder.html` | instructor |

Signed-out visitors on a protected page go to `/login.html?next=<page>` and come back after signing in. Students who open an instructor page go to `/home.html`.

## API the pages expect

Everything below is JSON over the same origin, with cookies sent (`credentials: "include"`).
Errors: any non-2xx response with `{ "message": "..." }` (or `{ "error": "..." }`). Form pages show that message; elsewhere the error is thrown.

### Auth — `pages/js/auth.js`

| Method | Route | Body | Response |
| --- | --- | --- | --- |
| GET | `/auth/me` | — | `{ user }`, or `401` when nobody is signed in |
| POST | `/auth/login` | `{ email, password }` | `{ user }` and the session cookie |
| POST | `/auth/register` | `{ role, name, email, phone, password }` | `{ user }` and the session cookie |
| POST | `/auth/forgot` | `{ email }` | `204` |
| POST | `/auth/logout` | — | `204`, cookie cleared |
| GET | `/auth/google` | — | redirect into the Google OAuth flow (the "Continue with Google" button) |

- The session is an `HttpOnly` cookie. JavaScript never reads or writes it; the pages only call `/auth/me`.
- `role` is `student` or `instructor`. `user` is `{ id, role, name, email, phone? }`.

### Courses — `pages/js/store.js`

| Method | Route | Body | Response |
| --- | --- | --- | --- |
| GET | `/api/courses?status=&ownerId=&q=` | — | `Course[]` |
| GET | `/api/courses/:id` | — | `Course`, `404` when missing |
| POST | `/api/courses` | `Course` | `Course` with its `id` and `code` |
| PUT | `/api/courses/:id` | `Course` | `Course` |
| DELETE | `/api/courses/:id` | — | `204` |

`status` is `draft` or `published`. `ownerId` filters to one instructor. `q` is a free-text search over title, category, instructor, description, tags and skills.

### Enrollments

| Method | Route | Body | Response |
| --- | --- | --- | --- |
| GET | `/api/enrollments?userId=&courseIds=a,b&includePreview=true` | — | `Enrollment[]` |
| GET | `/api/enrollments/:userId/:courseId` | — | `Enrollment`, `404` when not enrolled |
| POST | `/api/enrollments` | `{ courseId, paid, preview }` | `Enrollment` |
| PATCH | `/api/enrollments/:userId/:courseId` | `{ lessonId, done }` | `Enrollment` (mark a lesson done or not) |
| PATCH | `/api/enrollments/:userId/:courseId` | `{ lastItem }` | `Enrollment` (remember where the student is) |
| PATCH | `/api/enrollments/:userId/:courseId` | `{ certAt: true }` | `{ certAt }` (issue the certificate) |

### Attempts

| Method | Route | Body | Response |
| --- | --- | --- | --- |
| GET | `/api/attempts?userId=&courseId=&quizId=` | — | `Attempt[]`, oldest first |
| GET | `/api/attempts/:id` | — | `Attempt`, `404` when missing |
| POST | `/api/attempts` | `Attempt` without `id`/`at` | `Attempt` with `id` and `at` |

### Saved courses, notes, payouts, stats

| Method | Route | Body | Response |
| --- | --- | --- | --- |
| GET | `/api/saved/:userId` | — | `string[]` of course ids |
| PUT | `/api/saved/:userId/:courseId` | — | `204` |
| DELETE | `/api/saved/:userId/:courseId` | — | `204` |
| GET | `/api/notes/:userId/:lessonId` | — | `{ text }` (`""` when there is no note) |
| PUT | `/api/notes/:userId/:lessonId` | `{ text }` | `204` |
| GET | `/api/payouts/:userId` | — | `{ method, value }`, `method` is `vodafone`, `instapay` or `bank` |
| PUT | `/api/payouts/:userId` | `{ method, value }` | `204` |
| GET | `/api/stats` | — | `{ courses, instructors, students, certificates }` |

The `:userId` in these paths is the id the page already has. The server can ignore it and use the session instead; it is there so an instructor dashboard can read other students' rows.

### Shapes

```
Course      { id, code, title, category, price, description, syllabus,
              skills[], tags[], coupon { code, percent },
              status: "draft" | "published", instructorId, instructorName,
              lessons[], quizzes[], cover: 1..6, createdAt, updatedAt }
Lesson      { id, title, minutes, videoUrl, content, transcript }
Quiz        { id, title, lessonId | null, passPct, timeLimit, attempts, questions[] }
Question    { id, text, options[4], correct: index | null, marks }
Enrollment  { id, userId, name, email, courseId, paid, preview,
              doneLessons[], lastItem, at, certAt | null }
Attempt     { id, userId, courseId, quizId, quizTitle, no, score, total, pct,
              passed, correctCount, seconds, at,
              rows: [{ qid, text, options[], chosen, correct, ok, marks }] }
```

`timeLimit` is in minutes (`0` means none), `attempts` is the number of tries allowed (`0` means unlimited), `passPct` is the pass mark as a percentage, `price` is in EGP (`0` is a free course).
