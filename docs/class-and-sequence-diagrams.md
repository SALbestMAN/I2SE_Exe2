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

