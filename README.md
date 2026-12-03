# RVU Eats — Campus Food Pre-Orders

Students pre-order from the three RVU canteens (MM Foods, Big Mingos, Hari's Super Sandwich)
and collect at a break slot. Vendors see live orders on a kitchen terminal.

## Run it
Open a terminal in this folder and run:
```
python -m http.server 8000
```
Then open http://localhost:8000 in your browser. (Double-clicking index.html will not work,
because the code is split into several files.)

## Try it
- **Student:** Ananya Rao • 1RVU26CSE042 • ananyabtech26@blr.rvu.edu.in (shown on the login page)
- **Vendor:** choose a canteen and enter its kitchen PIN (8 characters). The PINs are shared privately, not in this repository. After 5 wrong tries the login waits 60 seconds.
- **Presenter tip:** log in to the Kitchen terminal, then press **Alt+Shift+T** to set a fake IST time on this device (leave blank to reset).

## Who owns what
Every file has exactly one owner. Roughly equal share of code per person (lines in brackets).

| Owner | Area | Files |
|---|---|---|
| Person 1 | App shell, login state, student orders (about 1,780 lines) | `index.html`, `src/app.jsx`, `src/auth.jsx`, `src/student-orders.jsx` |
| Person 2 | Student menu, tray and checkout, dialogs, About page (about 1,370 lines) | `src/student-menu.jsx`, `src/student-tray.jsx`, `src/student-dialogs.jsx`, `src/student-about.jsx` |
| Person 3 | Kitchen terminal and shared widgets (about 1,750 lines) | `src/vendor.jsx`, `src/vendor-queue.jsx`, `src/vendor-tabs.jsx`, `src/components.jsx` |
| Person 4 | Data rules, login page, styles (about 1,720 lines) | `src/config.js`, `src/utils.js`, `src/gateway.jsx`, `src/styles.css` |

Docs: `docs/WIREFRAMES.md` belongs to Person 2 (student pages) and Person 3 (kitchen page). Each owner
adds their part.

Replace "Person 1" to "Person 4" with your real names the first time you use this table.

## Rules for the team
1. Work only in the files you own. If you must change another file, message its owner first and wait for a yes.
2. Create a branch for each change: `git checkout -b feature/<your-name>-<change>`.
3. Commit with your own GitHub account, then open a Pull Request. One teammate reviews it.
4. Before you open a Pull Request, run the app with `python -m http.server 8000` and check your page works.

## Limits (prototype)
- Orders are saved in the browser of the device that placed them. There is no shared server,
  so two devices do not share seat counts or resets.
- Everything runs in the browser, so a determined user can edit orders, prices or the demo clock
  with developer tools. Real payments, real order storage and real verification need a backend.
- The QR pass signature is a simple public hash, not a secret key. It only stops accidental edits.
- Student identity (name and USN) is typed, not verified. The Kitchen PIN is checked in the browser.
- The CDN scripts have no integrity hashes, so the app trusts those CDNs.
- The app needs internet on the first open to load React, Babel and Bootstrap.
- Open it from a web address (for example `python -m http.server 8000`), not by double-clicking the file.
