// data/handPicked.js
import shuffled from '../shuffled';

// Titles longer than this are cut off in the search bar on a screen that is 320 pixels wide
const HINT_LENGTH = 8;

// The names and years are written by hand, so they are not data of YouTube, which an app may keep for 30 days only.
// Every video was checked in December 2026: it plays in other sites, and it is not made for kids.
const SONGS = [
  ['7wtfhZwyrcc', 'Believer', 'Imagine Dragons', 2017],
  ['xFrGuyw1V8s', 'Dancing Queen', 'ABBA', 1976],
  ['hTWKbfoikeg', 'Smells Like Teen Spirit', 'Nirvana', 1991],
  ['kJQP7kiw5Fk', 'Despacito', 'Luis Fonsi', 2017],
  ['fJ9rUzIMcZQ', 'Bohemian Rhapsody', 'Queen', 1975],
  ['4NRXx6U8ABQ', 'Blinding Lights', 'The Weeknd', 2019],
  ['Umqb9KENgmk', 'Tum Hi Ho', 'Arijit Singh', 2013],
  ['djV11Xbc914', 'Take On Me', 'a-ha', 1985],
  ['PWgvGjAhvIw', 'Hey Ya!', 'Outkast', 2003],
  ['YQHsXMglC9A', 'Hello', 'Adele', 2015],
  ['69RdQFDuYPI', 'Is This Love', 'Bob Marley', 1978],
  ['OPf0YbXqDm0', 'Uptown Funk', 'Mark Ronson', 2014],
  ['bx1Bh8ZvH84', 'Wonderwall', 'Oasis', 1995],
  ['Ixrje2rXLMA', 'Jolene', 'Dolly Parton', 1973],
  ['gdZLi9oWNZg', 'Dynamite', 'BTS', 2020],
  ['Zi_XLOBDo_Y', 'Billie Jean', 'Michael Jackson', 1983],
  ['TJAfLE39ZZ8', 'Back to Black', 'Amy Winehouse', 2006],
  ['FTQbiNvZqaY', 'Africa', 'Toto', 1982],
  ['5NV6Rdv1a3I', 'Get Lucky', 'Daft Punk', 2013],
  ['rBrd_3VMC3c', 'What a Wonderful World', 'Louis Armstrong', 1967],
  ['DyDfgMOUjCI', 'bad guy', 'Billie Eilish', 2019],
  ['pAgnJDJN4VA', 'Back in Black', 'AC/DC', 1980],
  ['DUT5rEU6pqM', "Hips Don't Lie", 'Shakira', 2006],
  ['yKNxeF4KMsY', 'Yellow', 'Coldplay', 2000],
  ['Gs069dndIYk', 'September', 'Earth, Wind & Fire', 1978],
  ['G7KNmW9a75Y', 'Flowers', 'Miley Cyrus', 2023],
  ['o5cELP06Mik', 'Chan Chan', 'Buena Vista Social Club', 1997],
  ['AIOAlaACuv4', 'Fast Car', 'Tracy Chapman', 1988],
  ['gGdGFtwCNBE', 'Mr. Brightside', 'The Killers', 2003],
  ['bnVUHWCynig', 'Halo', 'Beyoncé', 2008],
  ['fNFzfwLM72c', "Stayin' Alive", 'Bee Gees', 1977],
  ['9bZkp7q19f0', 'Gangnam Style', 'PSY', 2012],
  ['HyHNuVaZJ-k', 'Feel Good Inc.', 'Gorillaz', 2005],
  ['oHRNrgDIJfo', 'Feeling Good', 'Nina Simone', 1965],
  ['TUVcZfQe-Kw', 'Levitating', 'Dua Lipa', 2020],
  ['XFkzRNyygfk', 'Creep', 'Radiohead', 1992],
  ['eH3giaIzONA', 'I Wanna Dance with Somebody', 'Whitney Houston', 1987],
  ['4fndeDfaWCg', 'I Want It That Way', 'Backstreet Boys', 1999],
  ['H5v3kku4y6Q', 'As It Was', 'Harry Styles', 2022],
  ['vGJTaP6anOU', "Can't Help Falling in Love", 'Elvis Presley', 1961],
];

/**
 * Songs to suggest, in the same shape as the search results. Each is by a different artist. The order is random and
 * stays the same until the page is loaded again, so a visitor finds a song where it was.
 */
const handPicked = shuffled(SONGS).map(
  ([videoId, title, channelTitle, videoYear]) => ({
    videoId,
    title,
    channelTitle,
    videoYear,
    isMadeForKids: false,
    thumbnails: {
      medium: { url: `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg` },
    },
  })
);

export default handPicked;

/**
 * @returns {string} A hint for the search bar that names one of these songs at random.
 */
export function pickHint() {
  const short = handPicked.filter(({ title }) => title.length <= HINT_LENGTH);
  const { title } = short[Math.floor(Math.random() * short.length)];
  return `Try "${title}"`;
}
