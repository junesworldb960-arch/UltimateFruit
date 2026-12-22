KEYSTORY — QUICK START

Unzip and open index.html to use typing features and local email/password profiles. Upload all files in this folder to your HTTPS website to publish. Your existing KeyStory results stay on the same website/browser.

GOOGLE SIGN-IN — ONE-TIME WEBSITE OWNER SETUP

1. In Google Cloud, create or select a project, set up the OAuth consent screen, and create an OAuth client of type Web application. Follow Google's current instructions: https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid
2. Under Authorized JavaScript origins add your site's exact HTTPS origin, e.g. https://example.com. For local tests use http://localhost and http://localhost:PORT. For a consent screen in Testing mode, add the intended Google accounts as test users.
3. Open keystory-config.js and paste the public Web client ID between the quotes, for example: window.KEYSTORY_GOOGLE_CLIENT_ID = "12345-example.apps.googleusercontent.com";
4. Upload all files including index.html and keystory-config.js to your website. Open the website, press Sign in, and then Continue with Google. Directly opening a file:// HTML is not supported by Google Sign-In. Google sign-in requires an internet connection.

For testing only, the website owner can enter a client ID inside the sign-in dialog; this override applies only to that browser. Do not share a Google client secret; KeyStory only needs the client ID.

PRIVACY AND ACCOUNT LIMITS
KeyStory is a static offline-first app. Google confirms identity during sign-in, and its signed identity token is checked in the browser. Both Google and email/password profiles and all typing progress remain on the device's browser; they do not sync across devices. Each Google profile and email/password profile is separate, even if they use the same email. Clearing browser data deletes profiles and progress. Because this is a client-only app, its profiles do not provide secure server-side access control against anyone who controls the browser. Use Account > Back up or restore progress to transfer results manually; account credentials are not included. Never reuse an important password for a local profile.

NEW TYPING FEATURES
Live character and mistake totals appear during tests; characters include spaces and retyped characters, while mistakes count incorrect attempts even if corrected. Afterward you can review expected versus typed characters, copy results, and launch weak-key practice. Choose Expert or Master using the test Level menu or the Training Lab sidebar.
