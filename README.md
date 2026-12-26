<div align="center">

<a href="https://snyder-varun.netlify.app"><img src="frontend/public/logo.webp" alt="Snyder" width="480"></a>

# Snyder

**Search for music on YouTube, queue it, and keep listening.**

[Open the App](https://snyder-varun.netlify.app) | [Screenshots](#screenshots) | [Setup](#setup) | [One Music, the Original](https://github.com/1varunvc/one-music)

<img src="docs/screenshots/desktop-results.jpg" alt="Search results for Imagine Dragons, with a song playing beside them and three more up next" width="720">

</div>

## The Story

Snyder is the second version of [One Music](https://github.com/1varunvc/one-music), the project that got me interested in programming in 2021. One Music worked, but the design of its backend made it hard to write more code on it or add features to it. In October 2024 I started again with a new structure, a new name, and a logo made with Canva.

I had a number of plans for Snyder, but work always started to take priority. I also did not know if it would ever have enough of a community to build it forward. This version finishes the main part of the plan: search, a player, a queue, and a design of its own.

## Features

- One search lists songs and videos separately.
- Choosing a track plays it and queues the rest of its section. The next one starts when it ends.
- Any track can be added to the queue, played out of order, or removed from it.
- The music keeps playing during a new search.
- The address contains the query, so a search can be shared or bookmarked.
- The layout adapts to phones, tablets, and desktops. Everything works with a keyboard, and the animated logo stays still for visitors who turn off motion.
- When YouTube search is unavailable, six songs are offered instead.

## Screenshots

<p align="center">
  <img src="docs/screenshots/desktop-home.jpg" alt="Desktop: home page with the logo and the search bar" width="720">
</p>

<p align="center">
  <img src="docs/screenshots/phone-home.jpg" alt="Phone: home page" width="24%">
  <img src="docs/screenshots/phone-results.jpg" alt="Phone: search results" width="24%">
  <img src="docs/screenshots/phone-player.jpg" alt="Phone: a song playing below the results" width="24%">
  <img src="docs/screenshots/phone-queue.jpg" alt="Phone: the queue opened below the player" width="24%">
</p>

## How a Search Works

Each query is one YouTube search for 30 videos in the music category. The backend then sorts them into songs and videos:

1. A description that starts with "Provided to YouTube by" belongs to a song that a label uploaded, so it is a song.
2. A title without "audio", "lyric", "lyrics", or "lyrical" is a video.
3. A title with one of those words is a song only if it also names the channel, or if the channel is a known label. Otherwise it is a video.

The rules are in [`backend/youtube/youtubeDataProcessor.js`](backend/youtube/youtubeDataProcessor.js), and the labels are in [`backend/config/productionHouses.js`](backend/config/productionHouses.js).

## Project Structure

| Folder | Contents |
|---|---|
| `backend/search` | The search endpoint, which combines the results of every service that is switched on |
| `backend/youtube` | YouTube requests, and the rules that separate songs from videos |
| `backend/spotify` and `backend/auth` | Spotify search and login, both switched off |
| `backend/utils` | Logging, errors, rate limits, and the optional Redis cache |
| `backend/netlify` | The functions that run the backend and one search a month on Netlify |
| `frontend/src/player` | The queue and the YouTube player |
| `frontend/src/components` | The interface |

The backend uses Express, and the frontend uses React. The [endpoint guide](backend/docs/TESTING.md) lists every address of the backend.

## Setup

Snyder needs Node.js 22.12 or later and a key for the [YouTube Data API v3](https://console.cloud.google.com/apis/library/youtube.googleapis.com).

1. Run `npm install` in `backend` and again in `frontend`.
2. In `backend`, copy `.env.example` to `.env` and fill in `YOUTUBE_API_KEY`.
3. Run `npm start` in `backend`, which starts the API on port 3001.
4. Run `npm start` in `frontend`, which opens `http://localhost:3000`.
5. Run `npm test` in either folder to run its tests. They do not need a key.

`netlify.toml` builds both parts for Netlify. A site there needs `YOUTUBE_API_KEY` and `ENABLE_YOUTUBE_INTEGRATION=true` in its environment variables.

## Known Limits

- YouTube allows 100 searches a day. Results are kept for a week, so a repeated query does not count. After the limit, the site offers its six songs until midnight Pacific Time.
- Google may switch off a key that is unused for 90 days, so a scheduled function runs one search a month. If the key is switched off anyway, the site offers the same songs instead of search results.
- YouTube requires the video to stay visible, so Snyder cannot play audio alone or in the background.
- Spotify is switched off. A hobby app on Spotify is limited to five listeners, and its owner needs Spotify Premium. The backend can search Spotify, but the interface does not show those results.
- Playlists, favorites, and an installable app were planned and not built.
- This repository is complete and no longer maintained. [Metrolist](https://github.com/MetrolistGroup/Metrolist) is an open-source music app that is actively developed.

## License

Snyder is available under the [MIT License](LICENSE). It uses YouTube API Services, and it is not affiliated with YouTube or Spotify.
