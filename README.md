# 🥐 Le Mot du Jour

A daily French vocabulary game for two: **10 words a day, with a different game each day.**

```
 words.js ──► 10 words/day ──► game rotates:  🪢 Pendu → 🟥 Motus → ✍️ Traduction → 🕳️ Sans Voyelles → …
```

| Game | How it works |
|---|---|
| 🪢 Le Pendu | Hangman. You get the English clue and 6 mistakes per word |
| 🟥 Motus | Wordle-style. The first letter is given and you get 6 tries |
| ✍️ Traduction | English clue. Type the French word, one try |
| 🕳️ Sans Voyelles | Vowels hidden (`l_ ch_m_n__`). Type the word, one try |

Accents are forgiven when typing, and articles (le/la/l'…) are optional.

## Files

| File | What it is |
|---|---|
| `words.js` | **Your word list** and start date |
| `firebase-config.js` | Paste your Firebase config here to share the leaderboard |
| `index.html`, `vocab.js`, `vocab.css` | The vocab app |
| `christmas/` | The Christmas trivia app (on hold) |

To test, add `?preview` to the URL. This unlocks every day.

## Shared leaderboard (optional, 5 min)

1. https://console.firebase.google.com: choose **Add project**.
2. Go to **Firestore Database → Create database**, using production mode.
3. In **Rules**, paste this and **Publish**:
   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{db}/documents {
       match /vocab/{id} {
         allow read: if true;
         allow create: if request.resource.data.score is int
                       && request.resource.data.score >= 0 && request.resource.data.score <= 10;
         allow update, delete: if false;   // one try per day
       }
       match /scores/{id} {   // Christmas app
         allow read: if true;
         allow create: if request.resource.data.score is int
                       && request.resource.data.score >= 0 && request.resource.data.score <= 3;
         allow update, delete: if false;
       }
     }
   }
   ```
4. Go to **Project settings → Your apps → Web (`</>`)** and copy `firebaseConfig` into `firebase-config.js`.
