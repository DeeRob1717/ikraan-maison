# Ikraan's Little Maison

A pink personal blog. Ikraan writes essays, adds photos and edits her About page. Anyone who has the link can read, leave a heart, comment and write her a letter. No account is needed for that: they just type their name the first time.

It is a plain static site (no build step) that stores everything in a free Firebase project.

## Files
- `index.html` — the whole site
- `backend.js` — connects the site to Firebase (no need to edit)
- `config.js` — **your settings** (Firebase keys and Ikraan's email)
- `firestore.rules` — security rules to paste into Firebase
- `icon.png`, `logo.png` — app icon and logo (small previews; swap in the full-size versions from Canva with the same file names)
- `manifest.json` — lets people add the site to their Android home screen with the icon

## 1. Firebase (free, about 10 minutes)
1. Go to https://console.firebase.google.com and click **Create a project**. Name it `ikraan-maison`. You can turn Google Analytics off.
2. **Build → Firestore Database → Create database**. Pick a location near you and choose **production mode**.
3. **Firestore → Rules**: paste in everything from `firestore.rules`. Change `ikraan@example.com` to Ikraan's real email in lower case, then click **Publish**.
4. **Build → Authentication → Get started → Sign-in method**: turn on **Email/Password** and **Anonymous**.
5. **Authentication → Users → Add user**: enter Ikraan's email and a password. This is her login.
6. **Project settings (gear) → Your apps → Web (</>)**: register an app and copy the `firebaseConfig` values into `config.js`. Put the same email in `ownerEmails`.

## 2. GitHub
Create a new repository (for example `ikraan-maison`) and upload all of these files to it. You can drag and drop them on the repository page: click **Add file**, then **Upload files**.

## 3. Vercel
1. Go to https://vercel.com, sign in with GitHub and click **Add New → Project**.
2. Import the `ikraan-maison` repository. Leave **Framework preset** as **Other** and click **Deploy**.
3. Copy your new address (for example `ikraan-maison.vercel.app`). In Firebase go to **Authentication → Settings → Authorized domains** and add it.

That's it. Send the Vercel link on WhatsApp. Ikraan signs in with **“Ikraan's sign-in”** at the bottom of the page and the **Write** tab appears for her.

## Notes
- Photos are shrunk on the phone and saved in Firestore, so you don't need paid Firebase Storage.
- Drafts are hidden on the page, but they aren't truly secret from a technical person, so keep private things offline.
- If the Firebase settings are missing, the page still opens and shows the note “add your Firebase settings to config.js”.
