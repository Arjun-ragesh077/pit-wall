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

async function loadDrivers() {
  const status = document.getElementById('status');
  const list = document.getElementById('list');

  try {
    let data = await getJson('current/driverstandings.json?limit=100');
    let table = data.MRData.StandingsTable;

    // Before the first race of a new season there are no standings yet,
    // so we show last season instead.
    if (table.StandingsLists.length === 0) {
      const lastYear = Number(table.season) - 1;
      data = await getJson(lastYear + '/driverstandings.json?limit=100');
      table = data.MRData.StandingsTable;
    }

    const season = table.StandingsLists[0].season;
    const round = table.StandingsLists[0].round;
    const drivers = table.StandingsLists[0].DriverStandings;

    let html = '';
    for (const item of drivers) {
      const name = item.Driver.givenName + ' ' + item.Driver.familyName;
      const team = item.Constructors[item.Constructors.length - 1];
      const color = COLORS[team.constructorId] || '#888';

      html += `
        <div class="row" style="--c:${color}">
          <span class="big">${safe(item.position)}</span>
          <i></i>
          <span class="photo"></span>
          <div>${safe(name)}<br><span class="mute">${safe(team.name)}, ${safe(item.wins)} wins</span></div>
          <span class="big">${safe(item.points)}</span>
        </div>`;
    }

    list.innerHTML = html;
    status.textContent = season + ' season, after round ' + round;
  } catch (error) {
    console.error(error);
    status.textContent = 'Could not load the standings. Check your internet and refresh.';
  }
}

loadDrivers();