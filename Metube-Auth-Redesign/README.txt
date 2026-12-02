METUBE AUTH REDESIGN
====================

Files:
- Auth.html: login/register page
- Auth.css: responsive Metube-style visual design
- Auth.js: view switching, show/hide password, theme toggle and front-end validation

HOW TO USE
1. Place these three files together in your existing Auth folder.
2. Open Auth.html with VS Code Live Server.
3. The home-page link assumes this page is inside /Auth/ and links to ../index.html.
   If Auth.html is in the project root, change ../index.html to index.html.

IMPORTANT SECURITY NOTE
This is a front-end interface prototype, not a real authentication system.
It deliberately does not save account passwords in LocalStorage and does not pretend
that login or registration succeeded. Connect Firebase Authentication or Supabase Auth
before accepting real user accounts or passwords.

LocalStorage is used only for the non-sensitive display preference key:
metube-auth-theme = dark | light
