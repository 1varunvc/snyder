# Endpoint Guide

These addresses check the backend by hand. They assume that it runs on port 3001, as in `.env.example`. A browser is enough for all of them, and [Postman](https://www.postman.com/) also works.

## Environments

| Command | Environment file | Endpoints |
|---|---|---|
| `npm start` | `.env` | Search, the default route, and the login if it is switched on |
| `npm run start:dev` | `.env.development` | Every endpoint below |
| `npm run start:prod` | `.env.production` | Search, the default route, and the login if it is switched on |

Restart the server after changing an environment file.

## Endpoints

| Endpoint | Purpose | Condition |
|---|---|---|
| `/` | Shows that the backend is running | None |
| `/api/search?q=your_query` | Searches every service that is switched on | None |
| `/api/tracks?ids=7wtfhZwyrcc,fKopy74weus` | Returns the current details of 1 to 50 videos, without using a search | `ENABLE_YOUTUBE_INTEGRATION=true` |
| `/api/youtube/search?q=your_query` | Searches YouTube only | Development. Without `ENABLE_YOUTUBE_INTEGRATION=true`, only results from the Redis cache |
| `/api/youtube/details/:videoId` | Returns the title, duration, and statistics of a video | Development. Without `ENABLE_YOUTUBE_INTEGRATION=true`, only results from the Redis cache |
| `/api/spotify/search?q=your_query` | Searches Spotify only | Development, and `ENABLE_SPOTIFY_INTEGRATION=true` |
| `/auth/spotify` | Opens the Spotify login, which returns to `/auth/spotify/callback` | `ENABLE_AUTH_ROUTES=true` |
| `/auth/logout` | Ends the session and returns to `/` | `ENABLE_AUTH_ROUTES=true` |
| `/config` | Shows which services are switched on, without any keys | Development, and `ENABLE_AUTH_ROUTES=true` |
| `/dashboard` | Shows the logged in user | Development, `ENABLE_AUTH_ROUTES=true`, and a login |

## Search Example

`http://localhost:3001/api/search?q=Imagine%20Dragons` returns the results in this shape:

```json
{
  "spotify": {
    "error": "Spotify integration is disabled.",
    "errorCode": "ERR_SPOTIFY_DISABLED"
  },
  "youtube": {
    "tracks": {
      "audios": [
        {
          "videoId": "V5M2WZiAy6k",
          "title": "Imagine Dragons - Natural (Lyrics)",
          "videoYear": 2018,
          "thumbnails": {},
          "channelTitle": "ImagineDragonsVEVO",
          "duration": 190,
          "isMadeForKids": false,
          "description": "The description of the video"
        }
      ],
      "videos": []
    },
    "artists": [],
    "albums": [],
    "playlists": [],
    "fetchedAt": 1798502400000
  }
}
```

The real response has the addresses of the images in `thumbnails`. `duration` is in seconds, and a live stream has none. `fetchedAt` is the time when YouTube sent the results, in milliseconds, and no cache keeps them for more than 30 days after it. The search counts as one of the 100 a day, and the request for the durations uses a separate allowance.

## Errors

| Situation | Status |
|---|---|
| The query is missing or empty, or the video IDs are not valid | 400 |
| YouTube is switched off | 403 |
| The address does not exist | 404 |
| One visitor sends too many requests | 429 |
| YouTube does not answer as expected | 500 |
| The daily YouTube searches have run out | 503 |

## Redis Cache

The cache is optional. With `ENABLE_CACHE=true`, the server connects to `REDIS_URL` when it starts and keeps results there. If Redis cannot be reached, the server keeps trying, and searches wait without an answer. With `ENABLE_CACHE=false`, it never connects to Redis. The live site leaves it off, since Netlify keeps the results.
