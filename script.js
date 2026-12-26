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
const standings = { drivers: [], teams: [], season: '', round: '' };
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

  standings.season = table.StandingsLists[0].season;
  standings.round = table.StandingsLists[0].round;
  standings.drivers = table.StandingsLists[0].DriverStandings;
  standings.teams = teamData.MRData.StandingsTable.StandingsLists[0].ConstructorStandings;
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
const photoCache = {};

async function loadPhotos() {
  const boxes = document.querySelectorAll('[data-wiki]');
  boxes.forEach(async (box) => {
    const title = box.dataset.wiki;
    if (!title) return;
    try {
      if (!photoCache[title]) {
        const response = await fetch('https://en.wikipedia.org/api/rest_v1/page/summary/' + title);
        if (!response.ok) return;
        const info = await response.json();
        photoCache[title] = info.thumbnail ? info.thumbnail.source : '';
      }
      if (photoCache[title]) {
        box.style.backgroundImage = 'url("' + photoCache[title] + '")';
      }
    } catch (error) {
      console.error(error);
    }
  });
}

function render() {
  const title = document.getElementById('title');
  const list = document.getElementById('list');

  if (currentView === 'drivers') {
    title.textContent = 'Driver leaderboard';
    list.innerHTML = driversHtml();
    loadPhotos();
  } else if (currentView === 'constructors') {
    title.textContent = 'Constructor leaderboard';
    list.innerHTML = teamsHtml();
  } else {
    title.textContent = 'Teams';
    list.innerHTML = '<p class="mute">Team details are coming soon.</p>';
  }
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