if (typeof firebase === 'undefined') throw new Error('hosting/init-error: Firebase SDK not detected. You must include it before /__/firebase/init.js');
firebase.initializeApp({
  "apiKey": "",
  "authDomain": "georgeanthonycrm.firebaseapp.com",
  "databaseURL": "",
  "messagingSenderId": "481589238305",
  "projectId": "georgeanthonycrm",
  "storageBucket": "georgeanthonycrm.firebasestorage.app"
});