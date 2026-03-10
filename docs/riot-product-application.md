# Riot Developer Portal – Product registration (copy-paste)

Use these texts when filling the "Register Product" form. Adjust the **Product URL** when you have a live deployment.

---

## Product Name*

```
Valorant Tracker
```

---

## Product Description*

```
Valorant Tracker is a personal stats and progression tool for Valorant players. It helps players track their competitive rank, MMR (ranked rating), and match history in one place.

Features:
- View current rank and RR (ranked rating)
- Browse competitive match history with results, map, and RR gains/losses
- Open match details (map, teams, player ranks and stats) and view other players’ rank and history
- Save which agent to play for the next game (in-app reminder)
- Sign in with Riot account (RSO) so the tracker can be used from a phone or without launching the game on the same PC

Technical usage: We use Riot Sign-On (OAuth) for authentication. After login we request the player’s MMR, competitive updates (match list), and match details to display rank, history, and match breakdowns. Data is shown only to the signed-in user for their own account and for other players visible in their match history. We do not store Riot credentials; we keep a short-lived session for API calls.

The goal is to help players follow their growth and review their games without leaving the app. The product is a web app (React frontend, Node backend) that can run locally or be deployed; it is designed for personal or small-group use.
```

---

## Product Group*

Use your **Default Group** (or create a group and select it).

---

## Product URL*

- If you have a **production URL**, use it (e.g. `https://valorant-tracker.example.com`).
- If the app is **local only** for now, use a placeholder that you can replace later (e.g. your GitHub repo or a “coming soon” page), and check the portal’s instructions for **verification** (they may ask for a working URL or a short video).

Example if you deploy later:

```
https://github.com/YOUR_USERNAME/Valorant-Traker
```

Or:

```
http://localhost:3000
```

(Some portals require a public URL; if so, deploy once to Vercel/Netlify/etc. and use that URL.)

---

## Product Game Focus*

Select: **Valorant**.

---

## Are you organizing tournaments?*

Select: **No** (unless you actually run Valorant tournaments).

---

## Optional short description (if a summary is needed)

```
Valorant Tracker: rank, MMR, and match history for Valorant, with Riot Sign-On. Helps players track their progression and review games.
```
