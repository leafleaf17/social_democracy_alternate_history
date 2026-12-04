(function() {
  'use strict';

  // Poll closing times in minutes from 7:00 PM ET (0 = 7:00 PM, 30 = 7:30 PM, 60 = 8:00 PM, etc.)
  var pollClosingMins = {
    0:   ['GA','IN','KY','SC','VT','VA'],
    30:  ['NC','OH','WV'],
    60:  ['AL','CT','DE','DC','FL','IL','ME','MD','MA','MS','MO','NH','NJ','OK','PA','RI','TN'],
    90:  ['AR'],
    120: ['AZ','CO','IA','KS','LA','MI','MN','NE','NM','NY','ND','SD','TX','WI','WY'],
    180: ['MT','NV','UT'],
    240: ['CA','ID','OR','WA'],
    300: ['HI'],
    360: ['AK']
  };

  var svgUrls = [
    'img/Blank_US_Map_(states_only).svg',
    'Blank_US_Map_(states_only).svg',
    'https://' + 'upload.wikimedia.' + 'org/wikipedia/commons/1/1a/Blank_US_Map_%28states_only%29.svg'
  ];

  var enState = null;
  var clockTimer = null;
  var cachedSvgText = null;

  function getQ() {
    var ui = window.dendryUI;
    return (ui && ui.dendryEngine && ui.dendryEngine.state && ui.dendryEngine.state.qualities) || null;
  }

  function formatTime(minsFrom7) {
    var totalMins = (19 * 60) + minsFrom7;
    var hr24 = Math.floor(totalMins / 60) % 24;
    var min = totalMins % 60;
    var ampm = hr24 >= 12 ? 'PM' : 'AM';
    var hr12 = hr24 % 12;
    if (hr12 === 0) hr12 = 12;
    var minStr = min < 10 ? '0' + min : String(min);
    return hr12 + ':' + minStr + ' ' + ampm + ' ET';
  }

  function findStateShape(svg, code, name) {
    var byId = svg.querySelector('#' + code) || svg.querySelector('#' + code.toLowerCase());
    if (byId) return byId;
    var targetCode = code.toLowerCase();
    var targetName = (name || '').toLowerCase();
    var candidates = svg.querySelectorAll('path, g, circle, polygon');
    for (var i = 0; i < candidates.length; i++) {
      var el = candidates[i];
      var id = (el.getAttribute('id') || '').toLowerCase();
      var label = (el.getAttribute('inkscape:label') || el.getAttribute('data-name') || '').toLowerCase();
      var cls = (el.getAttribute('class') || '').toLowerCase().split(/\s+/);
      if (id === targetCode || id === targetName || label === targetCode || label === targetName || cls.indexOf(targetCode) !== -1) {
        return el;
      }
    }
    return null;
  }

  function initElectionData(mode) {
    var q = getQ();
    if (!q) return null;
    if (typeof window.simulate_polling === 'function') window.simulate_polling();

    var yr = Number(q.year) || 2024;
    var activeSenate = (yr >= 2023)
      ? (q.senate_races_2024 || ['AZ','CA','CT','DE','FL','HI','IN','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NJ','NM','NY','ND','OH','PA','RI','TN','TX','UT','VT','VA','WA','WV','WI','WY'])
      : (q.senate_races_2022 || ['AL','AK','AZ','AR','CA','CO','CT','FL','GA','HI','ID','IL','IN','IA','KS','KY','LA','MD','MO','NV','NH','NY','NC','ND','OH','OK','OR','PA','SC','SD','UT','VT','WA','WI']);

    var govMap = q.gov_races || {
      2021: ['NJ', 'VA'],
      2022: ['AL','AK','AZ','AR','CA','CO','CT','FL','GA','HI','ID','IL','IA','KS','ME','MD','MA','MI','MN','NE','NV','NH','NM','NY','OH','OK','OR','PA','RI','SC','SD','TN','TX','VT','WI','WY'],
      2023: ['KY', 'LA', 'MS']
    };
    var activeGov = govMap[yr] || ['NJ', 'VA'];
    var presCands = (q.candidates && q.candidates.pres) || { dem: 'Democrat', rep: 'Republican' };

    var statesObj = {};
    Object.keys(q.polling || {}).forEach(function(code) {
      var p = q.polling[code];
      if (mode === 'midterm' && activeSenate.indexOf(code) === -1) return;
      if (mode === 'gov' && activeGov.indexOf(code) === -1) return;

      var buff = 0;
      var cands = { dem: 'Democrat', rep: 'Republican' };

      if (mode === 'pres') {
        cands = presCands;
      } else if (mode === 'midterm') {
        buff += Number(q.nat_senate_buff || 0);
        if (q.senate_buffs && q.senate_buffs[code]) buff += Number(q.senate_buffs[code]);
        if (q.candidates && q.candidates.senate && q.candidates.senate[code]) cands = q.candidates.senate[code];
      } else if (mode === 'gov') {
        if (q.gov_buffs && q.gov_buffs[code]) buff += Number(q.gov_buffs[code]);
        if (q.candidates && q.candidates.gov && q.candidates.gov[code]) cands = q.candidates.gov[code];
      }

      var noise = (Math.random() - 0.5) * 2.6;
      var trueDem = Math.max(2, Math.min(98, Number(p.dem) + buff + noise));
      var trueMargin = +(trueDem - (100 - trueDem)).toFixed(2);
      var earlySkew = (['PA','MI','WI','OH'].indexOf(code) !== -1) ? -5.5 : (['AZ','FL','NC','GA','VA'].indexOf(code) !== -1 ? 3.8 : 0);

      var closeMin = 60;
      Object.keys(pollClosingMins).forEach(function(mKey) {
        if (pollClosingMins[mKey].indexOf(code) !== -1) closeMin = Number(mKey);
      });

      statesObj[code] = {
        code: code,
        name: p.name,
        ev: Number(p.ev) || 1,
        closeMin: closeMin,
        trueDem: trueDem,
        trueMargin: trueMargin,
        earlySkew: earlySkew,
        reporting: 0,
        curMargin: 0,
        called: null,
        demCand: (cands.dem && cands.dem !== 'Generic Democrat') ? cands.dem : 'Democrat',
        repCand: (cands.rep && cands.rep !== 'Generic Republican') ? cands.rep : 'Republican'
      };
    });

    return {
      mode: mode,
      year: yr,
      mins: 0, // 0 = 7:00 PM ET
      running: false,
      started: false,
      states: statesObj,
      log: [{ time: '7:00 PM ET', text: 'Polls are beginning to close on the East Coast. Click "Start Election Night" to begin live coverage.', type: 'info' }],
      raceCalled: null,
      demCand: mode === 'pres' ? (presCands.dem || 'Democrat') : 'Democrats',
      repCand: mode === 'pres' ? (presCands.rep || 'Republican') : 'Republicans',
      baseDemSeats: (mode === 'midterm') ? (yr >= 2023 ? 28 : 36) : 0,
      baseRepSeats: (mode === 'midterm') ? (yr >= 2023 ? 39 : 30) : 0
    };
  }

  function advanceMinutes(stepMins) {
    if (!enState) return;
    var prevMins = enState.mins;
    enState.mins = Math.min(480, enState.mins + stepMins); // Cap at 3:00 AM ET
    var newlyCalled = [];
    var newlyClosed = [];

    Object.keys(enState.states).forEach(function(code) {
      var st = enState.states[code];
      if (enState.mins < st.closeMin) return;

      if (prevMins < st.closeMin || (prevMins === 0 && st.closeMin === 0 && st.reporting === 0)) {
        newlyClosed.push(st.name);
      }

      var minsOpen = enState.mins - st.closeMin;
      // Smoothly ramp reporting from 5% at poll close up to 100% over ~180 minutes
      var targetRep = Math.min(100, Math.round(5 + (minsOpen / 185) * 95));
      if (targetRep > st.reporting) {
        st.reporting = targetRep;
      }

      var remFrac = (100 - st.reporting) / 100;
      st.curMargin = +(st.trueMargin + (st.earlySkew * remFrac)).toFixed(2);

      if (!st.called) {
        var absTrue = Math.abs(st.trueMargin);
        var absCur = Math.abs(st.curMargin);
        var threshold = st.reporting >= 98 ? 0 : (remFrac * 18);
        if ((minsOpen <= 2 && absTrue >= 13) || (st.reporting >= 30 && absCur > threshold && Math.sign(st.curMargin) === Math.sign(st.trueMargin))) {
          st.called = st.trueMargin >= 0 ? 'DEM' : 'REP';
          newlyCalled.push(st);
        }
      }
    });

    var timeStr = formatTime(enState.mins);

    if (newlyClosed.length > 0) {
      enState.log.unshift({
        time: timeStr,
        text: 'Polls close in ' + newlyClosed.join(', ') + '.',
        type: 'info'
      });
    }

    if (newlyCalled.length > 0) {
      if (enState.mode === 'gov') {
        newlyCalled.forEach(function(s) {
          var winnerName = s.called === 'DEM' ? s.demCand : s.repCand;
          enState.log.unshift({
            time: timeStr,
            text: 'PROJECTION: ' + winnerName + ' wins ' + s.name + ' Governor.',
            type: s.called
          });
        });
      } else {
        var dCalls = newlyCalled.filter(function(s) { return s.called === 'DEM'; }).map(function(s) { return s.name; });
        var rCalls = newlyCalled.filter(function(s) { return s.called === 'REP'; }).map(function(s) { return s.name; });
        if (dCalls.length) {
          enState.log.unshift({
            time: timeStr,
            text: 'PROJECTION: ' + enState.demCand + ' wins ' + dCalls.join(', ') + '.',
            type: 'DEM'
          });
        }
        if (rCalls.length) {
          enState.log.unshift({
            time: timeStr,
            text: 'PROJECTION: ' + enState.repCand + ' wins ' + rCalls.join(', ') + '.',
            type: 'REP'
          });
        }
      }
    }

    checkOverallCall(timeStr);
    if (enState.log.length > 40) enState.log.length = 40;
  }

  function checkOverallCall(timeStr) {
    var totals = getTotals();
    var totalRaces = Object.keys(enState.states).length;

    if (!enState.raceCalled) {
      if (enState.mode === 'gov') {
        if (totals.demCalled + totals.repCalled >= totalRaces) {
          enState.raceCalled = totals.demCalled >= totals.repCalled ? 'DEM' : 'REP';
          enState.log.unshift({
            time: timeStr || formatTime(enState.mins),
            text: 'FINAL CALL: All ' + enState.year + ' gubernatorial races have been projected.',
            type: enState.raceCalled
          });
        }
      } else {
        var target = enState.mode === 'pres' ? 270 : 51;
        if (totals.demCalled >= target) {
          enState.raceCalled = 'DEM';
          enState.log.unshift({
            time: timeStr || formatTime(enState.mins),
            text: 'BREAKING CALL: ' + enState.demCand.toUpperCase() + ' WINS ' + (enState.mode === 'pres' ? 'THE PRESIDENCY!' : 'SENATE MAJORITY!'),
            type: 'DEM'
          });
        } else if (totals.repCalled >= target) {
          enState.raceCalled = 'REP';
          enState.log.unshift({
            time: timeStr || formatTime(enState.mins),
            text: 'BREAKING CALL: ' + enState.repCand.toUpperCase() + ' WINS ' + (enState.mode === 'pres' ? 'THE PRESIDENCY!' : 'SENATE MAJORITY!'),
            type: 'REP'
          });
}
}
}
}
function getTotals() {
var demCalled = enState.baseDemSeats;
var repCalled = enState.baseRepSeats;
var demProj = enState.baseDemSeats;
var repProj = enState.baseRepSeats;
Object.keys(enState.states).forEach(function(code) {
var st = enState.states[code];
var val = enState.mode === 'pres' ? st.ev : 1;
if (st.called === 'DEM') demCalled += val;
else if (st.called === 'REP') repCalled += val;
var estMargin = st.reporting > 0 ? st.curMargin : st.trueMargin;
if (estMargin >= 0) demProj += val;
else repProj += val;
});
var totalRaces = Object.keys(enState.states).length;
var target = enState.mode === 'pres' ? 270 : enState.mode === 'midterm' ? 51 : Math.ceil(totalRaces / 2);
var demWinProb = 50;
if (enState.raceCalled === 'DEM') {
demWinProb = 99;
} else if (enState.raceCalled === 'REP') {
demWinProb = 1;
} else if (enState.mode === 'gov') {
var marginSum = 0;
Object.keys(enState.states).forEach(function(c) {
var s = enState.states[c];
marginSum += (s.reporting > 0 ? s.curMargin : s.trueMargin);
});
demWinProb = Math.round(Math.max(4, Math.min(96, 50 + (marginSum / Math.max(1, totalRaces)) * 4.5)));
} else {
var diffFromTarget = demProj - target;
demWinProb = Math.round(Math.max(4, Math.min(96, 50 + diffFromTarget * 1.6)));
}
return {
demCalled: demCalled,
repCalled: repCalled,
demProj: demProj,
repProj: repProj,
demWinProb: demWinProb
};
}
function buildNytNeedleSvg(demWinProb) {
var ns = 'http://' + 'www.' + 'w3.org/2000/svg';
var svg = document.createElementNS(ns, 'svg');
svg.setAttribute('viewBox', '0 0 260 145');
svg.style.cssText = 'width:235px;height:auto;display:block;margin:0 auto;';
var makeEl = function(tag, attrs) {
var el = document.createElementNS(ns, tag);
Object.keys(attrs).forEach(function(k) { el.setAttribute(k, attrs[k]); });
return el;
};
svg.appendChild(makeEl('path', { d: 'M 20 125 A 110 110 0 0 1 130 15', fill: 'none', stroke: '#135087', 'stroke-width': '16' }));
svg.appendChild(makeEl('path', { d: 'M 130 15 A 110 110 0 0 1 240 125', fill: 'none', stroke: '#991b1b', 'stroke-width': '16' }));
svg.appendChild(makeEl('path', { d: 'M 95 21 A 110 110 0 0 1 165 21', fill: 'none', stroke: '#d4d4d4', 'stroke-width': '16' }));
var jitter = (enState.raceCalled || !enState.running) ? 0 : (Math.random() - 0.5) * 3.2;
var angleDeg = ((50 - demWinProb) / 50) * 85 + jitter;
var rad = (angleDeg - 90) * (Math.PI / 180);
var nx = 130 + Math.cos(rad) * 96;
var ny = 125 + Math.sin(rad) * 96;
svg.appendChild(makeEl('line', { x1: '130', y1: '125', x2: nx.toFixed(1), y2: ny.toFixed(1), stroke: '#121212', 'stroke-width': '3.5', 'stroke-linecap': 'round' }));
svg.appendChild(makeEl('circle', { cx: '130', cy: '125', r: '6', fill: '#121212' }));
return svg;
}
function loadMapSvgText(callback) {
if (cachedSvgText) {
callback(cachedSvgText);
return;
}
var tryUrl = function(idx) {
if (idx >= svgUrls.length) return;
fetch(svgUrls[idx])
.then(function(r) { if (!r.ok) throw new Error(r.status); return r.text(); })
.then(function(txt) { cachedSvgText = txt; callback(txt); })
.catch(function() { tryUrl(idx + 1); });
};
tryUrl(0);
}
function startClock() {
if (clockTimer) clearInterval(clockTimer);
enState.running = true;
enState.started = true;
advanceMinutes(1);
renderModal();
clockTimer = setInterval(function() {
if (!enState || !enState.running) return;
if (enState.mins >= 480) {
stopClock();
renderModal();
return;
}
advanceMinutes(1);
renderModal();
}, 1000); // 1 minute per real second
}
function stopClock() {
if (clockTimer) {
clearInterval(clockTimer);
clockTimer = null;
}
if (enState) enState.running = false;
}
function renderModal() {
var modal = document.getElementById('nyt-election-night-modal');
if (!modal) {
modal = document.createElement('div');
modal.id = 'nyt-election-night-modal';
document.body.appendChild(modal);
}
modal.style.cssText =
'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,0.78);display:flex;align-items:center;justify-content:center;padding:16px;';
var sheet = modal.querySelector('.en-sheet');
if (!sheet) {
sheet = document.createElement('div');
sheet.className = 'en-sheet';
modal.appendChild(sheet);
}
sheet.style.cssText =
'position:relative;width:min(1140px,96vw);max-height:92vh;overflow-y:auto;background:#ffffff;color:#121212;border:2px solid #121212;padding:18px 24px;font-family:Georgia,"Times New Roman",serif;box-shadow:0 16px 48px rgba(0,0,0,0.6);';
sheet.textContent = '';
var tip = document.createElement('div');
tip.style.cssText =
'display:none;position:absolute;z-index:20;background:#ffffff;color:#121212;border:1.5px solid #121212;padding:7px 10px;font:12.5px/1.4 -apple-system,sans-serif;pointer-events:none;box-shadow:0 4px 12px rgba(0,0,0,0.22);max-width:240px;';
sheet.appendChild(tip);
var totals = getTotals();
var totalRaces = Object.keys(enState.states).length;
var target = enState.mode === 'pres' ? 270 : enState.mode === 'midterm' ? 51 : totalRaces;
// Top Live Bar + Controls
var topBar = document.createElement('div');
topBar.style.cssText = 'display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;border-bottom:1.5px solid #121212;padding-bottom:10px;margin-bottom:14px;font-family:-apple-system,sans-serif;';
var leftStatus = document.createElement('div');
leftStatus.style.cssText = 'display:flex;align-items:center;gap:10px;';
var livePill = document.createElement('span');
livePill.style.cssText = 'background:#c22d2d;color:#ffffff;font-weight:700;font-size:11px;padding:3px 7px;border-radius:2px;letter-spacing:0.05em;';
livePill.textContent = 'ELECTION NIGHT LIVE';
var clockText = document.createElement('strong');
clockText.style.cssText = 'font-size:14px;';
clockText.textContent = formatTime(enState.mins) + ' · November ' + enState.year;
leftStatus.appendChild(livePill);
leftStatus.appendChild(clockText);
topBar.appendChild(leftStatus);
var btnGroup = document.createElement('div');
btnGroup.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;align-items:center;';
// Start / Pause Button
var startPauseBtn = document.createElement('button');
startPauseBtn.type = 'button';
if (!enState.started) {
startPauseBtn.textContent = '▶ Start Election Night';
startPauseBtn.style.cssText = 'background:#c22d2d;color:#ffffff;border:none;padding:6px 14px;font-weight:700;cursor:pointer;border-radius:2px;font-size:13px;';
startPauseBtn.onclick = function() { startClock(); };
} else if (enState.running) {
startPauseBtn.textContent = '⏸ Pause';
startPauseBtn.style.cssText = 'background:#121212;color:#ffffff;border:none;padding:6px 12px;font-weight:700;cursor:pointer;border-radius:2px;';
startPauseBtn.onclick = function() { stopClock(); renderModal(); };
} else {
startPauseBtn.textContent = '▶ Resume (1m/s)';
startPauseBtn.style.cssText = 'background:#135087;color:#ffffff;border:none;padding:6px 12px;font-weight:700;cursor:pointer;border-radius:2px;';
startPauseBtn.onclick = function() { startClock(); };
}
btnGroup.appendChild(startPauseBtn);
var plus15Btn = document.createElement('button');
plus15Btn.type = 'button';
plus15Btn.textContent = '+15 Mins';
plus15Btn.style.cssText = 'background:#ffffff;color:#121212;border:1px solid #121212;padding:6px 10px;font-weight:600;cursor:pointer;border-radius:2px;';
plus15Btn.onclick = function() {
enState.started = true;
advanceMinutes(15);
renderModal();
};
btnGroup.appendChild(plus15Btn);
var plus1HrBtn = document.createElement('button');
plus1HrBtn.type = 'button';
plus1HrBtn.textContent = '+1 Hour';
plus1HrBtn.style.cssText = 'background:#ffffff;color:#121212;border:1px solid #121212;padding:6px 10px;font-weight:600;cursor:pointer;border-radius:2px;';
plus1HrBtn.onclick = function() {
enState.started = true;
advanceMinutes(60);
renderModal();
};
btnGroup.appendChild(plus1HrBtn);
var skipBtn = document.createElement('button');
skipBtn.type = 'button';
skipBtn.textContent = 'Skip to Final Results ⏭';
skipBtn.style.cssText = 'background:#f3f4f6;color:#121212;border:1px solid #888;padding:6px 12px;font-weight:600;cursor:pointer;border-radius:2px;';
skipBtn.onclick = function() {
stopClock();
enState.started = true;
enState.mins = 360;
Object.keys(enState.states).forEach(function(c) {
var s = enState.states[c];
s.reporting = 100;
s.curMargin = s.trueMargin;
s.called = s.trueMargin >= 0 ? 'DEM' : 'REP';
});
checkOverallCall('1:00 AM ET');
renderModal();
};
btnGroup.appendChild(skipBtn);
if (enState.raceCalled) {
var doneBtn = document.createElement('button');
doneBtn.type = 'button';
doneBtn.textContent = 'Continue Game ✓';
doneBtn.style.cssText = 'background:#15803d;color:#ffffff;border:none;padding:6px 14px;font-weight:700;cursor:pointer;border-radius:2px;';
doneBtn.onclick = function() {
stopClock();
var q = getQ();
if (q) {
q.last_election_winner = enState.raceCalled;
if (enState.mode === 'midterm') q.dem_senate_seats = totals.demCalled;
else if (enState.mode === 'pres') q.projected_dem_ev = totals.demCalled;
else if (enState.mode === 'gov') {
q.gov_winners = q.gov_winners || {};
Object.keys(enState.states).forEach(function(c) {
q.gov_winners[c] = enState.states[c].called;
});
}
}
modal.remove();
};
btnGroup.appendChild(doneBtn);
}
topBar.appendChild(btnGroup);
sheet.appendChild(topBar);
// Main Headline
var h1 = document.createElement('h1');
h1.style.cssText = 'font-size:2.1em;margin:0 0 14px 0;line-height:1.12;';
if (enState.mode === 'gov') {
h1.textContent = enState.raceCalled
? (enState.year + ' Gubernatorial Election Results: Final Projections')
: ('Live ' + enState.year + ' Gubernatorial Election Results');
} else if (enState.raceCalled === 'DEM') {
h1.textContent = (enState.mode === 'pres' ? 'Presidential Election Results: ' + enState.demCand + ' Wins' : 'Senate Election Results: Democrats Hold Majority');
} else if (enState.raceCalled === 'REP') {
h1.textContent = (enState.mode === 'pres' ? 'Presidential Election Results: ' + enState.repCand + ' Wins' : 'Senate Election Results: Republicans Win Majority');
} else {
h1.textContent = (enState.mode === 'pres' ? 'Live Presidential Election Results' : 'Live Senate Balance of Power');
}
sheet.appendChild(h1);
// Scoreboard + NYT Needle Row (100% safe DOM elements)
var topGrid = document.createElement('div');
topGrid.style.cssText = 'display:grid;grid-template-columns:1fr 265px;gap:20px;align-items:center;margin-bottom:16px;';
var scoreBox = document.createElement('div');
scoreBox.style.cssText = 'font-family:-apple-system,sans-serif;';
var numsRow = document.createElement('div');
numsRow.style.cssText = 'display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:6px;';
var demColDiv = document.createElement('div');
var demNum = document.createElement('div');
demNum.style.cssText = 'font-size:2.6em;font-weight:800;color:#135087;line-height:1;';
demNum.textContent = String(totals.demCalled);
var demLbl = document.createElement('div');
demLbl.style.cssText = 'font-weight:700;font-size:14px;color:#135087;margin-top:2px;';
demLbl.textContent = enState.demCand + (enState.raceCalled === 'DEM' && enState.mode !== 'gov' ? ' ✓' : '');
demColDiv.appendChild(demNum);
demColDiv.appendChild(demLbl);
var repColDiv = document.createElement('div');
repColDiv.style.cssText = 'text-align:right;';
var repNum = document.createElement('div');
repNum.style.cssText = 'font-size:2.6em;font-weight:800;color:#991b1b;line-height:1;';
repNum.textContent = String(totals.repCalled);
var repLbl = document.createElement('div');
repLbl.style.cssText = 'font-weight:700;font-size:14px;color:#991b1b;margin-top:2px;';
repLbl.textContent = (enState.raceCalled === 'REP' && enState.mode !== 'gov' ? '✓ ' : '') + enState.repCand;
repColDiv.appendChild(repNum);
repColDiv.appendChild(repLbl);
numsRow.appendChild(demColDiv);
numsRow.appendChild(repColDiv);
scoreBox.appendChild(numsRow);
var barDenominator = enState.mode === 'pres' ? 538 : enState.mode === 'midterm' ? 100 : Math.max(1, totalRaces);
var barTrack = document.createElement('div');
barTrack.style.cssText = 'position:relative;width:100%;height:14px;background:#e5e7eb;display:flex;overflow:hidden;border-radius:2px;';
var dBar = document.createElement('div');
dBar.style.cssText = 'width:' + ((totals.demCalled / barDenominator) * 100).toFixed(1) + '%;background:#135087;height:100%;transition:width 0.25s;';
barTrack.appendChild(dBar);
if (enState.mode !== 'gov') {
var midTick = document.createElement('div');
midTick.style.cssText = 'position:absolute;left:50%;top:0;bottom:0;width:2px;background:#121212;';
barTrack.appendChild(midTick);
}
var rBar = document.createElement('div');
rBar.style.cssText = 'margin-left:auto;width:' + ((totals.repCalled / barDenominator) * 100).toFixed(1) + '%;background:#991b1b;height:100%;transition:width 0.25s;';
barTrack.appendChild(rBar);
scoreBox.appendChild(barTrack);
var barCaption = document.createElement('div');
barCaption.style.cssText = 'text-align:center;font-size:11px;font-weight:700;margin-top:4px;letter-spacing:0.04em;';
barCaption.textContent = enState.mode === 'gov'
? (totals.demCalled + totals.repCalled) + ' OF ' + target + ' RACES CALLED'
: '▲ ' + target + ' TO WIN';
scoreBox.appendChild(barCaption);
// Right: NYT Forecast Needle Box
var needleBox = document.createElement('div');
needleBox.style.cssText = 'border:1px solid #d1d5db;background:#faf9f6;padding:8px 10px;text-align:center;font-family:-apple-system,sans-serif;';
var nTitle = document.createElement('div');
nTitle.style.cssText = 'font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;margin-bottom:2px;';
nTitle.textContent = 'NYT Live Forecast Needle';
needleBox.appendChild(nTitle);
needleBox.appendChild(buildNytNeedleSvg(totals.demWinProb));
var nSub = document.createElement('div');
nSub.style.cssText = 'font-size:12.5px;margin-top:2px;';
var probSpan = document.createElement('strong');
if (totals.demWinProb > 55) {
probSpan.style.color = '#135087';
probSpan.textContent = totals.demWinProb + '% ' + enState.demCand;
} else if (totals.demWinProb < 45) {
probSpan.style.color = '#991b1b';
probSpan.textContent = (100 - totals.demWinProb) + '% ' + enState.repCand;
} else {
probSpan.textContent = 'Tossup';
}
nSub.appendChild(probSpan);
nSub.appendChild(document.createTextNode(' · Est. ' + totals.demProj + '–' + totals.repProj));
needleBox.appendChild(nSub);
topGrid.appendChild(scoreBox);
topGrid.appendChild(needleBox);
sheet.appendChild(topGrid);
// Map + Live Ticker Split
var bodyGrid = document.createElement('div');
bodyGrid.style.cssText = 'display:grid;grid-template-columns:1.6fr 1fr;gap:18px;align-items:start;';
var mapWrap = document.createElement('div');
mapWrap.style.cssText = 'border:1px solid #e5e7eb;padding:8px;min-height:280px;background:#ffffff;';
bodyGrid.appendChild(mapWrap);
var feedWrap = document.createElement('div');
feedWrap.style.cssText = 'border:1px solid #d1d5db;background:#faf9f6;padding:10px 12px;max-height:360px;overflow-y:auto;font-family:-apple-system,sans-serif;';
var feedHead = document.createElement('div');
feedHead.style.cssText = 'font-weight:800;font-size:12px;letter-spacing:0.05em;border-bottom:1.5px solid #121212;padding-bottom:6px;margin-bottom:8px;';
feedHead.textContent = 'LIVE DISPATCHES & CALLS';
feedWrap.appendChild(feedHead);
enState.log.forEach(function(item) {
var row = document.createElement('div');
var borderLeft = item.type === 'DEM' ? '3px solid #135087' : item.type === 'REP' ? '3px solid #991b1b' : '3px solid #cccccc';
var bgTint = item.type === 'DEM' ? '#eff6ff' : item.type === 'REP' ? '#fef2f2' : '#ffffff';
row.style.cssText = 'padding:6px 8px;margin-bottom:6px;background:' + bgTint + ';border:1px solid #e5e7eb;border-left:' + borderLeft + ';font-size:12.5px;line-height:1.4;';
var tBadge = document.createElement('div');
tBadge.style.cssText = 'font-size:10.5px;font-weight:700;color:#555555;margin-bottom:2px;';
tBadge.textContent = item.time;
row.appendChild(tBadge);
var msgDiv = document.createElement('div');
if (item.type === 'DEM' || item.type === 'REP') msgDiv.style.fontWeight = '700';
msgDiv.textContent = item.text;
row.appendChild(msgDiv);
feedWrap.appendChild(row);
});
bodyGrid.appendChild(feedWrap);
sheet.appendChild(bodyGrid);
// Render U.S. SVG with findStateShape() + interactive hover tooltips
loadMapSvgText(function(txt) {
var doc = new DOMParser().parseFromString(txt, 'image/svg+xml');
var parsed = doc.querySelector('svg');
if (!parsed) return;
var svg = document.importNode(parsed, true);
svg.removeAttribute('width');
svg.removeAttribute('height');
if (!svg.getAttribute('viewBox')) svg.setAttribute('viewBox', '0 0 959 593');
svg.style.cssText = 'width:100%;height:auto;display:block;';
svg.querySelectorAll('title').forEach(function(t) { t.remove(); });
svg.querySelectorAll('path,circle,polygon').forEach(function(p) {
p.style.setProperty('fill', '#ebebeb', 'important');
p.style.setProperty('stroke', '#ffffff', 'important');
p.style.setProperty('stroke-width', '0.8px', 'important');
});
Object.keys(enState.states).forEach(function(code) {
var st = enState.states[code];
var el = findStateShape(svg, code, st.name);
if (!el) return;
var col = '#cbd5e1'; // Active race, polls open
if (st.called === 'DEM') col = '#135087';
else if (st.called === 'REP') col = '#991b1b';
else if (st.reporting > 0) col = st.curMargin >= 0 ? '#93c5fd' : '#fca5a5';
el.style.setProperty('fill', col, 'important');
el.style.cursor = 'pointer';
el.querySelectorAll('path,circle,polygon').forEach(function(p) {
p.style.setProperty('fill', col, 'important');
});
el.onpointerenter = function(e) {
tip.textContent = '';
var titleDiv = document.createElement('div');
titleDiv.style.cssText = 'font-weight:700;font-size:13.5px;';
titleDiv.textContent = st.name + (enState.mode === 'pres' ? ' (' + st.ev + ' EV)' : '');
tip.appendChild(titleDiv);
var subDiv = document.createElement('div');
subDiv.style.cssText = 'font-size:11.5px;color:#555;margin-bottom:4px;';
var statusText = st.reporting === 0
? 'Polls close at ' + formatTime(st.closeMin)
: (st.called ? ('CALLED: ' + (st.called === 'DEM' ? st.demCand : st.repCand)) : 'Too early to call');
subDiv.textContent = 'Reporting: ' + st.reporting + '% · ' + statusText;
tip.appendChild(subDiv);
if (st.reporting > 0) {
var dPct = +(50 + st.curMargin / 2).toFixed(1);
var rPct = +(100 - dPct).toFixed(1);
var dLine = document.createElement('div');
var dSpan = document.createElement('strong');
dSpan.style.color = '#135087';
dSpan.textContent = st.demCand + ': ';
dLine.appendChild(dSpan);
dLine.appendChild(document.createTextNode(dPct + '%'));
tip.appendChild(dLine);
var rLine = document.createElement('div');
var rSpan = document.createElement('strong');
rSpan.style.color = '#991b1b';
rSpan.textContent = st.repCand + ': ';
rLine.appendChild(rSpan);
rLine.appendChild(document.createTextNode(rPct + '%'));
tip.appendChild(rLine);
}
tip.style.display = 'block';
var r = sheet.getBoundingClientRect();
tip.style.left = Math.min(e.clientX - r.left + 12, r.width - 250) + 'px';
tip.style.top = Math.min(e.clientY - r.top + 12, r.height - 110) + 'px';
};
el.onpointermove = el.onpointerenter;
el.onpointerleave = function() {
tip.style.display = 'none';
};
});
mapWrap.textContent = '';
mapWrap.appendChild(svg);
});
}
window.startElectionNight = function(mode) {
stopClock();
enState = initElectionData(mode || 'pres');
if (!enState) return;
renderModal();
};
})();