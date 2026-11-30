# Main software components

The system has three layers: the pages, shared browser code, and Supabase. Only one file, the data layer, talks to the server. Every rule that must not be cheated runs inside the database, because a student can change anything that runs on their own phone, but not the database.

## Who talks to the system

| Who or what | How |
| --- | --- |
| Lecturer | A laptop browser, usually on the projector |
| Student | A phone browser (camera and location) |
| Google | Sign-in, and the Gemini AI |
| Zoom, Google Drive, YouTube | Where lecture recordings come from |
| Moodle | Only an exported student list. We never write back to it |

## Main parts

```mermaid
flowchart TB
  subgraph Browser
    LP["C-1 Lecturer pages"]
    SP["C-2 Student pages"]
    UI["C-3 ui.js, i18n.js, motion.js, curtain.js<br/>page parts, translation, motion"]
    FR["C-4 frames.js<br/>draws and reads the QR"]
    CSV["C-5 csv.js, export.js<br/>student lists, Excel"]
    AI["C-6 ai.js<br/>Gemini, GitHub, copy check"]
    FI["C-7 files.js, ink.js<br/>slides and drawing"]
    API["C-8 api-supabase.js<br/>the data layer"]
    SW["C-13 service-worker.js<br/>quick page changes"]
  end
  subgraph Supabase
    AU["C-9 Auth (Google)"]
    DB[("C-10 PostgreSQL<br/>tables, rules, checks")]
    ST["C-11 Storage<br/>slides, homework, files"]
    EF["C-12 Edge Function<br/>fetch-recording"]
  end
  G["Gemini"]
  LP & SP --> UI & FR & CSV & AI & FI & API
  UI --> SW
  API --> AU & DB & ST
  AI --> G
  AI --> EF --> G
```

Each component has an ID. The [requirements](SRS.md) and the [testing strategy](testing-strategy.md) use these IDs.

| ID | Component | What it does | Requirements |
| --- | --- | --- | --- |
| C-1 | Lecturer pages (10) | Courses, the live room on the projector, students, attendance, summaries, homework, inbox, requests | REQ-02, 03, 05, 07, 08, 12–15 |
| C-2 | Student pages (6) | Home, check-in, course, homework, attendance, my questions | REQ-04, 06, 09–11 |
| C-3 | `ui.js`, `i18n.js`, `motion.js`, `curtain.js`, `shelf.js` | The shared left column, dialogs and messages, translation to Hebrew and Arabic, the bookshelf, the pencil and highlighter pointer, smooth page changes, and the blue curtain with a short loading message on the way into and out of the live room | NFR-03, NFR-04, NFR-08 |
| C-4 | `frames.js` | Draws the signed QR code 5 times a second, and reads it from the camera | REQ-05, REQ-06 |
| C-5 | `csv.js`, `export.js` | Reads student lists, and exports attendance to CSV and Excel | REQ-03, REQ-08 |
| C-6 | `ai.js` | Calls Gemini for summaries and reviews, reads GitHub repositories, finds copied code | REQ-13, REQ-14 |
| C-7 | `files.js`, `ink.js` | Turns PDFs and pictures into slides, and handles drawing on slides and the whiteboard | REQ-12 |
| C-8 | `api-supabase.js` (data layer) | The only code that talks to the server. The tests swap in a copy with sample data | all |
| C-9 | Supabase Auth | Google sign-in. Every database rule uses the signed-in email | REQ-01, NFR-01 |
| C-10 | Database (`schema.sql`) | Tables, access rules, and the functions that run every check, above all `submit_scan` | REQ-02, 04, 06, 07, 09–11, 15, NFR-01, NFR-02 |
| C-11 | Storage | Three private folders: slides, homework files, kept materials | REQ-12, REQ-14 |
| C-12 | Edge Function `fetch-recording` | Opens Zoom and Drive recordings and copies them to Gemini in pieces | REQ-13 |
| C-13 | `service-worker.js` | Keeps a copy of the pages, styles and scripts in the browser, so the next page opens at once, even on slow internet. It refreshes them quietly in the background. It never keeps account data or anything from Supabase | NFR-08 |

## How the parts talk

| From | To | How |
| --- | --- | --- |
| Pages (C-1, C-2) | Shared code (C-3 to C-8) | Plain JavaScript calls, like `API.submitScan(...)` or `FRAMES.draw(...)` |
| Data layer (C-8) | Database (C-10) | The Supabase client over HTTPS: reading and writing tables, and calling database functions (RPC) |
| Data layer (C-8) | Storage (C-11) | Upload, temporary links, delete |
| `ai.js` (C-6) | Gemini | HTTPS with the lecturer's own key, straight from their browser |
| `ai.js` (C-6) | Edge Function (C-12) | `inspect` and `chunk` calls for Zoom and Drive links |
| Projector | Phone | Only light: the camera reads the code on the screen |
| `ui.js` (C-3) | Service worker (C-13) | Registers it on the live site (HTTPS only), then asks it to fetch the other pages in the background |

## Where it runs

```mermaid
flowchart LR
  subgraph Phone["Student's phone"]
    SB["Browser"]
  end
  subgraph Laptop["Lecturer's laptop + projector"]
    LB["Browser"]
  end
  subgraph GH["GitHub Pages"]
    STF["HTML, CSS, JS files"]
  end
  subgraph SUPA["Supabase"]
    AU2["Auth"]
    DB2[("PostgreSQL")]
    SS2["Storage"]
    EF2["Edge Function"]
  end
  G2["Google: sign-in + Gemini"]
  SB -- "loads the site" --> STF
  LB -- "loads the site" --> STF
  SB -- "HTTPS" --> SUPA
  LB -- "HTTPS" --> SUPA
  LB -- "Gemini, own key" --> G2
  AU2 --> G2
  EF2 --> G2
```

## Why we built it this way

| Choice | Instead of | Why |
| --- | --- | --- |
| Static site plus Supabase | Our own server | Nothing to run or pay for. Sign-in, database and storage come ready and secure |
| Every check inside the database | Checking in the browser | The phone can change its own code. It can't change the database |
| A signed code that changes 5 times a second | A fixed QR, or one that changes every 30 seconds | A photo or a forwarded screenshot works from home. Frames that are only valid for about 3 seconds, filmed live, don't |
| The projector signs its own frames | Asking the server for every frame | The code keeps moving even on weak classroom Wi-Fi. Only lecturers can read the key |
| Plain HTML and JavaScript | React with a build step | Easy to read, host and hand over |
| Each lecturer's own Gemini key | One shared key on a server | No cost to us, and no AI server to protect |
| A service worker that keeps only the page files | No offline copy, or a full offline app | Page changes are quick on slow classroom Wi-Fi, but attendance, questions and other data always come fresh from the database |
