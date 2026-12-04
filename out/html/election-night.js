(function() {
  'use strict';

  var pollClosings = {
    7:  ['GA','IN','KY','SC','VT','VA'],
    8:  ['NC','OH','WV','AL','CT','DE','DC','FL','IL','ME','MD','MA','MS','MO','NH','NJ','OK','PA','RI','TN'],
    9:  ['AZ','CO','IA','KS','LA','MI','MN','NE','NM','NY','ND','SD','TX','WI','WY'],
    10: ['MT','NV','UT'],
    11: ['CA','ID','OR','WA'],
    12: ['HI'],
    13: ['AK']
  };

  var svgUrls = [
    'img/Blank_US_Map_(states_only).svg',
    'Blank_US_Map_(states_only).svg',
    'https://' + 'upload.wikimedia.' + 'org/wikipedia/commons/1/1a/Blank_US_Map_%28states_only%29.svg'
  ];

  var enState = null;
  var autoTimer = null;
  var cachedSvgText = null;

  function getQ() {
    var ui = window.dendryUI;
    return (ui && ui.dendryEngine && ui.dendryEngine.state && ui.dendryEngine.state.qualities) || null;
  }

  function formatHour(h) {
    if (h === 12) return '12:00 AM ET';
    if (h > 12) return (h - 12) + ':00 AM ET';
    return h + ':00 PM ET';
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

      var noise = (Math.random() - 0.5) * 2.8;
      var trueDem = Math.max(2, Math.min(98, Number(p.dem) + buff + noise));
      var trueMargin = +(trueDem - (100 - trueDem)).toFixed(2);

      var earlySkew = (['PA','MI','WI','OH'].indexOf(code) !== -1) ? -5.5 : (['AZ','FL','NC','GA','VA'].indexOf(code) !== -1 ? 3.8 : 0);

      var closeHr = 8;
      Object.keys(pollClosings).forEach(function(hr) {
        if (pollClosings[hr].indexOf(code) !== -1) closeHr = Number(hr);
      });

      statesObj[code] = {
        code: code,
        name: p.name,
        ev: Number(p.ev) || 1,
        closeHr: closeHr,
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
      hour: 7,
      states: statesObj,
      log: ['7:00 PM ET — First polls close on the East Coast. Vote counting is underway.'],
      raceCalled: null,
      demCand: mode === 'pres' ? (presCands.dem || 'Democrat') : 'Democrats',
      repCand: mode === 'pres' ? (presCands.rep || 'Republican') : 'Republicans',
      baseDemSeats: (mode === 'midterm') ? (yr >= 2023 ? 28 : 36) : 0,
      baseRepSeats: (mode === 'midterm') ? (yr >= 2023 ? 39 : 30) : 0
    };
  }

  function advanceOneHour() {
    if (!enState) return;
    var newlyCalled = [];

    Object.keys(enState.states).forEach(function(code) {
      var st = enState.states[code];
      if (enState.hour < st.closeHr) return;

      var hrsOpen = enState.hour - st.closeHr;
      if (hrsOpen === 0) st.reporting = Math.min(100, Math.round(14 + Math.random() * 14));
      else if (hrsOpen === 1) st.reporting = Math.min(100, st.reporting + Math.round(28 + Math.random() * 15));
      else if (hrsOpen === 2) st.reporting = Math.min(100, st.reporting + Math.round(26 + Math.random() * 14));
      else if (hrsOpen === 3) st.reporting = Math.min(100, st.reporting + Math.round(18 + Math.random() * 10));
      else st.reporting = 100;

      var remFrac = (100 - st.reporting) / 100;
      st.curMargin = +(st.trueMargin + (st.earlySkew * remFrac)).toFixed(2);

      if (!st.called) {
        var absTrue = Math.abs(st.trueMargin);
        var absCur = Math.abs(st.curMargin);
        var threshold = st.reporting >= 98 ? 0 : (remFrac * 18);
        if ((hrsOpen === 0 && absTrue >= 13) || (st.reporting >= 35 && absCur > threshold && Math.sign(st.curMargin) === Math.sign(st.trueMargin))) {
          st.called = st.trueMargin >= 0 ? 'DEM' : 'REP';
          newlyCalled.push(st);
        }
      }
    });

    if (newlyCalled.length > 0) {
      if (enState.mode === 'gov') {
        newlyCalled.forEach(function(s) {
          var winnerName = s.called === 'DEM' ? s.demCand : s.repCand;
          enState.log.unshift(formatHour(enState.hour) + ' — PROJECTION: ' + winnerName + ' wins ' + s.name + ' Governor.');
        });
      } else {
        var dCalls = newlyCalled.filter(function(s) { return s.called === 'DEM'; }).map(function(s) { return s.name; });
        var rCalls = newlyCalled.filter(function(s) { return s.called === 'REP'; }).map(function(s) { return s.name; });
        if (dCalls.length) enState.log.unshift(formatHour(enState.hour) + ' — PROJECTION: ' + enState.demCand + ' wins ' + dCalls.join(', ') + '.');
        if (rCalls.length) enState.log.unshift(formatHour(enState.hour) + ' — PROJECTION: ' + enState.repCand + ' wins ' + rCalls.join(', ') + '.');
      }
    } else {
      enState.log.unshift(formatHour(enState.hour) + ' — New batches of precincts report across key states.');
    }

    checkOverallCall();
    if (enState.hour < 16) enState.hour += 1;
  }

  function checkOverallCall() {
    var totals = getTotals();
    var totalRaces = Object.keys(enState.states).length;

    if (!enState.raceCalled) {
      if (enState.mode === 'gov') {
        if (totals.demCalled + totals.repCalled >= totalRaces) {
          enState.raceCalled = totals.demCalled >= totals.repCalled ? 'DEM' : 'REP';
          enState.log.unshift('FINAL CALL: All ' + enState.year + ' gubernatorial contests have been projected.');
        }
      } else {
        var target = enState.mode === 'pres' ? 270 : 51;
        if (totals.demCalled >= target) {
          enState.raceCalled = 'DEM';
          enState.log.unshift('BREAKING CALL: ' + enState.demCand.toUpperCase() + ' WINS ' + (enState.mode === 'pres' ? 'THE PRESIDENCY!' : 'SENATE MAJORITY!'));
        } else if (totals.repCalled >= target) {
          enState.raceCalled = 'REP';
          enState.log.unshift('BREAKING CALL: ' + enState.repCand.toUpperCase() + ' WINS ' + (enState.mode === 'pres' ? 'THE PRESIDENCY!' : 'SENATE MAJORITY!'));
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
    svg.style.cssText = 'width:240px;height:auto;display:block;margin:0 auto;';

    var makeEl = function(tag, attrs) {
      var el = document.createElementNS(ns, tag);
      Object.keys(attrs).forEach(function(k) { el.setAttribute(k, attrs[k]); });
      return el;
    };
svg.appendChild(makeEl('path', { d: 'M 20 125 A 110 110 0 0 1 130 15', fill: 'none', stroke: '#135087', 'stroke-width': '16' }));
svg.appendChild(makeEl('path', { d: 'M 130 15 A 110 110 0 0 1 240 125', fill: 'none', stroke: '#991b1b', 'stroke-width': '16' }));
svg.appendChild(makeEl('path', { d: 'M 95 21 A 110 110 0 0 1 165 21', fill: 'none', stroke: '#d4d4d4', 'stroke-width': '16' }));
var jitter = (enState.raceCalled ? 0 : (Math.random() - 0.5) * 3.5);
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
function renderModal() {
var modal = document.getElementById('nyt-election-night-modal');
if (!modal) {
modal = document.createElement('div');
modal.id = 'nyt-election-night-modal';
document.body.appendChild(modal);
}
modal.style.cssText =
'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,0.75);display:flex;align-items:center;justify-content:center;padding:16px;';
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
var timeBadge = document.createElement('div');
timeBadge.innerHTML = 'ELECTION NIGHT LIVE' + formatHour(enState.hour) + ' · November ' + enState.year + '';
topBar.appendChild(timeBadge);
var btnGroup = document.createElement('div');
btnGroup.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;';
var nextHrBtn = document.createElement('button');
nextHrBtn.type = 'button';
nextHrBtn.textContent = 'Advance 1 Hour →';
nextHrBtn.style.cssText = 'background:#121212;color:#fff;border:none;padding:6px 12px;font-weight:700;cursor:pointer;border-radius:2px;';
nextHrBtn.onclick = function() {
advanceOneHour();
renderModal();
};
var autoBtn = document.createElement('button');
autoBtn.type = 'button';
autoBtn.textContent = autoTimer ? 'Pause Auto-Play ⏸' : 'Auto-Play (2s/hr) ▶';
autoBtn.style.cssText = 'background:#ffffff;color:#121212;border:1px solid #121212;padding:6px 12px;font-weight:600;cursor:pointer;border-radius:2px;';
autoBtn.onclick = function() {
if (autoTimer) {
clearInterval(autoTimer);
autoTimer = null;
renderModal();
} else {
autoTimer = setInterval(function() {
if (!enState || enState.raceCalled || enState.hour >= 16) {
clearInterval(autoTimer);
autoTimer = null;
} else {
advanceOneHour();
}
renderModal();
}, 2000);
renderModal();
}
};
var skipBtn = document.createElement('button');
skipBtn.type = 'button';
skipBtn.textContent = 'Skip to Final Results ⏭';
skipBtn.style.cssText = 'background:#f3f4f6;color:#121212;border:1px solid #999;padding:6px 12px;font-weight:600;cursor:pointer;border-radius:2px;';
skipBtn.onclick = function() {
if (autoTimer) { clearInterval(autoTimer); autoTimer = null; }
while (enState.hour <= 15) advanceOneHour();
Object.keys(enState.states).forEach(function(c) {
var s = enState.states[c];
s.reporting = 100;
s.curMargin = s.trueMargin;
s.called = s.trueMargin >= 0 ? 'DEM' : 'REP';
});
checkOverallCall();
renderModal();
};
btnGroup.appendChild(nextHrBtn);
btnGroup.appendChild(autoBtn);
btnGroup.appendChild(skipBtn);
if (enState.raceCalled) {
var doneBtn = document.createElement('button');
doneBtn.type = 'button';
doneBtn.textContent = 'Continue Game ✓';
doneBtn.style.cssText = 'background:#15803d;color:#fff;border:none;padding:6px 14px;font-weight:700;cursor:pointer;border-radius:2px;';
doneBtn.onclick = function() {
if (autoTimer) { clearInterval(autoTimer); autoTimer = null; }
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
h1.style.cssText = 'font-size:2.1em;margin:0 0 12px 0;line-height:1.12;';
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
// Scoreboard + NYT Needle Row
var topGrid = document.createElement('div');
topGrid.style.cssText = 'display:grid;grid-template-columns:1fr 265px;gap:20px;align-items:center;margin-bottom:16px;';
var scoreBox = document.createElement('div');
scoreBox.style.cssText = 'font-family:-apple-system,sans-serif;';
var barDenominator = enState.mode === 'pres' ? 538 : enState.mode === 'midterm' ? 100 : Math.max(1, totalRaces);
scoreBox.innerHTML =
'' +
'' + totals.demCalled + '' + enState.demCand + (enState.raceCalled === 'DEM' && enState.mode !== 'gov' ? ' ✓' : '') + '' +
'' + totals.repCalled + '' + (enState.raceCalled === 'REP' && enState.mode !== 'gov' ? '✓ ' : '') + enState.repCand + '' +
'' +
'' +
'' +
(enState.mode !== 'gov' ? '' : '') +
'' +
'' +
'' + (enState.mode === 'gov' ? (totals.demCalled + totals.repCalled) + ' OF ' + target + ' RACES CALLED' : target + ' TO WIN') + '';
var needleBox = document.createElement('div');
needleBox.style.cssText = 'border:1px solid #d1d5db;background:#faf9f6;padding:8px 10px;text-align:center;font-family:-apple-system,sans-serif;';
var probLabel = totals.demWinProb > 55
? ('' + totals.demWinProb + '% ' + enState.demCand + '')
: totals.demWinProb < 45
? ('' + (100 - totals.demWinProb) + '% ' + enState.repCand + '')
: 'Tossup';
var nTitle = document.createElement('div');
nTitle.style.cssText = 'font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;margin-bottom:2px;';
nTitle.textContent = 'NYT Live Forecast Needle';
needleBox.appendChild(nTitle);
needleBox.appendChild(buildNytNeedleSvg(totals.demWinProb));
var nSub = document.createElement('div');
nSub.style.cssText = 'font-size:12.5px;margin-top:2px;';
nSub.innerHTML = probLabel + ' · Est. ' + totals.demProj + '–' + totals.repProj;
needleBox.appendChild(nSub);
topGrid.appendChild(scoreBox);
topGrid.appendChild(needleBox);
sheet.appendChild(topGrid);
// Map + Live Ticker Split
var bodyGrid = document.createElement('div');
bodyGrid.style.cssText = 'display:grid;grid-template-columns:1.6fr 1fr;gap:18px;align-items:start;';
var mapWrap = document.createElement('div');
mapWrap.style.cssText = 'border:1px solid #e5e7eb;padding:8px;min-height:280px;';
bodyGrid.appendChild(mapWrap);
var feedWrap = document.createElement('div');
feedWrap.style.cssText = 'border:1px solid #d1d5db;background:#faf9f6;padding:10px 12px;max-height:360px;overflow-y:auto;font-family:-apple-system,sans-serif;font-size:12.5px;';
feedWrap.innerHTML = 'LIVE DISPATCHES & CALLS' +
enState.log.map(function(entry) {
var isCall = entry.indexOf('PROJECTION:') !== -1 || entry.indexOf('BREAKING CALL:') !== -1 || entry.indexOf('FINAL CALL:') !== -1;
return '' + entry + '';
}).join('');
bodyGrid.appendChild(feedWrap);
sheet.appendChild(bodyGrid);
// Render U.S. SVG with interactive hover tooltips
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
// Default all states to light inactive gray
svg.querySelectorAll('path,circle,polygon').forEach(function(p) {
p.style.setProperty('fill', '#e5e7eb', 'important');
p.style.setProperty('stroke', '#ffffff', 'important');
p.style.setProperty('stroke-width', '0.8px', 'important');
});
Object.keys(enState.states).forEach(function(code) {
var st = enState.states[code];
var el = svg.querySelector('#' + code) || svg.querySelector('#' + code.toLowerCase());
if (!el) return;
var col = '#d1d5db'; // Active race, polls still open
if (st.called === 'DEM') col = '#135087';
else if (st.called === 'REP') col = '#991b1b';
else if (st.reporting > 0) col = st.curMargin >= 0 ? '#93c5fd' : '#fca5a5';
el.style.setProperty('fill', col, 'important');
el.style.cursor = 'pointer';
el.querySelectorAll('path,circle,polygon').forEach(function(p) {
p.style.setProperty('fill', col, 'important');
});
el.onpointerenter = function(e) {
var statusText = st.reporting === 0
? 'Polls close at ' + formatHour(st.closeHr)
: (st.called ? ('CALLED: ' + (st.called === 'DEM' ? st.demCand : st.repCand) + '') : 'Too early to call');
var dPct = +(50 + st.curMargin / 2).toFixed(1);
var rPct = +(100 - dPct).toFixed(1);
tip.innerHTML =
'' + st.name + (enState.mode === 'pres' ? ' (' + st.ev + ' EV)' : '') + '' +
'Reporting: ' + st.reporting + '% · ' + statusText + '' +
(st.reporting > 0
? '' + st.demCand + ': ' + dPct + '%' +
'' + st.repCand + ': ' + rPct + '%'
: '');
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
if (autoTimer) { clearInterval(autoTimer); autoTimer = null; }
enState = initElectionData(mode || 'pres');
if (!enState) return;
advanceOneHour();
renderModal();
};
})();