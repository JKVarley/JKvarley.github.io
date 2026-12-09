# Firebase setup

The app stores live song data in Cloud Firestore. [`songs.json`](./songs.json) is only the one-time starter list.

1. Create a Firebase project and register a web app.
2. Enable **Email/Password** in Authentication and create your own account in the Firebase console. The app has no sign-up form.
3. Create a Cloud Firestore database.
4. In `firebase-config.js`, copy the web app's Firebase configuration from Project settings.
5. In [firestore.rules](./firestore.rules), replace `REPLACE_WITH_OWNER_UID` with your account's UID from Authentication > Users. Publish these rules in Firestore > Rules before using the app. Add another UID to the list only for someone you trust with all song data.
6. Open the app and sign in. If the collection is empty, choose **Import starter songs** once.

After setup, additions and deletions are saved to Firestore and sync for signed-in devices. The app's **Forgot password?** link sends a Firebase password-reset email.

The Firebase web configuration is public client configuration, not a secret. The Firestore rules are the security boundary: they only allow the listed account UIDs to read or change songs. Do not add a service-account key to this repository.
