# 🎄 Advent Games

Daily Christmas trivia & word games for the family: **3 questions a day, Dec 18–25**, in English and French.

```
 Phone/laptop ──► GitHub Pages (this repo) ──► Firebase Firestore (shared leaderboard)
```

## Files

| File | What it is |
|---|---|
| `content/en.js` | English questions, edit these |
| `content/fr.js` | French questions (a separate set), edit these |
| `firebase-config.js` | Paste your Firebase config here to turn on the shared leaderboard |
| `app.js`, `index.html`, `style.css` | The app |

## Writing questions

Each day has 3 questions, using any mix of these 3 types:

```js
{ type: "choice",   q: "Which reindeer…?", options: ["A","B","C","D"], answer: 1 }   // answer = index, 0 = first
{ type: "text",     q: "Grandma's dog?",   answers: ["Biscuit", "biscuit the dog"] } // case & accents ignored
{ type: "scramble", q: "Unscramble",       answer: "SNOWMAN", hint: "optional" }
```

To test, add `?preview` to the URL. This unlocks every day.

## Turning on the shared leaderboard (5 min)

1. Go to https://console.firebase.google.com, choose **Add project**, and turn Analytics off.
2. Go to **Build → Firestore Database → Create database**, using production mode in any region.
3. Open the **Rules** tab, paste the rules below and click **Publish**:
   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{db}/documents {
       match /scores/{id} {
         allow read: if true;
         allow create: if request.resource.data.score is int
                       && request.resource.data.score >= 0
                       && request.resource.data.score <= 3;
         allow update, delete: if false;   // one try per person per day
       }
     }
   }
   ```
4. Go to **Project settings (⚙️) → Your apps → Web (`</>`)**, register the app, and copy the `firebaseConfig` object into `firebase-config.js`.

Each language has its own leaderboard.
