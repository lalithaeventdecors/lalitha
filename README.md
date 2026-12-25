# Lalitha Events

Bookings, decor requirements, quotations, payments, hall rent, vendors and cash for Lalitha Event Decors.

- To set it up, follow [SETUP.md](SETUP.md).
- To look around without an account, open the app and press **Try practice mode**.

| File | What it does |
|---|---|
| `js/calc.js` | All money rules |
| `js/app.js`, `js/ui.js` | Screens and forms |
| `js/store.js` | Google sign-in, live data, and sending to the other apps |
| `js/files.js` | PDF, Excel, WhatsApp, photos |
| `js/config.js` | Firebase project details |
| `firestore.rules` | Who can read and change what |
| `rules-to-add/` | Blocks to add to the three older apps |
| `tests/` | Run `node --test tests/*.test.mjs` |

To release an update, change the version in `js/config.js`, `sw.js` and `version.json` together.
