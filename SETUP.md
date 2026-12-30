# Setting up Lalitha Events

You do this once. Do the steps in order. Use a computer, signed in as **lalithaeventdecors@gmail.com** unless a step says otherwise.

The app opens at **https://lalithaeventdecors.github.io/lalithaapp/**. Until step 3 is done it offers only **practice mode**, with made-up records.

## 1. Put the app online
1. Open https://github.com/lalithaeventdecors/lalithaapp, then **Settings > Pages**.
2. Under **Branch**, choose `main` and `/ (root)`, then press **Save**.
3. Wait two minutes and open the address above. Press **Try practice mode**.

## 2. Create the database
1. Open https://console.firebase.google.com and press **Create a project**. Name it `lalitha-events`. Google Analytics is not needed.
2. **Build > Authentication > Get started > Google**. Switch it on, choose your email, press **Save**.
3. **Authentication > Settings > Authorised domains > Add domain**: `lalithaeventdecors.github.io`
4. **Build > Firestore Database > Create database**. Location `asia-south1 (Mumbai)`, **production mode**. The location can't be changed later.
5. Open the **Rules** tab. Replace everything with the text of `firestore.rules` from this repository. Press **Publish**. If Firebase shows an error, copy it to whoever is helping you and stop here.

## 3. Connect the app
1. In Firebase, press the gear, then **Project settings > Your apps > Web `</>`**. Name it `Lalitha Events` and press **Register**.
2. Copy `apiKey`, `authDomain`, `projectId` and `appId` into `js/config.js`, under `EVENTS`.
3. **Authentication > Sign-in method > Google > Web SDK configuration**. Copy the **Web client ID** into `GOOGLE_CLIENT_ID` in the same file.
4. Open https://console.cloud.google.com/apis/credentials, choose the `lalitha-events` project, and open the **Web client**. Under **Authorised JavaScript origins** add `https://lalithaeventdecors.github.io`. Press **Save**.

None of these values are secret. You can also send them to Claude to fill in.

Now open the app and sign in. **You can use it fully from here**, for bookings, quotes, payments, hall rent, cash and reports. Steps 4 to 6 connect the other three apps.

## 4. Allow one sign-in for all the apps
Do this in each of the three older Firebase projects: `lalitha-billing`, `vpl-rent` and `myhouse-45326` (sign in with the Google account that owns MyHouse for the last one).

1. **Authentication > Sign-in method > Google > Safelist client IDs from external projects**.
2. Add the Web client ID from step 3, then press **Save**.
3. **Authentication > Settings > Authorised domains**: check that `lalithaeventdecors.github.io` is there. Add it if not. MyHouse will need it.

If this does not work, the app shows a **Connect** button for each app under **More > Approvals**. Press each one once.

## 5. Add the new rules to the three older apps
Your live rules may be different from the files on GitHub, so **add to them, never replace them**.

1. First take a backup from each app: GST app **Settings**, hall app **Settings > Download backup**, and the MyHouse Google Sheet backup.
2. Open **Firestore Database > Rules** in each project. Copy the live rules into a safe place first.
3. Add the matching block:

| Firebase project | Block to add |
|---|---|
| `lalitha-billing` | `rules-to-add/1-gst-app.txt` |
| `vpl-rent` | `rules-to-add/2-hall-app.txt` |
| `myhouse-45326` | `rules-to-add/3-myhouse.txt` |

4. Press **Publish**. Open that app and check that your old records still show.

## 6. Publish the approval screens
The changed files are in `Changes for the other three apps.zip`, with one folder for each app. In that app's GitHub repository, press **Add file > Upload files** and upload the files from its folder. They replace the files with the same names. If an app was updated after 25-12-2026, do not upload. Ask Claude to redo the change on the newest version first.

Publish them one at a time: hall app, then GST app, then MyHouse. After each one, open the app, check your old totals, and approve one small test item.

| App | Who approves | Where |
|---|---|---|
| GST app | lalithaeventdecors@gmail.com | Home, under "From Lalitha Events" |
| Hall app | Anyone with "Edit and manage people" | Dashboard, at the top |
| MyHouse | lalithanaturals@gmail.com, or another MyHouse admin | Approvals |

## 7. Add your people
In the app: **More > People > Add person**. Then send them the website address.

## 8. Check the locks
1. Sign in with a Gmail address that is **not** on the list. It must say "No access yet".
2. Sign in as a **Staff** person. No amounts should show anywhere.

## 9. Show your Google Calendar on Home
Do this after step 3.

1. Open https://console.cloud.google.com/apis/library/calendar-json.googleapis.com, choose the `lalitha-events` project, and press **Enable**.
2. Open https://console.cloud.google.com/auth/scopes and choose the same project. Press **Add or remove scopes**, tick `calendar.events.readonly` and `calendar.calendarlist.readonly`, then press **Update** and **Save**.
3. Open https://console.cloud.google.com/auth/audience. The publishing status should be **In production**.
4. In the app, sign in as **lalithaeventdecors@gmail.com** and press **Connect Google Calendar** on Home. Tick both calendar boxes.

Google may say it has not verified this app, because the app is only for your family. Check that the address is yours, then press **Advanced** and continue. Only the owner sees this.

The app can only read the calendar. Press **Refresh** on Home when you open the app to bring in new entries. After that it updates by itself for about an hour. Managers and View only people see the entries too. Staff do not.

If you already published `firestore.rules` before 27-12-2026, publish the new text again.

## Good to know
- Items are sent to the other apps from the owner's phone or computer. If a manager adds a payment, it shows "Not sent" until the owner next opens the app.
- Download a backup now and then: **More > Settings > Backup**. Keep it private. Never put it in this repository, because anyone can see this repository.
