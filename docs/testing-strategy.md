# Testing strategy

We test hardest where cheating or a data leak could happen: the check-in rules and the access rules in the database. The look of the pages gets lighter testing. Every test belongs to one of the [software components](software-components.md) (C-1 to C-13) and to a [requirement](SRS.md).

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
| C-13 Service worker | Only runs on the live HTTPS site. Checked by hand: a second visit opens pages from the copy, and a changed file shows up after one more visit | By hand | Works |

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
- Moving between pages on a slow connection (Chrome's "Slow 4G"): pages open from the kept copy, and the live room curtain shows its message and then lifts.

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

## All tests

| ID | What it checks | Component | Requirement | Level |
| --- | --- | --- | --- | --- |
| TC-01 | A genuine live scan is accepted | C-10 | REQ-06, UC-01 | Database |
| TC-02 | The attendance row is written | C-10 | REQ-06 | Database |
| TC-03 | A second submit in the same round says "already" | C-10 | REQ-06 | Database |
| TC-04 | Frames with a forged signature are rejected | C-10 | REQ-05, REQ-06, NFR-01 | Database |
| TC-05 | Frames out of order are rejected | C-10 | REQ-06 | Database |
| TC-06 | One frame (a photo of the code) is rejected | C-10 | REQ-06 | Database |
| TC-07 | Frames shown before the scan began (a recording) are rejected | C-10 | REQ-06 | Database |
| TC-08 | Frames faster than real time (a sped-up video) are rejected | C-10 | REQ-06 | Database |
| TC-09 | A student not on the list cannot start a scan | C-10 | REQ-06 | Database |
| TC-10 | A student whose join request is pending cannot start a scan | C-10 | REQ-03, REQ-06 | Database |
| TC-11 | Paused attendance rejects scans | C-10 | REQ-07, UC-03 | Database |
| TC-12 | First-round frames fail during the second check | C-10 | REQ-07 | Database |
| TC-13 | Second-round frames pass during the second check | C-10 | REQ-07 | Database |
| TC-14 | Same Wi-Fi and 20 m away passes | C-10 | REQ-06 | Database |
| TC-15 | Another network fails the Wi-Fi check | C-10 | REQ-06 | Database |
| TC-16 | 40 km away fails the distance check | C-10 | REQ-06 | Database |
| TC-17 | A listed student can vote | C-10 | REQ-10, UC-08 | Database |
| TC-18 | Changing a vote keeps one vote | C-10 | REQ-10 | Database |
| TC-19 | An outsider cannot vote | C-10 | REQ-10 | Database |
| TC-20 | An answer that does not exist is refused | C-10 | REQ-10 | Database |
| TC-21 | A question is posted | C-10 | REQ-11, UC-09 | Database |
| TC-22 | An anonymous asker's name never leaves the database | C-10 | REQ-11, NFR-02 | Database |
| TC-23 | A second message within 5 s is refused | C-10 | REQ-11 | Database |
| TC-24 | A listed student who enters the code is joined | C-10 | REQ-04, UC-05 | Database |
| TC-25 | A student not on the list becomes a join request | C-10 | REQ-04 | Database |
| TC-26 | A wrong code is refused | C-10 | REQ-04 | Database |
| TC-27 | A listed student can ask to be marked present | C-10 | REQ-09, UC-07 | Database |
| TC-28 | A student cannot approve a request | C-10 | REQ-09 | Database |
| TC-29 | The lecturer approves, and the student is marked present | C-10 | REQ-09 | Database |
| TC-30 | An online lecture has no Wi-Fi or location check | C-10 | REQ-02 | Database |
| TC-31 | An added lecturer counts as a lecturer of the course | C-10 | REQ-15, UC-02 | Database |
| TC-32 | ...but not as its owner | C-10 | REQ-15 | Database |
| TC-33 | A stranger cannot plan a lecture in the course | C-10 | REQ-02, NFR-01 | Database |
| TC-34 | A student cannot read the signing secrets | C-10 | NFR-01 | Database |
| TC-35 | A student sees only their own roster row | C-10 | NFR-01 | Database |
| TC-36 | A student sees only their own attendance | C-10 | NFR-01 | Database |
| TC-37 | A student cannot read the QR frames log | C-10 | NFR-01 | Database |
| TC-38 | A student starts a scan using another student's email... | C-9, C-10 | REQ-01, NFR-01 | Database |
| TC-39 | ...and is still recorded as herself | C-9, C-10 | REQ-01, NFR-01 | Database |
| TC-40 | CSV: quotes, commas and line breaks inside quotes, BOM, Windows line endings | C-5 | REQ-03, UC-04 | Unit |
| TC-41 | The Moodle export with Hebrew headers is recognised | C-5 | REQ-03 | Unit |
| TC-42 | English and Arabic headers are recognised | C-5 | REQ-03 | Unit |
| TC-43 | With no email header, the column of emails is found | C-5 | REQ-03 | Unit |
| TC-44 | Duplicates and students already listed are skipped; bad rows are reported | C-5 | REQ-03 | Unit |
| TC-45 | One full-name column is split into first and last name | C-5 | REQ-03 | Unit |
| TC-46 | No ID numbers are kept after an import | C-5 | NFR-02 | Unit |
| TC-47 | A Google Form hand-in list: link column, empty answers, pairs, latest answer | C-5 | REQ-14 | Unit |
| TC-48 | A valid frame is read correctly | C-8 | REQ-05 | Unit |
| TC-49 | Other QR codes are refused | C-8 | REQ-05 | Unit |
| TC-50 | The app's limits equal the database's limits | C-8 | REQ-06 | Unit |
| TC-51 | No record = Absent; one check without a second check = Present | C-8 | REQ-08 | Unit |
| TC-52 | After the second check: both = Present, one = Partial | C-8 | REQ-08 | Unit |
| TC-53 | While the second check is open, a first check still counts as Present | C-8 | REQ-07, REQ-08 | Unit |
| TC-54 | Export: percent with Partial = half, sorted by name, planned lectures skipped | C-5 | REQ-08, UC-06 | Unit |
| TC-55 | Every phrase has Hebrew and Arabic and no invented placeholder | C-3 | NFR-04 | Unit |
| TC-56 | All 16 main pages load with no script error | C-1, C-2 | NFR-03 | E2E |
| TC-57 | The projector code changes at least 4 times a second | C-4 | REQ-05, NFR-05 | E2E |
| TC-58 | A student votes in the live poll and sees the result | C-2 | REQ-10, UC-08 | E2E |
| TC-59 | A student sends an anonymous question and the box clears | C-2 | REQ-11, UC-09 | E2E |
| TC-60 | Hebrew and Arabic turn the page right-to-left and translate it | C-3 | NFR-04 | E2E |
| TC-61 | Student pages fit a 390 px phone with no sideways scroll | C-2 | NFR-03 | E2E |
| TC-62 | A screenshot of the projector decodes to a signed frame | C-4 | REQ-05 | E2E |

## Three tests in detail

**TC-07: a recording of the code is rejected**

- **Checks:** REQ-06, UC-01, component C-10.
- **Setup:** a live lecture with attendance open. Oliver is on the list.
- **Steps:** make 7 signed frames, timed now. Wait 1.4 seconds. Oliver starts a scan, then sends the 7 frames.
- **Expected:** the "code is live" check fails, because the frames were shown before the scan began. Nothing is written to attendance.
- **Result:** pass.

**TC-29: the lecturer approves a request**

- **Checks:** REQ-09, UC-07, component C-10.
- **Setup:** Oliver asked to be marked present (TC-27). Emma, a student, tried to approve it and was refused (TC-28).
- **Steps:** sign in as the lecturer and approve Oliver's request.
- **Expected:** Oliver has an attendance record for the lecture, marked as set by hand.
- **Result:** pass.

**TC-61: student pages fit a phone**

- **Checks:** NFR-03, component C-2.
- **Setup:** the site runs with sample data.
- **Steps:** open each of the 6 student pages at 390 × 844 px.
- **Expected:** no page is wider than the screen.
- **Result:** pass.

## Do the tests catch bugs?

We broke the code on purpose twice:

- the database accepted any scan speed;
- a first check counted as partial while the second check was still open.

TC-08 caught the first and TC-53 caught the second, and no other test failed.

## What testing taught us

- Starting a new lecture ends the course's previous live lecture. That's on purpose, but one test kept using the old lecture and failed until we noticed.
- In Hebrew and Arabic, a few phrases drop the number on purpose ("1 minute" is just "דקה"). So the translation test checks that no placeholder is made up, not that every one is kept.
- Our first traceability table showed four requirements with no test (REQ-02, REQ-04, REQ-09, REQ-15). We added TC-24 to TC-33 to cover them.

## How to run the tests

| Group | You need | Run |
| --- | --- | --- |
| Database (`tests/db/`) | PostgreSQL 14+ and `psql` | `tests/db/run.sh` |
| Unit (`tests/unit/`) | Node.js 18+ | `node --test tests/unit/unit.test.js` |
| End to end (`tests/e2e/`) | Node.js, Playwright, and Python with OpenCV | Start `tests/e2e/serve-test-site.sh`, then in a second terminal run `node --test --test-concurrency=1 tests/e2e/e2e.test.js` |

`tests/db/run.sh` deletes and recreates a database called `cp_test`, so run it only on a local test database. The output of the last run is in `tests/results/`.
