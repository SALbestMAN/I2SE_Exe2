# Class and sequence diagrams

This is the low-level design of the [components](software-components.md). The heart of it is the lecture (Session). It has a secret key that only lecturers of the course can read, and every scan, accepted check-in and blocked attempt belongs to it.

## Class diagram: the data (C-10)

Each box is a table in `supabase/schema.sql`. The lines that start with "+" are the database functions that change it. Homework, summaries and co-lecturers follow the same pattern; they're left out to keep the picture readable.

```mermaid
classDiagram
  class Course {
    code: join code
    name, lecturer_email
    schedule
    +join_course(code)
  }
  class RosterEntry {
    email
    name, group_no
    status: listed | joined | request
  }
  class Poll {
    question, options[]
    closes_at, closed
    +poll_state()
    +vote()
  }
  class Vote {
    poll_id, email
    choice
  }
  class Comment {
    text, anonymous, upvotes[]
    answered, hidden, reply
    +add_comment()
    +toggle_upvote()
  }
  class Session {
    short: id inside every frame
    checkin: open | paused | closed
    check_wifi, check_location
    recheck_started, window
    +start_session()
    +set_checkin()
    +end_session()
  }
  class SessionSecret {
    secret: 48 hex characters
    +sign_frame(secret, body)
  }
  class Scan {
    started_at: server time
    nonce, ping_ms
    +begin_scan()
    +scan_ping()
  }
  class Attendance {
    round, frames, code_age_ms
    network, distance, flags
  }
  class BlockedAttempt {
    round, reasons[]
    frames_seen, ping_ms
  }
  Course "1" *-- "*" RosterEntry
  Course "1" *-- "*" Poll
  Course "1" *-- "*" Comment
  Course "1" *-- "*" Session
  Poll "1" *-- "*" Vote
  Session "1" *-- "1" SessionSecret
  Session "1" *-- "*" Scan
  Session "1" *-- "*" Attendance
  Session "1" *-- "*" BlockedAttempt
```

## Class diagram: the browser code (C-1 to C-8)

The browser code isn't written as JavaScript classes. Each file is one object with public methods (the "module pattern"), so we draw each module as a class box. The component ID is next to each name.

```mermaid
classDiagram
  class API {
    <<module C-8>>
    frameKey()
    beginScan()
    submitScan()
    statusOf()
    vote()
    addComment()
    getRoster()
    listSessions()
  }
  class FRAMES {
    <<module C-4>>
    draw(canvas, raw)
    startCamera(video, onFrame)
  }
  class CSV {
    <<module C-5>>
    parse()
    guess()
    build()
    hwList()
  }
  class ATT {
    <<module C-5>>
    build()
    exportCSV()
    exportXLSX()
    exportFrames()
  }
  class AI {
    <<module C-6>>
    summarizeLink()
    summarizeMedia()
    summarizeTranscript()
    reviewSubmission()
    similarity()
    classInsights()
  }
  class I18N {
    <<module C-3>>
    translates each page
    right to left for he / ar
  }
  class Pages {
    <<HTML C-1, C-2>>
    6 student pages
    10 lecturer pages
  }
  Pages ..> API
  Pages ..> FRAMES : projector, scan
  Pages ..> CSV : student list, homework
  Pages ..> ATT : attendance sheet
  Pages ..> AI : summaries, homework
  Pages ..> I18N
  ATT ..> API : statusOf
```

## State diagram: attendance in a lecture

A lecture's attendance moves between these states. The lecturer's buttons cause most of the changes; the second check also opens and closes on its own timer.

```mermaid
stateDiagram-v2
  [*] --> Planned
  Planned --> Closed: start lecture
  Closed --> Open: Start attendance
  Open --> Paused: Pause
  Paused --> Open: Resume
  Open --> Closed: Stop
  Paused --> Closed: Stop
  Closed --> SecondCheck: second check starts
  SecondCheck --> Closed: its time runs out
  Closed --> Ended: End lecture
  Open --> Ended: End lecture
  Ended --> [*]
```

| State | What happens to a student's scan |
| --- | --- |
| Planned, Closed, Ended | Refused: "Attendance isn't open right now" or "This session has ended" |
| Paused | Refused: "Attendance is paused by the lecturer" |
| Open | Checked as the first round |
| SecondCheck | Checked as the second round. First-round frames are refused (TC-12, TC-13) |

## Sequence diagram: a student checks in (UC-01)

The laptop asks the database for the lecture's key once, then signs and draws the frames by itself, so the code keeps moving even on a slow network. The phone never sees the key. It only sends what it read, and the database signs each frame again to see if it matches.

```mermaid
sequenceDiagram
  participant P as Projector laptop (live.html)
  participant D as Database (Supabase)
  participant S as Student phone (scan.html)
  P->>D: frame_key(session)ش
  D-->>P: key, short id, server time
  loop every 200 ms
    P->>P: sign and draw the next frame
  end
  S->>D: begin_scan(session)
  D-->>S: scan id, start time saved
  S->>D: scan_ping x 3
  D-->>S: connection speed
  P--)S: the camera reads 6+ frames in about 1.5 s
  S->>D: submit_scan(frames, timing, location)
  Note over D: one call checks everything: on the list, genuine, in order, fresh, real-time speed, Wi-Fi, distance
  D->>D: save attendance, or a blocked attempt
  D-->>S: result and every check (ticks on the phone)
  P->>D: every 2 s: how many checked in
  D-->>P: the count on the projector goes up
```

## Sequence diagram: an AI summary from a Zoom link (UC-10)

If Zoom made a transcript, only the text goes to Gemini, which is much faster. If there's only video, the Edge Function copies it in pieces so no single call runs past the server's time limit. YouTube links skip the Edge Function because Gemini can open them directly.

```mermaid
sequenceDiagram
  participant DB as Database
  participant L as Lecturer browser (ai.js)
  participant E as Edge Function
  participant Z as Zoom / Drive
  participant G as Gemini (lecturer's key)
  L->>DB: create the summary row
  L->>E: inspect(link)
  E->>Z: open the share link
  Z-->>E: transcript or video
  alt Zoom made a transcript
    E-->>L: transcript text
    L->>G: summarize the text
  else video only
    E->>G: start an upload
    E-->>L: upload address, size
    loop until the whole file is copied
      L->>E: chunk(offset)
      E->>Z: read one piece
      E->>G: upload the piece
    end
    L->>G: summarize the file
  end
  G-->>L: the summary
  L->>DB: save it
  L->>DB: share it with the students
```

## Sequence diagram: a student answers a poll (UC-08)

```mermaid
sequenceDiagram
  actor St as Student
  participant C as Course page (phone)
  participant D as Database
  participant P as Projector
  St->>C: taps an answer
  C->>D: vote(poll, choice)
  Note over D: on the list? poll still open? does the answer exist?
  D-->>C: saved (a changed vote replaces the old one)
  C-->>St: shows the results
  P->>D: poll_state(course)
  D-->>P: updated counts on the projector
```

If the poll is closed, the student isn't on the list (TC-19), or the answer doesn't exist (TC-20), the database refuses the vote and the phone shows why.
