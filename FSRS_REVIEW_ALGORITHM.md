# Everyword — algorithm for "Повторить сегодня"

## Eligibility

1. Only active cards with `fsrs.due` on/before today's browser-local date and a recorded `fsrs.last_review`.
2. Exclude cards already scheduled today (using `lastScheduledStudyDay` or the local date of `fsrs.last_review`).
3. **Never** inject cards just because they are new, have ever been difficult, were studied 1/2/4/7 days ago, or belong to a random set of older words. These are separate voluntary practice modes.

## Priority

4. Call the pinned `ts-fsrs@5.4.2` method `get_retrievability(card, now, false)` to estimate each eligible card's current probability of recall, using the stored FSRS memory state (`stability`, `difficulty`, review time).
5. **Ascending retrievability**: the smallest predicted chance of recalling a card goes first. If model estimates are unavailable, rank by relative lateness and use FSRS difficulty and due dates only as tie-breakers. A due lesson cannot start before the FSRS library loads.
6. Each session contains at most 30 distinct words. Completing a session removes them from today's compulsory queue and reveals the next 30 highest-risk due words.

## Scheduling

7. Within a lesson, the card is checked in both RU→EN and EN→RU directions. A failed first attempt in either direction yields **FSRS Again**; two successful first attempts yield **FSRS Good**. Repeat missed items inside the lesson until three successful recalls in the missed direction. Do not treat these immediate attempts as additional FSRS scheduled reviews.
8. Only the **first scheduled practice per word per local calendar day** changes FSRS memory state and due date; optional repeat sessions that day do not artificially increase stability.
9. Target retention is **0.90** (Anki standard). Prior due dates / histories are not rewritten when this setting changes, and future intervals use 0.90.
10. Well remembered cards naturally get longer individual FSRS intervals (weeks/months), not permanent deletion or forced daily practice. They reappear only on their next FSRS due date.
11. The card's FSRS state updates from its own history of ratings, but the model's shared numerical parameters have **not** been individually optimised from the user's accumulated review logs. Do not claim personal fitting of global weights.

## Interface priority

After a lesson, offer: continuation of the current batch if any → **Повторить сегодня** → **Сложные слова** → **Свободная практика**. On the home screen, "Сложные слова" comes before free practice.

## Regression testing

`node --test tests/review-policy.test.mjs`

## References

- [Anki: FSRS and review sort order](https://docs.ankiweb.net/deck-options.html)
- [FSRS model](https://github.com/open-spaced-repetition/fsrs4anki/wiki/The-Algorithm)
- [Pinned ts-fsrs 5.4.2 source](https://github.com/open-spaced-repetition/ts-fsrs/blob/v5.4.2/packages/fsrs/src/fsrs.ts)
