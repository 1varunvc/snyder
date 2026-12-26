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

- `src/App.js` switches between the home page and the results, and keeps the query in the address.
- `src/components` has the parts of the page.
- `src/context/QueueContext.js` shares the queue with every component.
- `src/player` has the rules of the queue and the YouTube player.
- `src/api` has the request to the backend.
- `src/data` has the songs that are offered when search is unavailable.
