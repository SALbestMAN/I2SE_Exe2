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

