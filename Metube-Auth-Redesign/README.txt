METUBE PROFILE - STEP 4

1. Put Profile.html, Profile.css, Profile.js beside Auth.html/Auth.css/Auth.js
   inside the existing Metube-Auth-Redesign folder.

2. Open Profile.js and replace all PASTE_YOUR_* values with the EXACT values
   from the firebaseConfig object in your already-working Auth.js.
   Do not paste private service-account credentials. The Firebase Web config
   is the same client config already used by the website.

3. Commit the three Profile files to GitHub.

4. Open:
   https://naulz2.github.io/Metube-2.0/Metube-Auth-Redesign/Profile.html

Features in this first profile version:
- Redirects to Auth.html when no Firebase user is signed in.
- Shows display name, email and Firebase UID.
- Updates display name in Firebase Authentication.
- Sends password-reset email to the account email.
- Signs out and returns to the home page.
- Light/dark appearance toggle.

Avatar upload is not included yet. It requires Firebase Storage and properly
configured Storage rules. The circle currently displays the initial of the name.
