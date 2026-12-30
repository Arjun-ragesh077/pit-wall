# Pit Wall

An F1 dashboard that shows live championship standings, team details and the latest race results. It updates by itself after every race.

**Live site:** https://arjun-ragesh077.github.io/pit-wall/

![Pit Wall screenshot](screenshot.png)

## Features

- **Driver standings** with photos, team colours, wins and points
- **Constructor standings** for every team
- **Team cards** with a short description, season stats, and each driver's number, nationality, birthday and results
- **Latest race** with circuit, fastest lap and the full results table
- Always up to date: data is fetched fresh each time the page loads
- Works on phones and in light or dark mode
- Shows a friendly message if the data server cannot be reached

## Built with

- HTML, CSS and JavaScript (no frameworks)
- [Jolpica F1 API](https://github.com/jolpica/jolpica-f1) for standings and race results
- [Wikipedia REST API](https://en.wikipedia.org/api/rest_v1/) for driver photos and team descriptions
- Git and GitHub Pages for version control and hosting

## How it works

1. When the page opens, `script.js` fetches the driver standings, constructor standings and latest race from the Jolpica API.
2. The data is stored in one object, and a `render()` function draws whichever tab is selected.
3. Photos and team descriptions are then loaded from Wikipedia and cached, so switching tabs does not repeat the requests.
4. Before the first race of a new season, the page falls back to the previous season's final standings.

## Run it locally

1. Download or clone this repository.
2. Open `index.html` in a browser, or use the VS Code Live Server extension.

No installation or API key is needed.

## What I learned

## What I learned

I built Pit Wall in a week by splitting the work into small daily goals, which kept it stress-free and let me finish on time. I fixed errors along the way, including a "teamData is not defined" bug that I tracked down using the browser console. I learned how to fetch live data from APIs with `fetch` and `async/await`, build a page from JSON data, and publish a site with Git and GitHub Pages. I built it with AI assistance (Claude) while working through each step myself, which showed me that a basic knowledge of web development plus a clear plan is enough to build a real project. Next I want to add an F1 AI chat that can answer questions about teams, drivers and F1 history.

## Credits

Race data from Jolpica (non-commercial use). Photos and descriptions from Wikipedia. This is an unofficial fan project and is not affiliated with Formula 1.
