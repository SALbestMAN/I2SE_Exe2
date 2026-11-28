# Testing strategy

We test hardest where cheating or a data leak could happen: the check-in rules and the access rules in the database. The look of the pages gets lighter testing. Every test belongs to one of the [software components](software-components.md) (C-1 to C-12) and to a [requirement](SRS.md).

**Last run, 26 Nov 2026: 62 tests, all passed.**

## Testing each component

| Component | How we test it | Tests | Result |
| --- | --- | --- | --- |
| C-1 Lecturer pages | Every page opens with no errors | TC-56 | Pass |
| C-2 Student pages | Every page opens with no errors and fits a phone. Voting and asking a question work | TC-56, TC-58, TC-59, TC-61 | Pass |
| C-3 `ui.js`, `i18n.js` | Every phrase has Hebrew and Arabic, and the page turns right to left | TC-55, TC-60 | Pass |
| C-4 `frames.js` | The projector code changes several times a second and decodes to a signed frame. Reading with a real camera is checked by hand | TC-57, TC-62 | Pass |
| C-5 `csv.js`, `export.js` | Moodle files in three languages, broken rows, duplicates, no ID numbers, and the export totals | TC-40 to TC-47, TC-54 | Pass |
| C-6 `ai.js` | Needs a real Gemini key, so we check it by hand | By hand | Works |
| C-7 `files.js`, `ink.js` | Slides and drawing, checked by hand | By hand | Works |
| C-8 Data layer | Reading frames, the check-in limits match the database, and the present/partial/absent rule | TC-48 to TC-53 | Pass |
| C-9 Supabase Auth | A student can't check in as someone else. Real Google sign-in is checked by hand | TC-38, TC-39 | Pass |
| C-10 Database | Check-in (genuine, fresh, real-time, Wi-Fi, distance), polls, questions, joining, requests, co-lecturers, and the access rules | TC-01 to TC-37 | Pass |
| C-11 Storage | Uploading and opening files, checked by hand | By hand | Works |
| C-12 Edge Function | A real Zoom recording, checked by hand | By hand | Works |

## Test levels

| Level | Tests | What runs | Tool |
| --- | --- | --- | --- |
| Database | 39 | Our real `supabase/schema.sql` on a fresh PostgreSQL, with small stand-ins for Supabase's sign-in and storage. Frames are signed exactly like the projector signs them, and the tests really wait, so freshness and speed are tested for real | PostgreSQL, `psql` |
| Unit | 16 | Our JavaScript in Node, with a fake Supabase and no network | Node.js test runner |
| End to end | 7 | A test browser opens the real pages on a laptop size and on a 390 px phone, with sample data instead of Supabase | Playwright, OpenCV |
| By hand | before each demo | Real phones, a real projector, real Google accounts and a real Gemini key | — |

**Checked by hand before each demo:**

- Signing in with Google as a lecturer and as a student.
- Checking in with a real phone from the projector.
- Showing slides, drawing on them, and following them on a phone.
- Summarizing a real Zoom recording, and reviewing one real homework.
- Sending a question with the phone offline, then reconnecting.

## Test data

All test data is made up. The database tests use these people, with invented `@uni.ac.il` emails:

- a lecturer;
- two students on the list;
- one student waiting to join;
- one outsider.

The browser tests use invented names and `@x.com` emails. We never use the real student list.

## When to start and when we're done

**Start:** the schema loads with no errors, and every page opens with no script errors.

**Done:** all of these are true:

- every automated test passes;
- every Must requirement has at least one passing test (see the traceability table in the [SRS](SRS.md#traceability));
- the checks by hand are done.

## Risks

| Risk | What we do |
| --- | --- |
| A test passes even when the code is wrong | We broke the code on purpose and made sure a test failed (below) |
| Real-time tests are slow | Each check-in test waits only about 1.4 s. The whole database suite takes about 25 s |
| Camera, Gemini and Google sign-in can't be automated | We check them by hand before each demo |

