// Which databases this app talks to. These values are not secret: firestore.rules decides who can read or change data.
// STEP FOR YOU: fill in "events" after creating the Firebase project (see SETUP.md, step 2).
export const EVENTS = {
  apiKey: 'PASTE_HERE',
  authDomain: 'PASTE_HERE',
  projectId: 'PASTE_HERE',
  appId: 'PASTE_HERE'
};
// The new project's Google web client ID (SETUP.md, step 3). It ends in .apps.googleusercontent.com
export const GOOGLE_CLIENT_ID = 'PASTE_HERE';

// The three apps you already run.
export const TARGETS = {
  gst: { name: 'GST app', url: 'https://lalithaeventdecors.github.io/gstinvoice/', config: { apiKey: 'AIzaSyB9-j8SpBVZZMK1ij8Xa6v3qRPadjJ4KR8', authDomain: 'lalitha-billing.firebaseapp.com', projectId: 'lalitha-billing', appId: '1:1066402752835:web:8d8591da5d2f129bade7f6' } },
  vpl: { name: 'Hall app', url: 'https://lalithaeventdecors.github.io/vpl/', config: { apiKey: 'AIzaSyDzkV-FO9Kr21JIRSnPFaViLSb1qxW_yBo', authDomain: 'vpl-rent.firebaseapp.com', projectId: 'vpl-rent', appId: '1:166975779079:web:3cabab4ecc0aed690015a2' } },
  house: { name: 'MyHouse', url: 'https://lalithanaturals.github.io/myhouse/', config: { apiKey: 'AIzaSyAUfCaCoMVRI_bZukjeSqHr6hMP__A7lRA', authDomain: 'myhouse-45326.firebaseapp.com', projectId: 'myhouse-45326', appId: '1:860342324022:web:97e14ae69a3046d71ec197' } }
};
// These Gmail addresses may send items to the other apps. The same list is in each app's rules.
export const SENDERS = ['lalithaeventdecors@gmail.com'];
export const VERSION = '1.3.0';
