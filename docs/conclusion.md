# Conclusion

## What we built

The Lecture App is a working website for live lectures. It runs on GitHub Pages and Supabase and costs nothing to run. It has 6 student pages and 10 lecturer pages, in English, Hebrew and Arabic.

- **Attendance.** A student checks in by filming the projector for about 2 seconds. The code changes 5 times a second and every frame is signed. The database rejects a photo, a recording, a sped-up video, forged frames, a scan from another network, and a scan from far away.
- **During the lecture.** Live polls, anonymous questions with upvotes, and slides or a whiteboard that students follow on their phones.
- **After the lecture.** An attendance sheet with Excel export, AI summaries of the recording, and AI homework reviews against the assignment's own requirements.

## Results

| What we promised in the [SoW](SoW.md) | Result |
| --- | --- |
| Check-in in under 5 seconds | Done: about 2 seconds of scanning |
| Can't be faked from outside the room | Done: photos, recordings, sped-up video and forged frames are all rejected (TC-04 to TC-08) |
| Attendance sheet with export | Done: CSV and Excel |
| Polls, questions, slides | Done |
| AI summaries and homework review | Done, with each lecturer's own Gemini key |
| Works on a phone | Done: every student page fits a 390 px screen (TC-61) |
| Free to run | Done: free plans only |
| Tests | 62 automated tests, all pass. The camera, Google sign-in and the AI are checked by hand |

All 15 requirements in the [SRS](SRS.md) are built. 13 of them have automated tests. Slides and AI summaries are checked by hand, and so is most of the AI review.

## What we learned

- **Put the rules where they can't be changed.** A student can change anything that runs on their own phone, but not the database. Running every check in the database kept the system safe, and it also made the checks easy to test.
- **Test that the tests work.** We broke the code on purpose, and the tests caught it. That gave us confidence in the results.

