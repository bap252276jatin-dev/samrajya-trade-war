# Samrajya: Trade and War (Phase 1)

Live Team App, Admin Panel and Public Display. No build step. Node 18+.

## Run locally
    npm install
    ADMIN_PIN=yourpin npm start     # http://localhost:3000

## Screens
- `/`            team login (team name + private code), market, orders, standings
- `/#/display`   big-screen view: leaderboard, prices, latest trades, alliance worth
- `/#/admin`     admin PIN: set countries, alliances, bids, profit shares, open/close market, price news, round timer

## Deploy on Render
1. Push this folder to GitHub.
2. Render: New > Web Service > pick the repo. Build `npm install`, start `npm start`.
3. Environment: set `ADMIN_PIN`. Optional: `DATABASE_URL` (Render Postgres) so state survives restarts. Without it, state is kept in `data/state.json`, which free Render wipes on redeploy or restart.
4. Before the event, check Render's current free-plan sleep and database limits, or use a paid instance for the event day.

## Event-day flow (Phase 1)
Admin > fill country, alliance, bid, share for every team (after the live auction) > Open market > teams trade > push price news > Close market.
Rules enforced: 100-unit lots, alliance cash and holdings, prices move with demand and news, orders priced at the moment of submission.

## Coming next
Phase 2: betrayal, IMF loans and grants, team loans, UN vote. Phase 3: Shadow Files and War Room.
