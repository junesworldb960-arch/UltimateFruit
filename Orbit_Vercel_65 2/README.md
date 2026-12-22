# Orbit on Vercel
1. Extract ZIP. Upload the contents to a GitHub repository (keep folders).
2. Import repository at https://vercel.com/new. Framework Other; output public.
3. Connect a PostgreSQL database (e.g. Neon via Vercel Marketplace). Set DATABASE_URL to its connection string in Vercel environment variables. Redeploy. Tables initialize automatically.
4. Add the production HTTPS origin to Google Cloud OAuth authorized JavaScript origins. Client ID is already bundled.
5. Open /api/nexus/google/health and verify configured:true, then test sign-in.
Existing D1 data is not migrated. Local saves remain on the old origin. Optional voxel cloud world backups (R2) are not enabled in this port. Optional Wordwise AI needs OPENAI_API_KEY and CHAT_ACCESS_CODE. Never commit secrets.
This port has not been tested against a live PostgreSQL or Vercel deployment.
