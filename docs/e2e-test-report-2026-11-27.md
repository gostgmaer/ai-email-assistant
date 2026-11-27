# End-to-end test report — 2026-11-27

Fresh start: all databases wiped (Postgres, Redis, Mongo, uploaded files) on 2026-11-11, then signed up with **Continue with Google** as the owner's Gmail, which connected the mailbox and the Google calendar. Tested in Chrome (headless, driven by Playwright) on desktop (1366×860) and phone (375×760) sizes, against the real mailbox.

The Claude Chrome extension was not connected, so the browser was signed in with a one-day test session for the same user; it was revoked at the end.

## Summary

| Area | Result |
|---|---|
| Every page loads (22 pages × desktop + phone) | Pass |
| Inbox tabs, groups, priority, search (incl. odd input) | Pass after fixes |
| Open email: notes, summary, AI reply, rewrite, snooze | Pass (summary had an intermittent AI timeout) |
| Attachments (10 files / 3 MB limits) | Pass after fix |
| Compose: errors, drafts, real send to own `+e2e` alias | Pass after fix |
| Ask: answers, no-answer, 500-char cap, 10/min limit | Pass after fix (message wording) |
| Documents: upload, unsupported type, empty file | Pass |
| Settings: all 11 mailbox panels, invites, calendars, profile, security | Pass |
| Wrong current password (throwaway local user) | Pass: clear message, stays signed in |
| Missing conversation / document links | Pass after fix |
| Meeting card / Propose times / Create event | **Not tested**: needs a meeting request from another person |
| Unsubscribe (real), Clean up newsletters (real) | **Not run**: the only "newsletters" were GitHub security alerts (see bug 4) |

API unit tests: 71 suites, 742 tests pass. Web: type check and lint clean.

## Bugs found and fixed

1. **Every server-side form error read "Bad Request Exception".** The API's global error handler sent `exception.message`, which for validation errors is the generic class text; the real reasons were dropped. It now sends the reasons, and the rate limit reads "Too many requests. Wait a minute and try again." (`apps/api/src/common/filters/all-exceptions.filter.ts`, new spec.)
2. **Compose accepted badly formed addresses** and then showed "Bad Request Exception". To, Cc and Bcc are now checked before sending, naming the bad entry: *"not-an-email" isn't a valid email address*. (`apps/web/lib/utils/recipients.ts`, compose page.)
3. **Mail under your own Gmail labels / Outlook folders was unreachable.** 17 synced conversations (labels "unused" and "Unwanted") appeared in no tab. The **Archive** tab now includes them. (`inbox.service.ts` + spec, Help 02 and 17.)
4. **GitHub security alerts were filed as Newsletters.** They carry mailing-list headers, so they were hidden from Ask and offered to **Clean up newsletters**. List mail from an alert/notification address (`notifications@`, `security-alerts@`) is now a Notification; real newsletters, including ones from `noreply@` or `updates@`, are unchanged, and marketing wording still wins. 26 stored messages (16 conversations) were re-labelled. (`bulk-mail.util.ts` + spec, Help 02.)
5. **More than 10 attachments were accepted** in the picker and only rejected on Send. The picker now refuses with "You can attach up to 10 files per message." (`AttachmentPicker.tsx`.)
6. **A missing conversation or document was a dead end**, especially on a phone ("Something went wrong / Thread not found", no way back), and the API was asked twice. It now says *This conversation isn't available* with **Back to inbox** (or **Back to documents**), and 4xx errors are no longer retried. (`EmptyState.tsx`, thread and document pages, `query-provider.tsx`, Help 17.)
7. **AI timeout text was technical**: "AI service timed out after 60s". Now: "The AI took too long to answer (over 60 seconds). Try again in a minute." Same for the unreachable case. (`ai-client.service.ts`.)
8. **Calendars page said meeting creation was "coming in a later phase"**, though it exists. Text updated.

All fixes were re-checked in the browser after rebuilding api, worker and web.

## Observations (not changed)

- **Summary timeout was intermittent.** The first **Summarize** timed out at 60 s just after startup, while the new mailbox was being processed; the same request then worked in 18.7 s, and a small one in 7 s. One Ask request also returned 504. Gemini latency under load, not a code fault, but worth watching.
- **No Archive / Delete / Mark unread buttons on an open email.** Only Snooze, Notes and Summarize. A missing feature, not a bug.
- **Mail you send to your own alias** is one Gmail conversation, filed under **Sent** as FYI, so it never reaches the AI. Meeting detection can only be tested with mail from another person.
- **Clearing your display name is allowed** (stored as "not set"). Restored to the original value after the test.
- **Spam emptied between runs**: Gmail no longer had the 2 spam messages; the app mirrored that.
- **Inviting an address with no account** gives a clear message: "No user with that email has an account here yet."
- The empty-file upload message starts with "File upload service error:"; readable, slightly technical.

## Test data left behind

- One email sent to the owner's own `+e2e` alias: subject *"E2E test: can we meet Tuesday afternoon?"*, in Gmail Sent/Inbox. Safe to delete.
- Notes, drafts, the test document and the throwaway user were deleted. The headless session was revoked.
