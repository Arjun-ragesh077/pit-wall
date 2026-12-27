const API = 'https://api.jolpi.ca/ergast/f1/';

// Team colours, keyed by the team id that the API gives us
const COLORS = {
  mercedes: '#27c4b0',
  ferrari: '#dc0000',
  mclaren: '#ff8000',
  red_bull: '#3671c6',
  williams: '#1868db',
  aston_martin: '#229971',
  alpine: '#ff87bc',
  haas: '#9c9fa2',
  rb: '#6692ff',
  audi: '#bb0a30',
  cadillac: '#b8a262'
};

// Makes text safe before we put it into the page
function safe(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

async function getJson(path) {
  const response = await fetch(API + path);
  if (!response.ok) {
    throw new Error('The server said: ' + response.status);
  }
  return response.json();
}

// This object holds the data once it has loaded
const standings = { drivers: [], teams: [], season: '', round: '', race: null };
let currentView = 'drivers';

async function loadData() {
  let year = 'current';
  let data = await getJson(year + '/driverstandings.json?limit=100');
  let table = data.MRData.StandingsTable;

  // Before the first race of a new season there are no standings yet,
  // so we show last season instead.
  if (table.StandingsLists.length === 0) {
    year = String(Number(table.season) - 1);
    data = await getJson(year + '/driverstandings.json?limit=100');
    table = data.MRData.StandingsTable;
  }

  const teamData = await getJson(year + '/constructorstandings.json'); 
  const raceData = await getJson(year + '/last/results.json');

  standings.season = table.StandingsLists[0].season;
  standings.round = table.StandingsLists[0].round;
  standings.drivers = table.StandingsLists[0].DriverStandings;
  standings.teams = teamData.MRData.StandingsTable.StandingsLists[0].ConstructorStandings;
  standings.race = raceData.MRData.RaceTable.Races[0];
}

function driversHtml() {
  let html = '';
  for (const item of standings.drivers) {
    const name = item.Driver.givenName + ' ' + item.Driver.familyName;
    const team = item.Constructors[item.Constructors.length - 1];
    const color = COLORS[team.constructorId] || '#888';
    const wikiName = item.Driver.url.split('/wiki/')[1] || '';

    html += `
      <div class="row" style="--c:${color}">
        <span class="big">${safe(item.position)}</span>
        <i></i>
        <span class="photo" data-wiki="${safe(wikiName)}"></span>
        <div>${safe(name)}<br><span class="mute">${safe(team.name)}, ${safe(item.wins)} wins</span></div>
        <span class="big">${safe(item.points)}</span>
      </div>`;
  }
  return html;
}

function teamsHtml() {
  let html = '';
  for (const item of standings.teams) {
    const team = item.Constructor;
    const color = COLORS[team.constructorId] || '#888';

    html += `
      <div class="row" style="--c:${color}">
        <span class="big">${safe(item.position)}</span>
        <i></i>
        <span></span>
        <div>${safe(team.name)}<br><span class="mute">${safe(team.nationality)}, ${safe(item.wins)} wins</span></div>
        <span class="big">${safe(item.points)}</span>
      </div>`;
  }
  return html;
}
const wikiCache = {};

async function getWiki(title) {
  if (!wikiCache[title]) {
    const response = await fetch('https://en.wikipedia.org/api/rest_v1/page/summary/' + title);
    wikiCache[title] = response.ok ? await response.json() : {};
  }
  return wikiCache[title];
}

// Fills in photos and team descriptions from Wikipedia
function loadWikipedia() {
  document.querySelectorAll('[data-wiki]').forEach(async (box) => {
    if (!box.dataset.wiki) return;
    try {
      const info = await getWiki(box.dataset.wiki);
      if (info.thumbnail) {
        box.style.backgroundImage = 'url("' + info.thumbnail.source + '")';
      }
    } catch (error) {
      console.error(error);
    }
  });

  document.querySelectorAll('[data-about]').forEach(async (box) => {
    if (!box.dataset.about) return;
    try {
      const info = await getWiki(box.dataset.about);
      box.textContent = info.extract || '';
    } catch (error) {
      console.error(error);
    }
  });
}

function teamCardsHtml() {
  let html = '<div class="grid">';

  for (const item of standings.teams) {
    const team = item.Constructor;
    const color = COLORS[team.constructorId] || '#888';
    const teamWiki = team.url.split('/wiki/')[1] || '';

    // Find the drivers who drive for this team
    let people = '';
    for (const d of standings.drivers) {
      const lastTeam = d.Constructors[d.Constructors.length - 1];
      if (lastTeam.constructorId !== team.constructorId) continue;

      const name = d.Driver.givenName + ' ' + d.Driver.familyName;
      const wikiName = d.Driver.url.split('/wiki/')[1] || '';

      people += `
        <div class="drv">
          <span class="photo" data-wiki="${safe(wikiName)}"></span>
          <div>
            <b>${safe(name)}</b><br>
            Car ${safe(d.Driver.permanentNumber || '-')}, ${safe(d.Driver.nationality)}<br>
            Born ${safe(d.Driver.dateOfBirth)}<br>
            P${safe(d.position)}, ${safe(d.points)} points, ${safe(d.wins)} wins
          </div>
        </div>`;
    }

    html += `
      <article class="team" style="--c:${color}">
        <h3>${safe(team.name)}</h3>
        <p class="mute">${safe(team.nationality)}. P${safe(item.position)}, ${safe(item.points)} points, ${safe(item.wins)} wins</p>
        <p class="about" data-about="${safe(teamWiki)}"></p>
        ${people}
      </article>`;
  }

  return html + '</div>';
}

function raceHtml() {
  const race = standings.race;
  if (!race) {
    return '<p class="mute">No race results yet.</p>';
  }

  const circuit = race.Circuit;
  let html = `
    <p>
      Round ${safe(race.round)}, ${safe(race.date)}<br>
      ${safe(circuit.circuitName)}, ${safe(circuit.Location.locality)}, ${safe(circuit.Location.country)}
    </p>`;

  // Find the driver with the fastest lap (rank 1)
  for (const r of race.Results) {
    if (r.FastestLap && r.FastestLap.rank === '1') {
      html += `<p><b>Fastest lap:</b> ${safe(r.Driver.familyName)}, ${safe(r.FastestLap.Time.time)} on lap ${safe(r.FastestLap.lap)}</p>`;
    }
  }

  html += `
    <div class="scroll">
      <table>
        <tr>
          <th>Pos</th><th>Driver</th><th>Team</th><th>Grid</th><th>Laps</th><th>Time or status</th><th>Points</th>
        </tr>`;

  for (const r of race.Results) {
    const name = r.Driver.givenName + ' ' + r.Driver.familyName;
    const result = r.Time ? r.Time.time : r.status;
    const grid = r.grid === '0' ? 'Pit lane' : r.grid;

    html += `
        <tr>
          <td>${safe(r.positionText)}</td>
          <td>${safe(name)}</td>
          <td>${safe(r.Constructor.name)}</td>
          <td>${safe(grid)}</td>
          <td>${safe(r.laps)}</td>
          <td>${safe(result)}</td>
          <td>${safe(r.points)}</td>
        </tr>`;
  }

  return html + '</table></div>';
}

function render() {
  const title = document.getElementById('title');
  const list = document.getElementById('list');

  if (currentView === 'drivers') {
    title.textContent = 'Driver leaderboard';
    list.innerHTML = driversHtml();
  } else if (currentView === 'constructors') {
    title.textContent = 'Constructor leaderboard';
    list.innerHTML = teamsHtml();
  } else if (currentView === 'race') {
    title.textContent = standings.race ? standings.race.raceName : 'Latest race';
    list.innerHTML = raceHtml();
  } else {
    title.textContent = 'Teams and drivers';
    list.innerHTML = teamCardsHtml();
  }

  loadWikipedia();
}

// Make the three buttons work
const buttons = document.querySelectorAll('nav button');
buttons.forEach((button) => {
  button.addEventListener('click', () => {
    currentView = button.dataset.view;
    buttons.forEach((b) => b.setAttribute('aria-pressed', b === button));
    render();
  });
});

async function start() {
  const status = document.getElementById('status');
  try {
    await loadData();
    status.textContent = standings.season + ' season, after round ' + standings.round;
    render();
  } catch (error) {
    console.error(error);
    status.textContent = 'Could not load the standings. Check your internet and refresh.';
  }
}

start();