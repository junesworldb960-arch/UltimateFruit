CHESS STUDIO - ONLINE ACCOUNTS & PRIVATE GUEST SESSIONS

1. DEPLOY TO CLOUDFLARE PAGES
   Upload all web files from this folder (index.html, auth-config.js, and both stockfish-19-lite files).
   The SQL and README files are setup instructions, not required in your deployed folder.

2. ENABLE REAL SIGNUP / LOGIN (REQUIRED FOR ACCOUNTS)
   a) Create a free project at https://supabase.com/dashboard
   b) In Supabase -> Project Settings / Connect -> obtain your Project URL.
   c) In API Keys, copy only the PUBLIC publishable or anon key, NOT the secret/service_role key.
   d) Edit auth-config.js (before deploying). Paste your URL and public key.
   e) In Supabase Authentication -> Providers -> Email, ensure Email auth is enabled.
   f) Under Authentication -> URL Configuration, set Site URL to the actual https://YOUR-PROJECT.pages.dev
      and add that origin (and optionally its subpaths) to Redirect URLs.
   g) Redeploy all files; the Sign up / Log in form is then active.
   h) When confirmation emails are enabled, users must click the verification link before login.

3. ENABLE PRIVATE CLOUD GAME SAVES (OPTIONAL, RECOMMENDED)
   In Supabase -> SQL Editor, run SUPABASE_SETUP.sql.
   The table uses row-level security (auth.uid() = user_id). Accounts sync their latest
   game and archived games, while guest sessions NEVER sync or see account data.

4. GUEST PRIVACY & SEPARATION
   Guest sessions are scoped to one browser tab (sessionStorage), not shared with other guests.
   Guests can play without registration; guest games survive a refresh in the same tab.
   A new guest session starts a separate blank library. Closing the tab normally ends
   the guest session; browser session restore behavior may vary.
   Logging out hides the account library, and no guest play is added to it.
   Existing old Chess Studio v1 shared games are NOT automatically imported into new
   account libraries, to avoid mistakenly attributing them to the wrong player.
   They remain in the browser's previous storage; export PGN from an older deployment
   if you want to copy them manually.

5. FRIEND GAMES
   Guest/registered invitations use PeerJS WebRTC. Both players can play without signing in.
   PeerJS connectivity is not guaranteed on every network; test with two different devices.

SECURITY
   Never place Supabase secret/service_role credentials in auth-config.js or HTML.
   Cloud game table has row-level security for private account ownership.
