<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:587b8b0db9cf0f96bedc86a5b2eead193584c81f5cab90cb5673e4c9f0fa4c61 -->

<!-- coderabbit-ai-generated-section:v1:fb0d5ca0714a16c3015d02e0ab6eea61ec5d944ad4a7e0a9a5eb2ebd99cc3494 -->

# Samrajya: Trade and War

A prototype for the Samrajya competition. Team leaders can trade, submit sealed betrayal cards, solve private dossiers, take IMF funding, lend to teams and vote. Organizers can configure and operate these flows from Admin.

**This is not yet a complete or production-ready event platform.** War, the final summit and final scoring are not implemented. UN resolution effects, loan repayment and collection of negotiated team-loan interest, crisis cards, false-claim penalties, undo/override, exports, comprehensive settings and a durable append-only audit trail remain outstanding. Do not use it to run the full competition yet.

## Local setup

Requires Node 18+ and npm. Run:

```sh
npm ci
ADMIN_PIN=choose-a-private-pin npm start
```

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:469f4de641357eeb27b34c96699ba4405a59c3f71a7b416b07636703f28b5001 -->

Open http://localhost:3000. The footer links to the public display and admin panel. On first start, twelve teams and random four-digit codes are created; find their codes in the admin panel and distribute them privately. `npm run seed` can create the same demo state before startup and never overwrites existing state. Local state is saved in `data/state.json`. Set `DATA_DIR` to use a different local data directory. Set `DATABASE_URL` to use PostgreSQL instead; the server applies `migrations/001_game_state.sql` at startup and preserves the earlier prototype’s PostgreSQL state if present. PostgreSQL must be available before startup. Sessions live in memory and are lost on restart. The example `SESSION_SECRET` is reserved for future session support and is not currently used.

<!-- /coderabbit-ai-generated:v1 -->

## Market operation

1. Run the auction in person. In Admin, assign a unique country, alliance, bid and profit share to each team. The prototype does not automate the auction or the last-country average rule.
2. Before opening trading, each alliance must have three countries with different roles and shares totaling 100%. Team setup is locked while trading is open and after profit credit.
3. Open the market. Team leaders sign in and place buy and sell orders in multiples of 100 units. Alliance pools start with the brief's specified assets and no cash.
4. Push price shocks from Admin as needed. Closing the market stops new orders. Review the displayed pool profit preview, then select **Credit profits** once. Profit is split by the entered shares.

Orders are serialized in the server process and, with PostgreSQL, use a row lock and transaction. Request IDs prevent duplicate submissions. Costs are stored in integer cents. These safeguards do not replace a full security, resilience or rules audit. The current state and audit history are stored as one JSON document, and the audit history can be changed with the database; it is not an append-only ledger.

## Betrayal, Shadow Files and funding

1. In Admin, select Round 3 and set its name and timer. Configure four Power House powers and edit the betrayal outcome table before selections. Open card and power submissions separately. An organizer can mark an early leak with a reason; that alliance is treated as all Betray. Close card submissions and reveal after all twelve have submitted. Resolve selected powers manually as triggered or failed; failed powers receive the configured compensation.
2. Configure each team's Shadow Files dossier in Admin: five question/answer pairs, a target team, story, unique code, secret and hints. Mark story words with `[[double brackets]]`. Select Round 4 and open quiz, code, hint and leak actions. One incorrect quiz submission locks clearance; an organizer can reset it with a reason. The first three wrong code entries are free by default; hints, later mistakes and public leaks use the configured fees. Secrets are private until unlocked, and public only after a paid leak.
3. Select Round 5 and open the relevant funding and voting actions. Betrayed honouring teams can claim one grant; loans and grants affect scores and nuclear eligibility. IMF interest can be charged once for each organizer-selected round. Team-loan interest is recorded but not collected; there is no repayment or settlement yet. Close voting before publishing its result; if there is a tie, select the organizer's draw. Resolution effects are not applied automatically.

Round changes close the round action switches. Amounts for new funding use one decimal place in $B. Choices, answers and codes are withheld from public state before their reveal or leak.

## Render deployment (prototype only)

Create a Render Blueprint from this repository's `render.yaml`. It provisions a web service and PostgreSQL database and generates an admin PIN. Obtain the PIN from the service environment, keep it private, and replace it if exposed. Check the plan, database limits and backups before using the deployment. Without `DATABASE_URL`, local disk state is ephemeral on Render. The prototype is intended for a single web instance; multiple instances do not synchronize reads or sessions.

## Checks

`DURATION_MS=300000 node scripts/simulate.js` runs twelve synthetic teams for five minutes against isolated local file storage, checking concurrency, request idempotency, session invalidation, balances and the public leaderboard. Run `node scripts/test-rounds.js` for the focused synthetic betrayal, dossier, funding and vote checks. Neither script covers the unimplemented rounds.

## Assumptions and limitations

- Standings currently rank by net worth (treasury plus team loans lent at face value minus outstanding loans). Trading profit is added only when credited. Judges' scores and final weighted scoring are not implemented.
- Prices are rounded to cents per unit and accepted order values to cents. Profit shares are rounded to cents.
- This prototype keeps team codes in the state document, uses in-memory sessions and rate limits, and has not received the security hardening required for a live event.


<!-- /coderabbit-ai-generated:v1 -->