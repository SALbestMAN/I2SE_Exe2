# Main software components

The system has three layers: the pages, shared browser code, and Supabase. Only one file, the data layer, talks to the server. Every rule that must not be cheated runs inside the database, because a student can change anything that runs on their own phone, but not the database.
