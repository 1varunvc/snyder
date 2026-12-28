<div align="center">

<a href="https://snyder-varun.netlify.app"><img src="frontend/public/logo.webp" alt="Snyder" width="480"></a>

# Snyder

**Search for music on YouTube, queue it, and keep listening.**

[Open the App](https://snyder-varun.netlify.app) | [Screenshots](#screenshots) | [Setup](#setup) | [One Music, the Original](https://github.com/1varunvc/one-music)

<img src="docs/screenshots/desktop-player.jpg" alt="Search results for Imagine Dragons, with a song playing beside them and four more up next" width="720">

</div>

> [!NOTE]
> This project is archived. Have an idea? [Message me](https://www.linkedin.com/in/varunchawla247/), or explore [Metrolist](https://github.com/MetrolistGroup/Metrolist#readme).

## The Story

Snyder is the second take on [One Music](https://github.com/1varunvc/one-music), a music search app from 2021. The original worked, but its backend left little room to grow. Snyder began in October 2024 as a fresh start, with a new structure, a new name, and a new look.

The aim is simple: search, press play, and let the music continue. Songs are kept apart from videos, a queue decides what comes next, and favorites and playlists are there on the next visit.

Spotify was part of the original idea, with both services in one search. It now limits a small app to five listeners, and the owner of the app needs Spotify Premium. Snyder is therefore complete as a music app for YouTube.

## Features

- One search lists songs and videos separately.
- Choosing a track plays it and queues the rest of its section. The next one starts when it ends.
- A track that is added to the queue plays next, and stays there when another song is chosen. The queue can be cleared, repeated, and played out of order.
- The music keeps playing during a new search.
- The home page shows the recently played songs and the lists of a returning visitor. "Continue" goes on with the last queue, in the song and at the position where it stopped.
- Below them, a row offers 40 well-known songs, in another order on each visit. One tap plays a song and queues the ones after it.
- The search bar of the home page suggests a song. It offers recent searches, and finds saved songs while the visitor types.
- Songs can be saved as favorites or in playlists, and the last 50 played songs are listed as well. No account is needed.
- A playlist can be shuffled, renamed, put in a new order, and shared with a link that opens it in any browser. A removed song can be brought back with "Undo".
- A backup file keeps the favorites and the playlists, and restores them in any browser.
- Phones and computers can install Snyder, so that it opens in its own window with its own icon.
- The address contains the query, so a search can be shared or bookmarked. Going back to a search shows its results at once.
- The layout adapts to phones, tablets, and desktops. Everything works with a keyboard, where "/" goes to the search bar and the space bar pauses the music. All motion stops for visitors who turn it off.
- When YouTube search is unavailable, the page says why and offers the last searches, whose results may still be stored, and every song the visitor has played or saved. Below them are the same 40 songs, which a new visitor gets as well.

## Screenshots

<p align="center">
  <img src="docs/screenshots/desktop-home.jpg" alt="Desktop: the home page of a returning visitor, with recently played songs, favorites, and two playlists" width="720">
</p>

<p align="center">
  <img src="docs/screenshots/phone-player.jpg" alt="Phone: a song playing below the search results" width="32%">
  <img src="docs/screenshots/phone-library.jpg" alt="Phone: the library with the favorites, the recently played songs, and two playlists" width="32%">
</p>

## How a Search Works

Each query is one YouTube search for 30 videos in the music category. The backend then sorts them into songs and videos:

1. A description that starts with "Provided to YouTube by" belongs to a song that a label uploaded, so it is a song.
2. A title without "audio", "lyric", "lyrics", or "lyrical" is a video.
3. A title with one of those words is a song only if it also names the channel, or if the channel is a known label. Otherwise it is a video.

The rules are in [`backend/youtube/youtubeDataProcessor.js`](backend/youtube/youtubeDataProcessor.js), and the labels are in [`backend/config/productionHouses.js`](backend/config/productionHouses.js).

## Where the Lists Are Saved

Favorites, playlists, and recently played songs stay in the browser, in its local storage. The server never receives them as lists. The queue, the position in the current song, the last 6 searches, and the volume are saved there as well.

YouTube allows an app to keep the details of a video, such as its title, for 30 days. Snyder therefore asks for them again when it is opened and they are older than 20 days or incomplete. The refresh asks for up to 50 videos at once and does not count as a search. Videos that were deleted from YouTube leave the lists, and a message says how many did.

The link of a playlist holds its name and its video IDs after a `#`, a part of the address that browsers do not send to the server. Opening the link asks for the current details of these videos. A backup file holds the same for every playlist and for the favorites, also without titles.

## Project Structure

| Folder | Contents |
|---|---|
| `backend/search` | The search endpoint, which combines the results of every service that is switched on, and the endpoint that refreshes saved songs |
| `backend/youtube` | YouTube requests, and the rules that separate songs from videos |
| `backend/spotify` and `backend/auth` | Spotify search and login, both switched off |
| `backend/utils` | Logging, errors, rate limits, and the optional Redis cache |
| `backend/netlify` | The functions that run the backend and one search a month on Netlify |
| `frontend/src/player` | The queue and the YouTube player |
| `frontend/src/library` | The favorites, the playlists, the recently played songs, the links that share them, and the backup file |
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

- YouTube allows 100 searches a day. Results are kept for up to 30 days, so a repeated query does not count, and a note says how old stored results are. Each release clears them. After the limit, new searches fail until midnight Pacific Time, and the site offers other songs until then.
- Google may switch off a key that is unused for 90 days, so a scheduled function runs one search a month. If the key is switched off anyway, the site offers these songs instead of search results. Saved songs still play then, but lose their names after 30 days.
- YouTube requires the video to stay visible, so Snyder cannot play audio alone or in the background.
- The lists belong to one browser on one device. Safari can clear them after seven days without a visit, and Snyder on the home screen of an iPhone keeps its own lists. A backup file or the link of a playlist brings the lists back or moves them. In the installed app, the link can be pasted into the search bar.
- The installed app needs an internet connection.
- Spotify is switched off. The backend can search it, but the interface does not show those results.
- This repository is no longer maintained.

## License

Snyder is available under the [MIT License](LICENSE). It uses YouTube API Services, and it is not affiliated with YouTube or Spotify.
