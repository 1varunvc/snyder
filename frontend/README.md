# Snyder Frontend

The interface of Snyder, built with React and Create React App. The [main README](../README.md) explains how to set it up with the backend.

## Commands

| Command | Result |
|---|---|
| `npm start` | Runs the app on `http://localhost:3000` and forwards `/api` to the backend on port 3001 |
| `npm test` | Runs the tests |
| `npm run lint` | Checks the code with ESLint and Prettier |
| `npm run build` | Builds the app into the `build` folder |

## Structure

- `src/App.js` switches between the home page, the results, and the library, and keeps the query in the address.
- `src/components` has the parts of the page.
- `src/context` shares the queue, the library, and the messages at the bottom of the page with every component.
- `src/player` has the rules of the queue, the YouTube player, and what the next visit needs to go on.
- `src/library` has the rules of the favorites and the playlists, their links, and the backup file.
- `src/api` has the requests to the backend.
- `src/data` has the songs that a new visitor gets when search is unavailable.
- `src/storage.js` reads and writes everything that is saved in the browser.
