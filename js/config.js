// Which databases this app talks to. These values are not secret: firestore.rules decides who can read or change data.
// EVENTS is this app's own Firebase project, lalitha-events.
export const EVENTS = {
  apiKey: 'AIzaSyBxr2T9cOKPwhWh6eiM0UOsFDuczTF2Ugw',
  authDomain: 'lalitha-events.firebaseapp.com',
  projectId: 'lalitha-events',
  appId: '1:236656398111:web:6a093b5985b9da744c2a2a'
};
// The new project's Google web client ID (SETUP.md, step 3). It ends in .apps.googleusercontent.com
export const GOOGLE_CLIENT_ID = '236656398111-s8oqqkqeo8kshg7onqsbpciefnh1vle2.apps.googleusercontent.com';

// The three apps you already run.
export const TARGETS = {
  gst: { name: 'GST app', url: 'https://lalithaeventdecors.github.io/gstinvoice/', config: { apiKey: 'AIzaSyB9-j8SpBVZZMK1ij8Xa6v3qRPadjJ4KR8', authDomain: 'lalitha-billing.firebaseapp.com', projectId: 'lalitha-billing', appId: '1:1066402752835:web:8d8591da5d2f129bade7f6' } },
  vpl: { name: 'Hall app', url: 'https://lalithaeventdecors.github.io/vpl/', config: { apiKey: 'AIzaSyDzkV-FO9Kr21JIRSnPFaViLSb1qxW_yBo', authDomain: 'vpl-rent.firebaseapp.com', projectId: 'vpl-rent', appId: '1:166975779079:web:3cabab4ecc0aed690015a2' } },
  house: { name: 'MyHouse', url: 'https://lalithanaturals.github.io/myhouse/', config: { apiKey: 'AIzaSyAUfCaCoMVRI_bZukjeSqHr6hMP__A7lRA', authDomain: 'myhouse-45326.firebaseapp.com', projectId: 'myhouse-45326', appId: '1:860342324022:web:97e14ae69a3046d71ec197' } }
};
// These Gmail addresses may send items to the other apps. The same list is in each app's rules.
export const SENDERS = ['lalithaeventdecors@gmail.com'];
export const VERSION = '1.14.1';
