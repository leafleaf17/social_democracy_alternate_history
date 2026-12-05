(function() {
  'use strict';

  var base2020 = {
    AL:-25.5,AK:-10.1,AZ:0.3,AR:-27.6,CA:29.2,CO:13.5,CT:20.1,DE:19.0,DC:86.7,
    FL:-3.4,GA:0.2,HI:29.5,ID:-30.8,IL:17.0,IN:-16.1,IA:-8.2,KS:-14.6,KY:-25.9,
    LA:-18.6,ME:9.1,MD:33.2,MA:33.5,MI:2.8,MN:7.1,MS:-16.5,MO:-15.4,MT:-16.4,
    NE:-19.1,NV:2.4,NH:7.4,NJ:15.9,NM:10.8,NY:23.1,NC:-1.3,ND:-33.4,OH:-8.0,
    OK:-33.1,OR:16.1,PA:1.2,RI:20.8,SC:-11.7,SD:-26.2,TN:-23.2,TX:-5.6,UT:-20.5,
    VT:35.4,VA:10.1,WA:19.2,WV:-38.9,WI:0.6,WY:-43.4
  };

  var stateFips = {
    AL:'01',AK:'02',AZ:'04',AR:'05',CA:'06',CO:'08',CT:'09',DE:'10',DC:'11',
    FL:'12',GA:'13',HI:'15',ID:'16',IL:'17',IN:'18',IA:'19',KS:'20',KY:'21',
    LA:'22',ME:'23',MD:'24',MA:'25',MI:'26',MN:'27',MS:'28',MO:'29',MT:'30',
    NE:'31',NV:'32',NH:'33',NJ:'34',NM:'35',NY:'36',NC:'37',ND:'38',OH:'39',
    OK:'40',OR:'41',PA:'42',RI:'44',SC:'45',SD:'46',TN:'47',TX:'48',UT:'49',
    VT:'50',VA:'51',WA:'53',WV:'54',WI:'55',WY:'56'
  };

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
  var countyData = null;

  function getQ() {
    var ui = window.dendryUI;
    return (ui && ui.dendryEngine && ui.dendryEngine.state && ui.dendryEngine.state.qualities) || null;
  }

  function formatTime(minsFrom7) {
    var totalMins = (19 * 60) + minsFrom7;
    var hr24 = Math.floor(totalMins / 60) % 24;
    var min = totalMins % 60;
    var ampm = hr24 >= 12 ? 'PM' : 'AM';
    var hr12 = hr24 % 12 || 12;
    return hr12 + ':' + (min < 10 ? '0' + min : min) + ' ' + ampm + ' ET';
  }

  function formatMargin(m) {
    var v = Number(m) || 0;
    if (Math.abs(v) < 0.05) return 'Even';
    return (v > 0 ? 'D+' : 'R+') + Math.abs(v).toFixed(1);
  }

  function findStateShape(svg, code, name) {
    var byId = svg.querySelector('#' + code) || svg.querySelector('#' + code.toLowerCase());
    if (byId) return byId;
    var tc = code.toLowerCase(), tn = (name || '').toLowerCase();
    var all = svg.querySelectorAll('path, g, circle, polygon');
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      var id = (el.getAttribute('id') || '').toLowerCase();
      var lbl = (el.getAttribute('inkscape:label') || el.getAttribute('data-name') || '').toLowerCase();
      var cls = (el.getAttribute('class') || '').toLowerCase().split(/\s+/);
      if (id === tc || id === tn || lbl === tc || lbl === tn || cls.indexOf(tc) !== -1) return el;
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
      2021: ['NJ','VA'],
      2022: ['AL','AK','AZ','AR','CA','CO','CT','FL','GA','HI','ID','IL','IA','KS','ME','MD','MA','MI','MN','NE','NV','NH','NM','NY','OH','OK','OR','PA','RI','SC','SD','TN','TX','VT','WI','WY'],
      2023: ['KY','LA','MS']
    };
    var activeGov = govMap[yr] || ['NJ','VA'];
    var presCands = (q.candidates && q.candidates.pres) || { dem: 'Democrat', rep: 'Republican' };

    var statesObj = {};
    Object.keys(q.polling || {}).forEach(function(code) {
      var p = q.polling[code];
      if (mode === 'midterm' && activeSenate.indexOf(code) === -1) return;
      if (mode === 'gov' && activeGov.indexOf(code) === -1) return;

      var buff = 0;
      var cands = { dem: 'Democrat', rep: 'Republican' };
      if (mode === 'pres') cands = presCands;
      else if (mode === 'midterm') {
        buff += Number(q.nat_senate_buff || 0) + Number((q.senate_buffs && q.senate_buffs[code]) || 0);
        if (q.candidates && q.candidates.senate && q.candidates.senate[code]) cands = q.candidates.senate[code];
      } else if (mode === 'gov') {
        buff += Number((q.gov_buffs && q.gov_buffs[code]) || 0);
        if (q.candidates && q.candidates.gov && q.candidates.gov[code]) cands = q.candidates.gov[code];
      }

      var trueDem = Math.max(2, Math.min(98, Number(p.dem) + buff + (Math.random() - 0.5) * 2.6));
      var trueMargin = +(trueDem - (100 - trueDem)).toFixed(2);
      var earlySkew = (['PA','MI','WI','OH'].indexOf(code) !== -1) ? -5.5 : (['AZ','FL','NC','GA','VA'].indexOf(code) !== -1 ? 3.8 : 0);
      var closeMin = 60;
      Object.keys(pollClosingMins).forEach(function(k) {
        if (pollClosingMins[k].indexOf(code) !== -1) closeMin = Number(k);
      });

      var prevM = base2020[code] !== undefined ? base2020[code] : 0;
      statesObj[code] = {
        code: code, name: p.name, ev: Number(p.ev) || 1, closeMin: closeMin,
        trueDem: trueDem, trueMargin: trueMargin, prevMargin: prevM,
        earlySkew: earlySkew, reporting: 0, curMargin: 0, called: null,
        demCand: (cands.dem && cands.dem !== 'Generic Democrat') ? cands.dem : 'Democrat',
        repCand: (cands.rep && cands.rep !== 'Generic Republican') ? cands.rep : 'Republican'
      };
    });

    return {
      mode: mode, year: yr, mins: 0, running: false, started: false,
      viewMode: 'results', // 'results', 'shifts', 'flips'
      zoomState: null,
      states: statesObj,
      log: [{ time: '7:00 PM ET', text: 'Polls are closing on the East Coast. Click "Start Election Night" for live returns.', type: 'info' }],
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
    enState.mins = Math.min(480, enState.mins + stepMins);
    var newlyCalled = [], newlyClosed = [];

    Object.keys(enState.states).forEach(function(code) {
      var st = enState.states[code];
      if (enState.mins < st.closeMin) return;
      if (prevMins < st.closeMin || (prevMins === 0 && st.closeMin === 0 && st.reporting === 0)) newlyClosed.push(st.name);

      var minsOpen = enState.mins - st.closeMin;
      var targetRep = Math.min(100, Math.round(5 + (minsOpen / 185) * 95));
      if (targetRep > st.reporting) st.reporting = targetRep;

      var remFrac = (100 - st.reporting) / 100;
      st.curMargin = +(st.trueMargin + (st.earlySkew * remFrac)).toFixed(2);

      if (!st.called) {
        var threshold = st.reporting >= 98 ? 0 : (remFrac * 18);
        if ((minsOpen <= 2 && Math.abs(st.trueMargin) >= 13) || (st.reporting >= 30 && Math.abs(st.curMargin) > threshold && Math.sign(st.curMargin) === Math.sign(st.trueMargin))) {
          st.called = st.trueMargin >= 0 ? 'DEM' : 'REP';
          newlyCalled.push(st);
        }
      }
    });

    var tStr = formatTime(enState.mins);
    if (newlyClosed.length) enState.log.unshift({ time: tStr, text: 'Polls close in ' + newlyClosed.join(', ') + '.', type: 'info' });

    if (newlyCalled.length) {
      if (enState.mode === 'gov') {
        newlyCalled.forEach(function(s) {
          enState.log.unshift({ time: tStr, text: 'PROJECTION: ' + (s.called === 'DEM' ? s.demCand : s.repCand) + ' wins ' + s.name + ' Governor.', type: s.called });
        });
      } else {
        var dNames = newlyCalled.filter(function(s) { return s.called === 'DEM'; }).map(function(s) { return s.name; });
        var rNames = newlyCalled.filter(function(s) { return s.called === 'REP'; }).map(function(s) { return s.name; });
        if (dNames.length) enState.log.unshift({ time: tStr, text: 'PROJECTION: ' + enState.demCand + ' wins ' + dNames.join(', ') + '.', type: 'DEM' });
        if (rNames.length) enState.log.unshift({ time: tStr, text: 'PROJECTION: ' + enState.repCand + ' wins ' + rNames.join(', ') + '.', type: 'REP' });
      }
    }

    checkOverallCall(tStr);
    if (enState.log.length > 40) enState.log.length = 40;
  }

  function checkOverallCall(tStr) {
    var totals = getTotals();
    var totalRaces = Object.keys(enState.states).length;
    if (enState.raceCalled) return;

    if (enState.mode === 'gov') {
      if (totals.demCalled + totals.repCalled >= totalRaces) {
        enState.raceCalled = totals.demCalled >= totals.repCalled ? 'DEM' : 'REP';
        enState.log.unshift({ time: tStr || formatTime(enState.mins), text: 'FINAL CALL: All ' + enState.year + ' gubernatorial races projected.', type: enState.raceCalled });
      }
    } else {
      var target = enState.mode === 'pres' ? 270 : 51;
      if (totals.demCalled >= target || totals.repCalled >= target) {
        enState.raceCalled = totals.demCalled >= target ? 'DEM' : 'REP';
        var winName = enState.raceCalled === 'DEM' ? enState.demCand : enState.repCand;
        enState.log.unshift({ time: tStr || formatTime(enState.mins), text: 'BREAKING CALL: ' + winName.toUpperCase() + ' WINS ' + (enState.mode === 'pres' ? 'THE PRESIDENCY!' : 'SENATE MAJORITY!'), type: enState.raceCalled });
      }
    }
  }

Use code with caution.
function getTotals() {
var demCalled = enState.baseDemSeats, repCalled = enState.baseRepSeats;
var demProj = enState.baseDemSeats, repProj = enState.baseRepSeats;
var flips = [];
Object.keys(enState.states).forEach(function(code) {
var st = enState.states[code];
var val = enState.mode === 'pres' ? st.ev : 1;
if (st.called === 'DEM') demCalled += val;
else if (st.called === 'REP') repCalled += val;
var estM = st.reporting > 0 ? st.curMargin : st.trueMargin;
if (estM >= 0) demProj += val;
else repProj += val;
if (st.called) {
var prevParty = st.prevMargin >= 0 ? 'DEM' : 'REP';
if (st.called !== prevParty) flips.push(st);
}
});
var totalRaces = Object.keys(enState.states).length;
var target = enState.mode === 'pres' ? 270 : enState.mode === 'midterm' ? 51 : Math.ceil(totalRaces / 2);
var prob = enState.raceCalled === 'DEM' ? 99 : enState.raceCalled === 'REP' ? 1 : 50;
if (!enState.raceCalled) {
if (enState.mode === 'gov') {
var sum = 0;
Object.keys(enState.states).forEach(function(c) {
var s = enState.states[c];
sum += (s.reporting > 0 ? s.curMargin : s.trueMargin);
});
prob = Math.round(Math.max(4, Math.min(96, 50 + (sum / Math.max(1, totalRaces)) * 4.5)));
} else {
prob = Math.round(Math.max(4, Math.min(96, 50 + (demProj - target) * 1.6)));
}
}
return { demCalled: demCalled, repCalled: repCalled, demProj: demProj, repProj: repProj, demWinProb: prob, flips: flips };
}
function buildNytNeedleSvg(prob) {
var ns = 'http://' + 'www.' + 'w3.org/2000/svg';
var svg = document.createElementNS(ns, 'svg');
svg.setAttribute('viewBox', '0 0 260 140');
svg.style.cssText = 'width:220px;height:auto;display:block;margin:0 auto;';
var mk = function(tag, attrs) {
var el = document.createElementNS(ns, tag);
Object.keys(attrs).forEach(function(k) { el.setAttribute(k, attrs[k]); });
return el;
};
svg.appendChild(mk('path', { d: 'M 20 120 A 110 110 0 0 1 130 10', fill: 'none', stroke: '#135087', 'stroke-width': '15' }));
svg.appendChild(mk('path', { d: 'M 130 10 A 110 110 0 0 1 240 120', fill: 'none', stroke: '#991b1b', 'stroke-width': '15' }));
svg.appendChild(mk('path', { d: 'M 95 16 A 110 110 0 0 1 165 16', fill: 'none', stroke: '#d4d4d4', 'stroke-width': '15' }));
var jitter = (enState.raceCalled || !enState.running) ? 0 : (Math.random() - 0.5) * 3.0;
var rad = (((50 - prob) / 50) * 85 + jitter - 90) * (Math.PI / 180);
svg.appendChild(mk('line', { x1: '130', y1: '120', x2: (130 + Math.cos(rad) * 94).toFixed(1), y2: (120 + Math.sin(rad) * 94).toFixed(1), stroke: '#121212', 'stroke-width': '3.2', 'stroke-linecap': 'round' }));
svg.appendChild(mk('circle', { cx: '130', cy: '120', r: '5.5', fill: '#121212' }));
return svg;
}
function simulateStateCounties(st) {
var q = getQ() || {};
var prefix = stateFips[st.code];
if (!prefix || !countyData) return [];
var nat = q.nat_support || {};
var base = q.base_nat_support || { urban: 65, suburban: 50, rural: 33, college: 58, noncollege: 44 };
var tilt = (((nat.geo && nat.geo.urban) || base.urban) - base.urban - (((nat.geo && nat.geo.rural) || base.rural) - base.rural)) * 0.75 +
(((nat.edu && nat.edu.college) || base.college) - base.college - (((nat.edu && nat.edu.noncollege) || base.noncollege) - base.noncollege)) * 0.65;
var list = [], wSum = 0, wTot = 0;
Object.keys(countyData).forEach(function(fips) {
if (fips.slice(0, 2) !== prefix) return;
var e = countyData[fips];
var bDem = Number(e.at(1)), w = Number(e.at(2)) || 1;
var uIdx = Math.max(-1.6, Math.min(1.6, (bDem - 48) / 22));
var rDem = bDem + (uIdx * tilt);
var prevM = +(bDem - (100 - bDem)).toFixed(2);
list.push({ fips: fips, name: e.at(0), dStr: e.at(3), dem: rDem, prevMargin: prevM, weight: w });
wSum += rDem * w;
wTot += w;
});
if (!list.length || !wTot) return [];
var targetDem = 50 + (st.reporting > 0 ? st.curMargin : st.trueMargin) / 2;
var adj = targetDem - (wSum / wTot);
list.forEach(function(c) {
c.dem = +(Math.max(1, Math.min(99, c.dem + adj))).toFixed(1);
c.rep = +(100 - c.dem).toFixed(1);
c.margin = +(c.dem - c.rep).toFixed(1);
c.shift = +(c.margin - c.prevMargin).toFixed(1);
});
return list;
}
function loadAssets(cb) {
var p1 = cachedSvgText ? Promise.resolve(cachedSvgText) : fetch(svgUrls[0]).catch(function() { return fetch(svgUrls[2]); }).then(function(r) { return r.text(); }).then(function(t) { cachedSvgText = t; });
var p2 = countyData ? Promise.resolve(countyData) : fetch('counties.json').then(function(r) { return r.json(); }).then(function(d) { countyData = d; }).catch(function() { countyData = {}; });
Promise.all([p1, p2]).then(cb);
}
function startClock() {
if (clockTimer) clearInterval(clockTimer);
enState.running = true;
enState.started = true;
advanceMinutes(1);
renderModal();
clockTimer = setInterval(function() {
if (!enState || !enState.running) return;
if (enState.mins >= 480) { stopClock(); renderModal(); return; }
advanceMinutes(1);
renderModal();
}, 1000);
}
function stopClock() {
if (clockTimer) { clearInterval(clockTimer); clockTimer = null; }
if (enState) enState.running = false;
}
function renderModal() {
var modal = document.getElementById('nyt-election-night-modal');
if (!modal) { modal = document.createElement('div'); modal.id = 'nyt-election-night-modal'; document.body.appendChild(modal); }
modal.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,0.78);display:flex;align-items:center;justify-content:center;padding:14px;';
var sheet = modal.querySelector('.en-sheet');
if (!sheet) { sheet = document.createElement('div'); sheet.className = 'en-sheet'; modal.appendChild(sheet); }
sheet.style.cssText = 'position:relative;width:min(1240px,97vw);max-height:93vh;overflow-y:auto;background:#ffffff;color:#121212;border:2px solid #121212;padding:16px 22px;font-family:Georgia,"Times New Roman",serif;box-shadow:0 16px 48px rgba(0,0,0,0.6);';
sheet.textContent = '';
var tip = document.createElement('div');
tip.style.cssText = 'display:none;position:absolute;z-index:30;background:#ffffff;color:#121212;border:1.5px solid #121212;padding:7px 10px;font:12.5px/1.4 -apple-system,sans-serif;pointer-events:none;box-shadow:0 4px 12px rgba(0,0,0,0.22);max-width:250px;';
sheet.appendChild(tip);
var totals = getTotals();
var totalRaces = Object.keys(enState.states).length;
var target = enState.mode === 'pres' ? 270 : enState.mode === 'midterm' ? 51 : totalRaces;
// Top Control Bar
var topBar = document.createElement('div');
topBar.style.cssText = 'display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;border-bottom:1.5px solid #121212;padding-bottom:9px;margin-bottom:12px;font-family:-apple-system,sans-serif;';
var leftClock = document.createElement('div');
leftClock.style.cssText = 'display:flex;align-items:center;gap:10px;';
var pill = document.createElement('span');
pill.style.cssText = 'background:#c22d2d;color:#fff;font-weight:700;font-size:11px;padding:3px 7px;border-radius:2px;';
pill.textContent = 'ELECTION NIGHT LIVE';
var cStrong = document.createElement('strong');
cStrong.style.fontSize = '14px';
cStrong.textContent = formatTime(enState.mins) + ' · November ' + enState.year;
leftClock.appendChild(pill);
leftClock.appendChild(cStrong);
topBar.appendChild(leftClock);
var btns = document.createElement('div');
btns.style.cssText = 'display:flex;gap:7px;flex-wrap:wrap;align-items:center;';
var mkBtn = function(txt, bg, fg, bdr, fn) {
var b = document.createElement('button');
b.type = 'button';
b.textContent = txt;
b.style.cssText = 'background:' + bg + ';color:' + fg + ';border:' + bdr + ';padding:5px 11px;font-weight:700;font-size:12px;cursor:pointer;border-radius:2px;';
b.onclick = fn;
return b;
};
if (!enState.started) btns.appendChild(mkBtn('▶ Start Election Night', '#c22d2d', '#fff', 'none', startClock));
else if (enState.running) btns.appendChild(mkBtn('⏸ Pause', '#121212', '#fff', 'none', function() { stopClock(); renderModal(); }));
else btns.appendChild(mkBtn('▶ Resume (1m/s)', '#135087', '#fff', 'none', startClock));
btns.appendChild(mkBtn('+15 Mins', '#fff', '#121212', '1px solid #121212', function() { enState.started = true; advanceMinutes(15); renderModal(); }));
btns.appendChild(mkBtn('+1 Hour', '#fff', '#121212', '1px solid #121212', function() { enState.started = true; advanceMinutes(60); renderModal(); }));
btns.appendChild(mkBtn('Skip to Final Results ⏭', '#f3f4f6', '#121212', '1px solid #888', function() {
stopClock(); enState.started = true; enState.mins = 360;
Object.keys(enState.states).forEach(function(c) {
var s = enState.states[c]; s.reporting = 100; s.curMargin = s.trueMargin; s.called = s.trueMargin >= 0 ? 'DEM' : 'REP';
});
checkOverallCall('1:00 AM ET');
renderModal();
}));
if (enState.raceCalled) {
btns.appendChild(mkBtn('Continue Game ✓', '#15803d', '#fff', 'none', function() {
stopClock();
var q = getQ();
if (q) {
q.last_election_winner = enState.raceCalled;
if (enState.mode === 'midterm') q.dem_senate_seats = totals.demCalled;
else if (enState.mode === 'pres') q.projected_dem_ev = totals.demCalled;
else if (enState.mode === 'gov') {
q.gov_winners = q.gov_winners || {};
Object.keys(enState.states).forEach(function(c) { q.gov_winners[c] = enState.states[c].called; });
}
}
modal.remove();
}));
}
topBar.appendChild(btns);
sheet.appendChild(topBar);
// Headline
var h1 = document.createElement('h1');
h1.style.cssText = 'font-size:2em;margin:0 0 12px 0;line-height:1.12;';
h1.textContent = enState.raceCalled
? (enState.mode === 'pres' ? 'Election Results: ' + (enState.raceCalled === 'DEM' ? enState.demCand : enState.repCand) + ' Wins Presidency' : enState.year + ' Election Results: Final Projections')
: (enState.mode === 'pres' ? 'Live Presidential Election Results' : 'Live ' + enState.year + ' Election Results');
sheet.appendChild(h1);
// Top Scoreboard + Needle
var topGrid = document.createElement('div');
topGrid.style.cssText = 'display:grid;grid-template-columns:1fr 255px;gap:18px;align-items:center;margin-bottom:14px;';
var scoreBox = document.createElement('div');
scoreBox.style.fontFamily = '-apple-system,sans-serif';
var nums = document.createElement('div');
nums.style.cssText = 'display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:5px;';
var mkScoreSide = function(num, label, col, align) {
var d = document.createElement('div');
if (align) d.style.textAlign = align;
var n = document.createElement('div');
n.style.cssText = 'font-size:2.5em;font-weight:800;line-height:1;color:' + col + ';';
n.textContent = String(num);
var l = document.createElement('div');
l.style.cssText = 'font-weight:700;font-size:13.5px;color:' + col + ';margin-top:2px;';
l.textContent = label;
d.appendChild(n); d.appendChild(l);
return d;
};
nums.appendChild(mkScoreSide(totals.demCalled, enState.demCand + (enState.raceCalled === 'DEM' ? ' ✓' : ''), '#135087', ''));
nums.appendChild(mkScoreSide(totals.repCalled, (enState.raceCalled === 'REP' ? '✓ ' : '') + enState.repCand, '#991b1b', 'right'));
scoreBox.appendChild(nums);
var denom = enState.mode === 'pres' ? 538 : enState.mode === 'midterm' ? 100 : Math.max(1, totalRaces);
var track = document.createElement('div');
track.style.cssText = 'position:relative;width:100%;height:13px;background:#e5e7eb;display:flex;overflow:hidden;border-radius:2px;';
var dBar = document.createElement('div');
dBar.style.cssText = 'width:' + ((totals.demCalled / denom) * 100).toFixed(1) + '%;background:#135087;height:100%;';
track.appendChild(dBar);
if (enState.mode !== 'gov') {
var mid = document.createElement('div');
mid.style.cssText = 'position:absolute;left:50%;top:0;bottom:0;width:2px;background:#121212;';
track.appendChild(mid);
}
var rBar = document.createElement('div');
rBar.style.cssText = 'margin-left:auto;width:' + ((totals.repCalled / denom) * 100).toFixed(1) + '%;background:#991b1b;height:100%;';
track.appendChild(rBar);
scoreBox.appendChild(track);
var cap = document.createElement('div');
cap.style.cssText = 'text-align:center;font-size:11px;font-weight:700;margin-top:4px;';
cap.textContent = enState.mode === 'gov' ? (totals.demCalled + totals.repCalled) + ' OF ' + target + ' CALLED' : '▲ ' + target + ' TO WIN';
scoreBox.appendChild(cap);
var needleBox = document.createElement('div');
needleBox.style.cssText = 'border:1px solid #d1d5db;background:#faf9f6;padding:7px 9px;text-align:center;font-family:-apple-system,sans-serif;';
var nTitle = document.createElement('div');
nTitle.style.cssText = 'font-size:10.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;';
nTitle.textContent = 'NYT Live Forecast Needle';
needleBox.appendChild(nTitle);
needleBox.appendChild(buildNytNeedleSvg(totals.demWinProb));
var nSub = document.createElement('div');
nSub.style.fontSize = '12px';
var pSpan = document.createElement('strong');
pSpan.style.color = totals.demWinProb > 55 ? '#135087' : totals.demWinProb < 45 ? '#991b1b' : '#121212';
pSpan.textContent = totals.demWinProb > 55 ? totals.demWinProb + '% ' + enState.demCand : totals.demWinProb < 45 ? (100 - totals.demWinProb) + '% ' + enState.repCand : 'Tossup';
nSub.appendChild(pSpan);
nSub.appendChild(document.createTextNode(' · Est. ' + totals.demProj + '–' + totals.repProj));
needleBox.appendChild(nSub);
topGrid.appendChild(scoreBox);
topGrid.appendChild(needleBox);
sheet.appendChild(topGrid);
// 3-Column NYT Election Night Grid: Left Sidebar (Shifts/Flips) | Center Map | Right Feed
var mainGrid = document.createElement('div');
mainGrid.style.cssText = 'display:grid;grid-template-columns:255px 1.6fr 275px;gap:14px;align-items:start;';
// LEFT PANEL: NYT Shifts, Flips & Map Mode Switcher
var leftPanel = document.createElement('div');
leftPanel.style.cssText = 'border:1px solid #d1d5db;background:#faf9f6;padding:10px;font-family:-apple-system,sans-serif;';
var modeTabs = document.createElement('div');
modeTabs.style.cssText = 'display:flex;gap:4px;margin-bottom:10px;';
[
{ id: 'results', label: 'Results' },
{ id: 'shifts', label: '2020 Shifts' },
{ id: 'flips', label: 'Flips (' + totals.flips.length + ')' }
].forEach(function(tab) {
var active = enState.viewMode === tab.id;
modeTabs.appendChild(mkBtn(tab.label, active ? '#121212' : '#fff', active ? '#fff' : '#121212', '1px solid #121212', function() {
enState.viewMode = tab.id;
renderModal();
}));
});
leftPanel.appendChild(modeTabs);
var leftList = document.createElement('div');
leftList.style.cssText = 'max-height:335px;overflow-y:auto;font-size:12px;';
if (enState.viewMode === 'flips') {
var fHead = document.createElement('div');
fHead.style.cssText = 'font-weight:800;font-size:11px;letter-spacing:0.05em;border-bottom:1px solid #ccc;padding-bottom:4px;margin-bottom:6px;';
fHead.textContent = 'STATES FLIPPED FROM 2020';
leftList.appendChild(fHead);
if (!totals.flips.length) {
var none = document.createElement('div');
none.style.cssText = 'color:#666;font-style:italic;padding:6px 0;';
none.textContent = 'No states have flipped parties yet.';
leftList.appendChild(none);
} else {
totals.flips.forEach(function(s) {
var row = document.createElement('div');
row.style.cssText = 'padding:6px;margin-bottom:5px;background:#fff;border:1px solid #e5e7eb;border-left:3.5px solid ' + (s.called === 'DEM' ? '#135087' : '#991b1b') + ';cursor:pointer;';
row.onclick = function() { enState.zoomState = s.code; renderModal(); };
row.innerHTML = '';
var top = document.createElement('div');
top.style.fontWeight = '700';
top.textContent = s.name + (enState.mode === 'pres' ? ' (' + s.ev + ' EV)' : '');
var sub = document.createElement('div');
sub.style.cssText = 'font-size:11px;color:#444;';
sub.textContent = '2020: ' + formatMargin(s.prevMargin) + ' → Now: ' + formatMargin(s.curMargin);
row.appendChild(top); row.appendChild(sub);
leftList.appendChild(row);
});
}
} else {
var sHead = document.createElement('div');
sHead.style.cssText = 'font-weight:800;font-size:11px;letter-spacing:0.05em;border-bottom:1px solid #ccc;padding-bottom:4px;margin-bottom:6px;';
sHead.textContent = enState.viewMode === 'shifts' ? 'BIGGEST SHIFTS VS. 2020' : 'KEY BATTLEGROUND RETURNS';
leftList.appendChild(sHead);
var reportingStates = Object.keys(enState.states).map(function(c) { return enState.states[c]; })
.filter(function(s) { return s.reporting > 0; })
.sort(function(a, b) {
return enState.viewMode === 'shifts'
? Math.abs(b.curMargin - b.prevMargin) - Math.abs(a.curMargin - a.prevMargin)
: Math.abs(a.curMargin) - Math.abs(b.curMargin);
});
if (!reportingStates.length) {
var wait = document.createElement('div');
wait.style.cssText = 'color:#666;font-style:italic;padding:6px 0;';
wait.textContent = 'Waiting for first polls to close at 7:00 PM ET...';
leftList.appendChild(wait);
} else {
reportingStates.slice(0, 14).forEach(function(s) {
var shift = +(s.curMargin - s.prevMargin).toFixed(1);
var row = document.createElement('div');
row.style.cssText = 'display:flex;justify-content:space-between;align-items:center;padding:5px 4px;border-bottom:1px solid #e5e7eb;cursor:pointer;';
row.onclick = function() { enState.zoomState = s.code; renderModal(); };
var lCol = document.createElement('div');
var nm = document.createElement('div');
nm.style.fontWeight = '700';
nm.textContent = s.name;
var rp = document.createElement('div');
rp.style.cssText = 'font-size:10.5px;color:#555;';
rp.textContent = s.reporting + '% in · ' + formatMargin(s.curMargin);
lCol.appendChild(nm); lCol.appendChild(rp);
var rCol = document.createElement('div');
rCol.style.cssText = 'font-weight:800;font-size:11.5px;color:' + (shift >= 0 ? '#135087' : '#991b1b') + ';';
rCol.textContent = (shift >= 0 ? '◀ D+' : 'R+ ') + Math.abs(shift).toFixed(1) + (shift < 0 ? ' ▶' : '');
row.appendChild(lCol); row.appendChild(rCol);
leftList.appendChild(row);
});
}
}
leftPanel.appendChild(leftList);
mainGrid.appendChild(leftPanel);
// CENTER PANEL: Interactive U.S. Map OR Zoomed County Map
var centerPanel = document.createElement('div');
centerPanel.style.cssText = 'border:1px solid #e5e7eb;padding:8px;min-height:310px;background:#ffffff;';
mainGrid.appendChild(centerPanel);
// RIGHT PANEL: Live Dispatches
var feedWrap = document.createElement('div');
feedWrap.style.cssText = 'border:1px solid #d1d5db;background:#faf9f6;padding:10px;max-height:390px;overflow-y:auto;font-family:-apple-system,sans-serif;';
var fTitle = document.createElement('div');
fTitle.style.cssText = 'font-weight:800;font-size:11.5px;letter-spacing:0.05em;border-bottom:1.5px solid #121212;padding-bottom:5px;margin-bottom:8px;';
fTitle.textContent = 'LIVE DISPATCHES & CALLS';
feedWrap.appendChild(fTitle);
enState.log.forEach(function(item) {
var row = document.createElement('div');
var bCol = item.type === 'DEM' ? '#135087' : item.type === 'REP' ? '#991b1b' : '#cccccc';
var bg = item.type === 'DEM' ? '#eff6ff' : item.type === 'REP' ? '#fef2f2' : '#ffffff';
row.style.cssText = 'padding:5px 7px;margin-bottom:5px;background:' + bg + ';border:1px solid #e5e7eb;border-left:3px solid ' + bCol + ';font-size:12px;line-height:1.35;';
var tm = document.createElement('div');
tm.style.cssText = 'font-size:10px;font-weight:700;color:#555;';
tm.textContent = item.time;
var tx = document.createElement('div');
if (item.type === 'DEM' || item.type === 'REP') tx.style.fontWeight = '700';
tx.textContent = item.text;
row.appendChild(tm); row.appendChild(tx);
feedWrap.appendChild(row);
});
mainGrid.appendChild(feedWrap);
sheet.appendChild(mainGrid);
// Load Map / Counties into Center Panel
loadAssets(function() {
var ns = 'http://' + 'www.' + 'w3.org/2000/svg';
// If zoomed into a state, draw live County Returns & Shift Arrows!
if (enState.zoomState && enState.states[enState.zoomState]) {
var zSt = enState.states[enState.zoomState];
var counties = simulateStateCounties(zSt);
var zBar = document.createElement('div');
zBar.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-family:-apple-system,sans-serif;font-size:12px;';
zBar.appendChild(mkBtn('← Back to U.S. Map', '#fff', '#121212', '1px solid #121212', function() { enState.zoomState = null; renderModal(); }));
var zInfo = document.createElement('strong');
zInfo.textContent = zSt.name + ' Counties · ' + zSt.reporting + '% reporting · ' + formatMargin(zSt.curMargin);
zBar.appendChild(zInfo);
centerPanel.appendChild(zBar);
var cSvg = document.createElementNS(ns, 'svg');
cSvg.style.cssText = 'width:100%;max-height:320px;display:block;margin:0 auto;';
var g = document.createElementNS(ns, 'g');
counties.forEach(function(c) {
if (!c.dStr) return;
var p = document.createElementNS(ns, 'path');
p.setAttribute('d', c.dStr);
var col = zSt.reporting === 0 ? '#e5e7eb' : (enState.viewMode === 'shifts'
? (c.shift >= 0 ? '#3b82f6' : '#ef4444')
: (c.margin >= 0 ? '#135087' : '#991b1b'));
p.style.setProperty('fill', col, 'important');
p.style.setProperty('stroke', '#ffffff', 'important');
p.style.setProperty('stroke-width', '0.4px', 'important');
p.style.cursor = 'pointer';
p.onpointerenter = function(e) {
tip.textContent = '';
var t1 = document.createElement('strong');
t1.textContent = c.name + ' (' + zSt.reporting + '% in)';
var t2 = document.createElement('div');
t2.textContent = enState.demCand + ': ' + c.dem + '% · ' + enState.repCand + ': ' + c.rep + '%';
var t3 = document.createElement('div');
t3.style.fontWeight = '700';
t3.style.color = c.shift >= 0 ? '#135087' : '#991b1b';
t3.textContent = 'Shift vs 2020: ' + (c.shift >= 0 ? 'D+' : 'R+') + Math.abs(c.shift).toFixed(1);
tip.appendChild(t1); tip.appendChild(t2); tip.appendChild(t3);
tip.style.display = 'block';
var r = sheet.getBoundingClientRect();
tip.style.left = Math.min(e.clientX - r.left + 12, r.width - 260) + 'px';
tip.style.top = Math.min(e.clientY - r.top + 12, r.height - 100) + 'px';
};
p.onpointermove = p.onpointerenter;
p.onpointerleave = function() { tip.style.display = 'none'; };
g.appendChild(p);
});
cSvg.appendChild(g);
centerPanel.appendChild(cSvg);
var bb = g.getBBox();
if (bb && bb.width > 0) {
var pad = Math.max(bb.width, bb.height) * 0.06;
cSvg.setAttribute('viewBox', (bb.x - pad) + ' ' + (bb.y - pad) + ' ' + (bb.width + pad * 2) + ' ' + (bb.height + pad * 2));
}
return;
}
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

        var col = '#d1d5db';
        if (enState.mapMode === 'shifts') {
          if (st.reporting === 0) col = '#e5e7eb';
          else if (st.shift >= 5) col = '#135087';
          else if (st.shift >= 1.5) col = '#60a5fa';
          else if (st.shift > 0) col = '#bfdbfe';
          else if (st.shift <= -5) col = '#991b1b';
          else if (st.shift <= -1.5) col = '#f87171';
          else col = '#fecaca';
        } else if (enState.mapMode === 'flips') {
          if (!st.called) col = '#e5e7eb';
          else if (st.flipped) col = st.called === 'DEM' ? '#135087' : '#991b1b';
          else col = st.called === 'DEM' ? '#dbeafe' : '#fee2e2';
        } else {
          if (st.called === 'DEM') col = '#135087';
          else if (st.called === 'REP') col = '#991b1b';
          else if (st.reporting > 0) col = st.curMargin >= 0 ? '#93c5fd' : '#fca5a5';
        }

        el.style.setProperty('fill', col, 'important');
        el.style.cursor = 'pointer';
        el.querySelectorAll('path,circle,polygon').forEach(function(p) {
          p.style.setProperty('fill', col, 'important');
        });

        el.onclick = function() {
          enState.zoomedState = code;
          renderModal();
        };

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

            var sLine = document.createElement('div');
            sLine.style.cssText = 'margin-top:3px;padding-top:3px;border-top:1px solid #ddd;font-size:11.5px;font-weight:700;';
            sLine.style.color = st.shift >= 0 ? '#135087' : '#991b1b';
            sLine.textContent = 'Shift vs 2020: ' + (st.shift >= 0 ? 'D+' : 'R+') + Math.abs(st.shift).toFixed(1) + (st.flipped ? ' (FLIP)' : '');
            tip.appendChild(sLine);
          }

          var clickHint = document.createElement('div');
          clickHint.style.cssText = 'font-size:10.5px;color:#777;margin-top:3px;';
          clickHint.textContent = 'Click to view county returns';
          tip.appendChild(clickHint);

          tip.style.display = 'block';
          var r = sheet.getBoundingClientRect();
          tip.style.left = Math.min(e.clientX - r.left + 12, r.width - 250) + 'px';
          tip.style.top = Math.min(e.clientY - r.top + 12, r.height - 130) + 'px';
        };
        el.onpointermove = el.onpointerenter;
        el.onpointerleave = function() {
          tip.style.display = 'none';
        };
      });

      centerPanel.appendChild(svg);
    });
  }

  window.startElectionNight = function(mode) {
    stopClock();
    enState = initElectionData(mode || 'pres');
    if (!enState) return;
    renderModal();
  };
}
})();
