# Firebase setup

The app stores live song data in Cloud Firestore. [`songs.json`](./songs.json) is only the one-time starter list.

1. Create a Firebase project and register a web app.
2. Create a Cloud Firestore database.
3. In `firebase-config.js`, copy the web app's Firebase configuration from Project settings.
4. Publish [firestore.rules](./firestore.rules) in Firestore > Rules.
5. Open the app. If the collection is empty, choose **Import starter songs** once.

After setup, additions and deletions are saved to Firestore and sync across devices without sign-in.

The Firebase web configuration is public client configuration, not a secret. The current Firestore rules intentionally allow public access for presentation use; add authentication and restrict these rules before publishing the app publicly.
