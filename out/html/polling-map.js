(function() {
  'use strict';

  var states = [
    ['AK','Alaska'],['WA','Washington'],['OR','Oregon'],['CA','California'],
    ['ID','Idaho'],['NV','Nevada'],['AZ','Arizona'],['HI','Hawaii'],
    ['MT','Montana'],['WY','Wyoming'],['UT','Utah'],['CO','Colorado'],
    ['NM','New Mexico'],['ND','North Dakota'],['SD','South Dakota'],['NE','Nebraska'],
    ['KS','Kansas'],['OK','Oklahoma'],['TX','Texas'],['MN','Minnesota'],
    ['IA','Iowa'],['MO','Missouri'],['AR','Arkansas'],['LA','Louisiana'],
    ['WI','Wisconsin'],['IL','Illinois'],['KY','Kentucky'],['TN','Tennessee'],
    ['MS','Mississippi'],['MI','Michigan'],['IN','Indiana'],['OH','Ohio'],
    ['WV','West Virginia'],['AL','Alabama'],['NY','New York'],['PA','Pennsylvania'],
    ['VA','Virginia'],['NC','North Carolina'],['GA','Georgia'],['FL','Florida'],
    ['VT','Vermont'],['NJ','New Jersey'],['MD','Maryland'],['SC','South Carolina'],
    ['NH','New Hampshire'],['DE','Delaware'],['ME','Maine'],['MA','Massachusetts'],
    ['CT','Connecticut'],['RI','Rhode Island'],['DC','District of Columbia']
  ];

  var base2020Margin = {
    AL:-25.5,AK:-10.1,AZ:0.3,AR:-27.6,CA:29.2,CO:13.5,CT:20.1,DE:19.0,DC:86.8,
    FL:-3.4,GA:0.2,HI:29.5,ID:-30.8,IL:17.0,IN:-16.1,IA:-8.2,KS:-14.6,KY:-25.9,
    LA:-18.6,ME:9.1,MD:33.2,MA:33.5,MI:2.8,MN:7.1,MS:-16.5,MO:-15.4,MT:-16.4,
    NE:-19.1,NV:2.4,NH:7.4,NJ:15.9,NM:10.8,NY:23.1,NC:-1.3,ND:-33.4,OH:-8.0,
    OK:-33.1,OR:16.1,PA:1.2,RI:20.8,SC:-11.7,SD:-26.2,TN:-23.2,TX:-5.6,UT:-20.5,
    VT:35.4,VA:10.1,WA:19.2,WV:-38.9,WI:0.6,WY:-43.4
  };

  var svgUrls = [
    'img/Blank_US_Map_(states_only).svg',
    'Blank_US_Map_(states_only).svg',
    'https://' + 'upload.wikimedia.' + 'org/wikipedia/commons/1/1a/Blank_US_Map_%28states_only%29.svg'
  ];

  var palettes = {
    nyt: {
      name: 'NYT',
      dem: ['rgb(182,198,214)', 'rgb(127,166,201)', 'rgb(70,120,168)', 'rgb(19,80,135)'],
      rep: ['rgb(223,181,173)', 'rgb(217,132,119)', 'rgb(194,77,62)', 'rgb(153,27,27)']
    },
    yapms: {
      name: 'YAPms',
      dem: ['rgb(148,155,179)', 'rgb(138,175,255)', 'rgb(87,124,204)', 'rgb(28,64,140)'],
      rep: ['rgb(207,137,128)', 'rgb(255,139,152)', 'rgb(255,88,101)', 'rgb(191,29,41)']
    },
    wiki: {
      name: 'Wikipedia',
      dem: ['rgb(176,208,255)', 'rgb(124,176,255)', 'rgb(69,134,232)', 'rgb(21,82,184)'],
      rep: ['rgb(255,184,184)', 'rgb(255,125,125)', 'rgb(224,65,65)', 'rgb(166,20,20)'],
      dem8: ['rgb(211,231,255)', 'rgb(176,208,255)', 'rgb(138,184,255)', 'rgb(100,158,245)', 'rgb(66,131,224)', 'rgb(38,103,199)', 'rgb(19,76,166)', 'rgb(8,50,120)'],
      rep8: ['rgb(255,214,214)', 'rgb(255,179,179)', 'rgb(255,140,140)', 'rgb(245,100,100)', 'rgb(224,65,65)', 'rgb(199,36,36)', 'rgb(163,18,18)', 'rgb(120,6,6)']
    },
    twoseventy: {
      name: '270toWin',
      dem: ['rgb(166,200,224)', 'rgb(107,174,214)', 'rgb(49,130,189)', 'rgb(8,81,156)'],
      rep: ['rgb(252,174,145)', 'rgb(251,106,74)', 'rgb(222,45,38)', 'rgb(165,15,21)']
    },
    colorblind: {
      name: 'Colorblind Safe',
      dem: ['rgb(166,206,227)', 'rgb(107,174,214)', 'rgb(33,113,181)', 'rgb(8,48,107)'],
      rep: ['rgb(253,208,162)', 'rgb(253,141,60)', 'rgb(217,72,1)', 'rgb(127,39,4)']
    }
  };

  var mapReady = false;
  var svgLoading = false;
  var activeTab = 'pres';
  var activePalette = 'nyt';
  var mapViewMode = 'results'; // 'results' or 'flips'
  var wikiGranular = true;
  var isDarkMode = false;
  var zoomedState = null;

  var isNewsOpen = true;
  var isNewsDark = false;

  var monthNamesFull = ['January','February','March','April','May','June','July','August','September','October','November','December'];

  function getQ() {
    var ui = window.dendryUI;
    return (ui && ui.dendryEngine && ui.dendryEngine.state && ui.dendryEngine.state.qualities) || null;
  }

  function getPolling() {
    var q = getQ();
    if (!q) return null;
    if (typeof window.simulate_polling === 'function') window.simulate_polling();
    return q.polling || null;
  }

  function colorForMargin(margin) {
    var pal = palettes[activePalette] || palettes.nyt;
    var abs = Math.abs(margin);

    if (activePalette === 'wiki' && wikiGranular) {
      var band8 = abs >= 40 ? 7 : abs >= 30 ? 6 : abs >= 20 ? 5 : abs >= 15 ? 4 : abs >= 10 ? 3 : abs >= 5 ? 2 : abs >= 2 ? 1 : 0;
      return (margin >= 0 ? pal.dem8 : pal.rep8).at(band8);
    }

    var band4 = abs >= 15 ? 3 : abs >= 5 ? 2 : abs >= 1 ? 1 : 0;
    return (margin >= 0 ? pal.dem : pal.rep).at(band4);
  }

  function colorForFlip(margin, prevMargin) {
    var isFlipped = (margin >= 0 && prevMargin < 0) || (margin < 0 && prevMargin >= 0);
    if (isFlipped) {
      return margin >= 0 ? 'rgb(19, 80, 135)' : 'rgb(153, 27, 27)';
    }
    if (margin >= 0) {
      return isDarkMode ? 'rgb(30, 48, 72)' : 'rgb(219, 234, 254)';
    }
    return isDarkMode ? 'rgb(72, 32, 32)' : 'rgb(254, 226, 226)';
  }

  function getActiveRaces(q, tab) {
    var yr = Number(q.year) || 2021;
    if (tab === 'pres') return null;

    if (tab === 'senate') {
      if (yr >= 2023) {
        return q.senate_races_2024 || [
          'AZ','CA','CT','DE','FL','HI','IN','ME','MD','MA','MI','MN','MS','MO',
          'MT','NE','NV','NJ','NM','NY','ND','OH','PA','RI','TN','TX','UT','VT',
          'VA','WA','WV','WI','WY'
        ];
      }
      return q.senate_races_2022 || [
        'AL','AK','AZ','AR','CA','CO','CT','FL','GA','HI','ID','IL','IN','IA',
        'KS','KY','LA','MD','MO','NV','NH','NY','NC','ND','OH','OK','OR','PA',
        'SC','SD','UT','VT','WA','WI'
      ];
    }

    if (tab === 'gov') {
      var govMap = q.gov_races || {
        2021: ['NJ', 'VA'],
        2022: ['AL','AK','AZ','AR','CA','CO','CT','FL','GA','HI','ID','IL','IA','KS','ME','MD','MA','MI','MN','NE','NV','NH','NM','NY','OH','OK','OR','PA','RI','SC','SD','TN','TX','VT','WI','WY'],
        2023: ['KY', 'LA', 'MS']
      };
      if (govMap[yr]) return govMap[yr];
      return yr < 2022 ? govMap[2021] : govMap[2022];
    }
    return null;
  }

  function calcRaceResult(q, polling, code, tab) {
    var base = polling[code];
    if (!base) return null;
    var buff = 0;
    if (tab === 'senate') {
      buff += Number(q.nat_senate_buff || 0);
      if (q.senate_buffs && q.senate_buffs[code]) buff += Number(q.senate_buffs[code]);
    }
    if (tab === 'gov' && q.gov_buffs && q.gov_buffs[code]) {
      buff += Number(q.gov_buffs[code]);
    }

    var dem = +(Math.max(1, Math.min(99, Number(base.dem) + buff))).toFixed(2);
    var rep = +(100 - dem).toFixed(2);
    var margin = +(dem - rep).toFixed(2);

    var cands = { dem: 'Democrat', rep: 'Republican' };
    if (tab === 'pres' && q.candidates && q.candidates.pres) {
      cands = q.candidates.pres;
    } else if (tab === 'senate' && q.candidates && q.candidates.senate && q.candidates.senate[code]) {
      cands = q.candidates.senate[code];
    } else if (tab === 'gov' && q.candidates && q.candidates.gov && q.candidates.gov[code]) {
      cands = q.candidates.gov[code];
    }

    return {
      name: base.name,
      ev: base.ev,
      dem: dem,
      rep: rep,
      margin: margin,
      demCand: cands.dem,
      repCand: cands.rep
    };
  }

  function renderTooltipDOM(tip, code, res, tab, isActive, prevMarginOverride) {
    tip.textContent = '';

    var title = document.createElement('strong');
    title.style.fontSize = '15px';
    title.textContent = res.name + (isActive && tab === 'pres' ? ' · ' + res.ev + ' EV' : '');
    tip.appendChild(title);
    tip.appendChild(document.createElement('br'));

    if (!isActive) {
      var inactiveSpan = document.createElement('span');
      inactiveSpan.style.opacity = '0.75';
      inactiveSpan.textContent = 'No ' + (tab === 'senate' ? 'Senate' : 'Gubernatorial') + ' election this cycle';
      tip.appendChild(inactiveSpan);
      return;
    }

    var m = Number(res.margin);
    var pre = m > 0 ? 'D+' : m < 0 ? 'R+' : 'Even ';
    var demCol = isDarkMode ? 'rgb(96,165,250)' : 'rgb(19,80,135)';
    var repCol = isDarkMode ? 'rgb(248,113,113)' : 'rgb(153,27,27)';
    var marginColor = m > 0 ? demCol : m < 0 ? repCol : (isDarkMode ? 'rgb(255,255,255)' : 'rgb(18,18,18)');

    var demName = (res.demCand && res.demCand !== 'Generic Democrat' && res.demCand !== 'Democrats') ? res.demCand : 'Democrat';
    var repName = (res.repCand && res.repCand !== 'Generic Republican' && res.repCand !== 'Republicans') ? res.repCand : 'Republican';

    var dRow = document.createElement('div');
    dRow.style.marginTop = '3px';
    var dLbl = document.createElement('span');
    dLbl.style.color = demCol;
    dLbl.style.fontWeight = 'bold';
    dLbl.textContent = demName + ': ';
    dRow.appendChild(dLbl);
    dRow.appendChild(document.createTextNode(res.dem.toFixed(2) + '%'));
    tip.appendChild(dRow);

    var rRow = document.createElement('div');
    var rLbl = document.createElement('span');
    rLbl.style.color = repCol;
    rLbl.style.fontWeight = 'bold';
    rLbl.textContent = repName + ': ';
    rRow.appendChild(rLbl);
    rRow.appendChild(document.createTextNode(res.rep.toFixed(2) + '%'));
    tip.appendChild(rRow);

    var mRow = document.createElement('div');
    mRow.style.marginTop = '3px';
    mRow.style.paddingTop = '3px';
    mRow.style.borderTop = '1px solid rgba(128,128,128,0.3)';
    mRow.appendChild(document.createTextNode('Margin: '));
    var mVal = document.createElement('span');
    mVal.style.color = marginColor;
    mVal.style.fontWeight = 'bold';
    mVal.textContent = pre + Math.abs(m).toFixed(2);
    mRow.appendChild(mVal);
    tip.appendChild(mRow);

    var prevM = (prevMarginOverride !== undefined) ? prevMarginOverride : (base2020Margin[code] !== undefined ? base2020Margin[code] : 0);
    var shift = +(m - prevM).toFixed(1);
    var isFlipped = (m >= 0 && prevM < 0) || (m < 0 && prevM >= 0);

    var sRow = document.createElement('div');
    sRow.style.fontSize = '11.5px';
    sRow.style.fontWeight = 'bold';
sRow.style.marginTop = '2px';
sRow.style.color = shift >= 0 ? demCol : repCol;
sRow.textContent = 'vs. 2020: ' + (shift >= 0 ? 'D+' : 'R+') + Math.abs(shift).toFixed(1) + (isFlipped ? ' (FLIP)' : '');
tip.appendChild(sRow);
}
function addStyles() {
if (document.getElementById('polling-map-styles')) return;
var s = document.createElement('style');
s.id = 'polling-map-styles';
s.textContent =
'#polling-map-drawer,.polling-map-drawer{width:min(1120px,95vw) !important;height:min(90vh,920px) !important;top:5vh !important;right:2.5vw !important;overflow:auto !important;z-index:45 !important;padding:1.2em 1.6em !important;font-family:"Georgia","Times New Roman",Times,serif !important;box-shadow:0 12px 36px rgba(0,0,0,0.4) !important;transition:background-color 0.15s,color 0.15s}' +
'#polling-map-drawer.theme-light,.polling-map-drawer.theme-light{background:rgb(255,255,255) !important;background-color:rgb(255,255,255) !important;color:rgb(18,18,18) !important;border:1.5px solid rgb(18,18,18) !important}' +
'#polling-map-drawer.theme-light button,#polling-map-drawer.theme-light select{background:rgb(255,255,255) !important;color:rgb(18,18,18) !important;border:1px solid rgb(204,204,204) !important;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif !important;padding:4px 10px;cursor:pointer;font-size:12px;border-radius:2px}' +
'#polling-map-drawer.theme-light button:hover,#polling-map-drawer.theme-light select:hover{background:rgb(245,245,245) !important;border-color:rgb(18,18,18) !important}' +
'#polling-map-drawer.theme-light .nyt-flips-btn.active{background:rgb(18,18,18) !important;color:rgb(255,255,255) !important;border-color:rgb(18,18,18) !important;font-weight:700}' +
'#polling-map-drawer.theme-light .nyt-race-tab{border:none !important;border-bottom:2px solid transparent !important;background:transparent !important;font-size:13px !important;padding:6px 12px !important;color:rgb(85,85,85) !important;border-radius:0 !important}' +
'#polling-map-drawer.theme-light .nyt-race-tab.active{border-bottom:2.5px solid rgb(18,18,18) !important;color:rgb(18,18,18) !important;font-weight:700 !important}' +
'#polling-map-drawer.theme-light .polling-map-svg-wrap{background:rgb(255,255,255) !important;border-top:1px solid rgb(226,226,226) !important}' +
'#polling-map-drawer.theme-light .polling-map-svg-wrap svg{background:rgb(255,255,255) !important}' +
'#polling-map-drawer.theme-light .polling-map-svg-wrap svg rect{fill:rgb(255,255,255) !important}' +
'#polling-map-drawer.theme-light .polling-map-state{stroke:rgb(255,255,255) !important;stroke-width:0.9px}' +
'#polling-map-drawer.theme-light .polling-map-tooltip{background:rgb(255,255,255) !important;color:rgb(18,18,18) !important;border:1px solid rgb(18,18,18) !important;box-shadow:0 4px 14px rgba(0,0,0,0.18)}' +
'#polling-map-drawer.theme-dark,.polling-map-drawer.theme-dark{background:rgb(18,18,18) !important;background-color:rgb(18,18,18) !important;color:rgb(243,243,243) !important;border:1.5px solid rgb(68,68,68) !important}' +
'#polling-map-drawer.theme-dark button,#polling-map-drawer.theme-dark select{background:rgb(30,30,30) !important;color:rgb(229,229,229) !important;border:1px solid rgb(68,68,68) !important;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif !important;padding:4px 10px;cursor:pointer;font-size:12px;border-radius:2px}' +
'#polling-map-drawer.theme-dark button:hover,#polling-map-drawer.theme-dark select:hover{background:rgb(43,43,43) !important;border-color:rgb(255,255,255) !important}' +
'#polling-map-drawer.theme-dark .nyt-flips-btn.active{background:rgb(243,243,243) !important;color:rgb(18,18,18) !important;border-color:rgb(243,243,243) !important;font-weight:700}' +
'#polling-map-drawer.theme-dark .nyt-race-tab{border:none !important;border-bottom:2px solid transparent !important;background:transparent !important;font-size:13px !important;padding:6px 12px !important;color:rgb(153,153,153) !important;border-radius:0 !important}' +
'#polling-map-drawer.theme-dark .nyt-race-tab.active{border-bottom:2.5px solid rgb(255,255,255) !important;color:rgb(255,255,255) !important;font-weight:700 !important}' +
'#polling-map-drawer.theme-dark .polling-map-svg-wrap{background:rgb(18,18,18) !important;border-top:1px solid rgb(46,46,46) !important}' +
'#polling-map-drawer.theme-dark .polling-map-svg-wrap svg{background:rgb(18,18,18) !important}' +
'#polling-map-drawer.theme-dark .polling-map-svg-wrap svg rect{fill:rgb(18,18,18) !important}' +
'#polling-map-drawer.theme-dark .polling-map-state{stroke:rgb(31,31,31) !important;stroke-width:0.9px}' +
'#polling-map-drawer.theme-dark .polling-map-tooltip{background:rgb(28,28,28) !important;color:rgb(243,243,243) !important;border:1px solid rgb(119,119,119) !important;box-shadow:0 4px 16px rgba(0,0,0,0.65)}' +
'.nyt-masthead{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;padding-bottom:8px;padding-right:68px;border-bottom:1px solid rgba(128,128,128,0.28);margin-bottom:12px;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}' +
'.nyt-live-badge{display:inline-block;background:rgb(194,45,45);color:rgb(255,255,255) !important;font-weight:700;font-size:10px;letter-spacing:0.06em;padding:2px 5px;border-radius:2px;margin-right:7px;vertical-align:middle}' +
'.nyt-section-bar{display:flex;gap:6px;flex-wrap:wrap;align-items:center}' +
'.nyt-subbar{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;border-top:1px solid rgba(128,128,128,0.25);padding-top:6px;margin-bottom:8px;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}' +
'.polling-map-svg-wrap{width:100%;min-height:300px;overflow:auto;padding-top:6px}' +
'.polling-map-svg-wrap svg{display:block;width:100%;max-width:960px;height:auto;margin:0 auto}' +
'.polling-map-state{cursor:pointer;transition:opacity 0.1s}.polling-map-state:hover{opacity:0.84;stroke:rgb(217,119,6) !important;stroke-width:1.6px !important}' +
'.nyt-county-path{cursor:pointer;transition:opacity 0.08s}.nyt-county-path:hover{opacity:0.85;stroke:rgb(18,18,18) !important;stroke-width:1.1px !important}' +
'#polling-map-drawer.theme-dark .nyt-county-path:hover{stroke:rgb(255,255,255) !important}' +
'.nyt-county-header-bar{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:12px;padding:8px 12px;margin-bottom:8px;border-left:3.5px solid rgb(19,80,135);background:rgba(128,128,128,0.08);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}' +
'.polling-map-tooltip{display:none;position:absolute;z-index:10;white-space:normal;padding:0.55em 0.8em;max-width:270px;font:13px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;pointer-events:none}' +
'.polling-map-tooltip.visible{display:block}';
document.head.appendChild(s);
}
function applyDrawerTheme(drawer) {
if (!drawer) return;
var targetClass = isDarkMode ? 'theme-dark' : 'theme-light';
var otherClass = isDarkMode ? 'theme-light' : 'theme-dark';
if (drawer.classList.contains(otherClass)) drawer.classList.remove(otherClass);
if (!drawer.classList.contains(targetClass)) drawer.classList.add(targetClass);
drawer.style.setProperty('background', isDarkMode ? 'rgb(18,18,18)' : 'rgb(255,255,255)', 'important');
drawer.style.setProperty('background-color', isDarkMode ? 'rgb(18,18,18)' : 'rgb(255,255,255)', 'important');
drawer.style.setProperty('color', isDarkMode ? 'rgb(243,243,243)' : 'rgb(18,18,18)', 'important');
}
function findStateShape(svg, code, name) {
var byId = svg.querySelector('#' + code) || svg.querySelector('#' + code.toLowerCase());
if (byId) return byId;
var targetCode = code.toLowerCase();
var targetName = name.toLowerCase();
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
function ensureDrawerContent(drawer) {
addStyles();
applyDrawerTheme(drawer);
var legacyH2 = drawer.querySelector('h2');
if (legacyH2 && !legacyH2.classList.contains('nyt-keep')) {
legacyH2.style.display = 'none';
}
var content = drawer.querySelector('.polling-map-content');
if (!content) {
content = document.createElement('div');
content.className = 'polling-map-content';
drawer.appendChild(content);
}
var masthead = content.querySelector('.nyt-masthead');
if (!masthead) {
masthead = document.createElement('div');
masthead.className = 'nyt-masthead';
var leftLive = document.createElement('div');
leftLive.className = 'nyt-live-wrap';
masthead.appendChild(leftLive);
var secBar = document.createElement('div');
secBar.className = 'nyt-section-bar';
var flipsBtn = document.createElement('button');
flipsBtn.type = 'button';
flipsBtn.className = 'nyt-flips-btn';
flipsBtn.onclick = function() {
mapViewMode = (mapViewMode === 'results') ? 'flips' : 'results';
updateMap();
};
var palSelect = document.createElement('select');
palSelect.className = 'polling-map-palette-select';
Object.keys(palettes).forEach(function(k) {
var opt = document.createElement('option');
opt.value = k;
opt.textContent = 'Colors: ' + palettes[k].name;
palSelect.appendChild(opt);
});
palSelect.onchange = function() {
activePalette = palSelect.value;
updateMap();
};
var wikiBtn = document.createElement('button');
wikiBtn.type = 'button';
wikiBtn.className = 'nyt-wiki-scale-btn';
wikiBtn.onclick = function() {
wikiGranular = !wikiGranular;
updateMap();
};
var themeBtn = document.createElement('button');
themeBtn.type = 'button';
themeBtn.className = 'polling-map-theme-btn';
themeBtn.onclick = function() {
isDarkMode = !isDarkMode;
applyDrawerTheme(drawer);
updateMap();
};
secBar.appendChild(flipsBtn);
secBar.appendChild(palSelect);
secBar.appendChild(wikiBtn);
secBar.appendChild(themeBtn);
masthead.appendChild(secBar);
content.appendChild(masthead);
}
var q = getQ() || {};
var yr = Number(q.year) || 2021;
var mo = Math.max(1, Math.min(12, Number(q.month) || 1));
var leftLive = masthead.querySelector('.nyt-live-wrap');
if (leftLive) {
leftLive.textContent = '';
var badge = document.createElement('span');
badge.className = 'nyt-live-badge';
badge.textContent = 'LIVE';
leftLive.appendChild(badge);
var stamp = document.createElement('span');
stamp.style.fontSize = '12px';
stamp.style.opacity = '0.78';
stamp.textContent = 'Updated ' + monthNamesFull.at(mo - 1) + ' ' + yr + ' · Election Desk';
leftLive.appendChild(stamp);
}
var fBtn = masthead.querySelector('.nyt-flips-btn');
if (fBtn) {
fBtn.textContent = mapViewMode === 'flips' ? 'View: Flips vs. 2020 ✓' : 'View: Flips vs. 2020';
if (mapViewMode === 'flips') fBtn.classList.add('active');
else fBtn.classList.remove('active');
}
var palSel = masthead.querySelector('.polling-map-palette-select');
if (palSel) {
palSel.value = activePalette;
palSel.style.display = mapViewMode === 'results' ? 'inline-block' : 'none';
}
var wikiBtn = masthead.querySelector('.nyt-wiki-scale-btn');
if (wikiBtn) {
wikiBtn.style.display = (mapViewMode === 'results' && activePalette === 'wiki') ? 'inline-block' : 'none';
wikiBtn.textContent = wikiGranular ? 'Wiki Scale: 8 Bands' : 'Wiki Scale: 4 Bands';
}
var tBtn = masthead.querySelector('.polling-map-theme-btn');
if (tBtn) tBtn.textContent = isDarkMode ? 'Light Mode' : 'Dark Mode';
var headline = content.querySelector('.nyt-headline');
if (!headline) {
headline = document.createElement('h1');
headline.className = 'nyt-headline';
content.appendChild(headline);
}
var scoreboard = content.querySelector('.nyt-scoreboard');
if (!scoreboard) {
scoreboard = document.createElement('div');
scoreboard.className = 'nyt-scoreboard';
content.appendChild(scoreboard);
}
var subbar = content.querySelector('.nyt-subbar');
if (!subbar) {
subbar = document.createElement('div');
subbar.className = 'nyt-subbar';
var raceTabs = document.createElement('div');
raceTabs.className = 'nyt-race-tabs';
[
{ id: 'pres', label: 'Presidential' },
{ id: 'senate', label: 'Senate' },
{ id: 'gov', label: 'Governor' }
].forEach(function(t) {
var b = document.createElement('button');
b.type = 'button';
b.className = 'nyt-race-tab';
b.dataset.tab = t.id;
b.textContent = t.label;
b.onclick = function() {
activeTab = t.id;
updateMap();
};
raceTabs.appendChild(b);
});
var metaRight = document.createElement('div');
metaRight.className = 'polling-map-meta';
subbar.appendChild(raceTabs);
subbar.appendChild(metaRight);
content.appendChild(subbar);
}
var raceTabsWrap = subbar.querySelector('.nyt-race-tabs');
var backBtn = subbar.querySelector('.polling-map-back-btn');
if (!backBtn && raceTabsWrap) {
backBtn = document.createElement('button');
backBtn.type = 'button';
backBtn.className = 'polling-map-back-btn';
backBtn.textContent = '← Back to U.S. Map';
backBtn.style.marginRight = '8px';
backBtn.onclick = function() {
zoomedState = null;
mapReady = false;
svgLoading = false;
var w = drawer.querySelector('.polling-map-svg-wrap');
if (w) w.textContent = 'Loading map...';
updateMap();
};
raceTabsWrap.insertBefore(backBtn, raceTabsWrap.firstChild);
}
if (backBtn) backBtn.style.display = zoomedState ? 'inline-block' : 'none';
subbar.querySelectorAll('.nyt-race-tab').forEach(function(b) {
if (b.dataset.tab === activeTab) b.classList.add('active');
else b.classList.remove('active');
});
var wrap = content.querySelector('.polling-map-svg-wrap');
if (!wrap) {
wrap = document.createElement('div');
wrap.className = 'polling-map-svg-wrap';
wrap.textContent = 'Loading map...';
content.appendChild(wrap);
}
if (!zoomedState && !mapReady && !svgLoading) {
svgLoading = true;
tryLoadSvg(svgUrls, 0, wrap);
}
}
function renderNytScoreboard(q, activeTab, demTotal, repTotal, tippingText, tossupCount, flipCount) {
var drawer = document.getElementById('polling-map-drawer') || document.querySelector('.polling-map-drawer');
if (!drawer) return;
var headline = drawer.querySelector('.nyt-headline');
var scoreboard = drawer.querySelector('.nyt-scoreboard');
if (!headline || !scoreboard) return;
headline.style.cssText = 'font-family:Georgia,"Times New Roman",serif;font-size:2em;font-weight:700;line-height:1.15;margin:0 0 12px 0;';
var presCands = (q.candidates && q.candidates.pres) || { dem: 'Democrat', rep: 'Republican' };
var demName = (presCands.dem && presCands.dem !== 'Generic Democrat') ? presCands.dem : 'Democrat';
var repName = (presCands.rep && presCands.rep !== 'Generic Republican') ? presCands.rep : 'Republican';
var demCol = isDarkMode ? 'rgb(96,165,250)' : 'rgb(19,80,135)';
var repCol = isDarkMode ? 'rgb(248,113,113)' : 'rgb(153,27,27)';
if (activeTab === 'pres') {
var leaderText = demTotal >= 270
? demName + ' Leads With ' + demTotal + ' Electoral Votes'
: repTotal >= 270
? repName + ' Leads With ' + repTotal + ' Electoral Votes'
: 'Electoral Map Tied at ' + demTotal + ' Votes';
headline.textContent = 'Presidential Polling Projections: ' + leaderText;
} else if (activeTab === 'senate') {
var curDemSen = Number(q.dem_senate_seats) || 50;
var diff = demTotal - curDemSen;
var diffStr = diff > 0 ? ' (+' + diff + ')' : diff < 0 ? ' (' + diff + ')' : '';
headline.textContent = 'U.S. Senate Projections: ' + (demTotal >= 51 ? 'Democrats Projected at ' + demTotal + ' Seats' + diffStr : 'Republicans Projected at ' + repTotal + ' Seats');
} else {
headline.textContent = 'Gubernatorial Projections: ' + demTotal + ' Democratic · ' + repTotal + ' Republican';
}
scoreboard.textContent = '';
scoreboard.style.cssText = 'margin-bottom:12px;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;';
var numsRow = document.createElement('div');
numsRow.style.cssText = 'display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:5px;';
var leftSide = document.createElement('div');
var dBig = document.createElement('div');
dBig.style.cssText = 'font-size:2.4em;font-weight:800;line-height:1;letter-spacing:-0.02em;color:' + demCol + ';';
dBig.textContent = String(demTotal);
var dSub = document.createElement('div');
dSub.style.cssText = 'font-size:13px;font-weight:700;margin-top:3px;color:' + demCol + ';';
dSub.textContent = (activeTab === 'pres' ? demName : 'Democrats') + (demTotal >= (activeTab === 'pres' ? 270 : activeTab === 'senate' ? 51 : 999) ? ' ✓' : '');
leftSide.appendChild(dBig);
leftSide.appendChild(dSub);
var rightSide = document.createElement('div');
rightSide.style.cssText = 'text-align:right;';
var rBig = document.createElement('div');
rBig.style.cssText = 'font-size:2.4em;font-weight:800;line-height:1;letter-spacing:-0.02em;color:' + repCol + ';';
rBig.textContent = String(repTotal);
var rSub = document.createElement('div');
rSub.style.cssText = 'font-size:13px;font-weight:700;margin-top:3px;color:' + repCol + ';';
rSub.textContent = (repTotal >= (activeTab === 'pres' ? 270 : activeTab === 'senate' ? 51 : 999) ? '✓ ' : '') + (activeTab === 'pres' ? repName : 'Republicans');
rightSide.appendChild(rBig);
rightSide.appendChild(rSub);
numsRow.appendChild(leftSide);
numsRow.appendChild(rightSide);
scoreboard.appendChild(numsRow);
var maxTotal = Math.max(1, demTotal + repTotal);
var barWrap = document.createElement('div');
barWrap.style.cssText = 'position:relative;width:100%;height:14px;background:rgba(128,128,128,0.22);display:flex;overflow:hidden;border-radius:2px;margin:4px 0;';
var barDem = document.createElement('div');
barDem.style.cssText = 'height:100%;transition:width 0.25s ease;width:' + ((demTotal / maxTotal) * 100).toFixed(2) + '%;background-color:' + demCol + ';';
var barMid = document.createElement('div');
barMid.style.cssText = 'position:absolute;left:50%;top:0;bottom:0;width:2px;z-index:2;background:' + (isDarkMode ? 'rgb(255,255,255)' : 'rgb(18,18,18)') + ';';
var barRep = document.createElement('div');
barRep.style.cssText = 'height:100%;margin-left:auto;transition:width 0.25s ease;width:' + ((repTotal / maxTotal) * 100).toFixed(2) + '%;background-color:' + repCol + ';';
barWrap.appendChild(barDem);
barWrap.appendChild(barMid);
barWrap.appendChild(barRep);
scoreboard.appendChild(barWrap);
var barFoot = document.createElement('div');
barFoot.style.cssText = 'display:flex;justify-content:space-between;align-items:center;font-size:11px;opacity:0.85;margin-top:3px;';
var leftNote = document.createElement('span');
leftNote.textContent = 'Click any state to inspect county-level shifts';
var midNote = document.createElement('strong');
midNote.style.cssText = 'letter-spacing:0.04em;';
midNote.textContent = activeTab === 'pres' ? '▲ 270 TO WIN' : activeTab === 'senate' ? '▲ 51 FOR MAJORITY' : 'ACTIVE RACES';
var rightNote = document.createElement('span');
rightNote.textContent = tippingText + 'Flips vs 2020: ' + flipCount + ' · Tossups (<2%): ' + tossupCount;
barFoot.appendChild(leftNote);
barFoot.appendChild(midNote);
barFoot.appendChild(rightNote);
scoreboard.appendChild(barFoot);
}
function renderPaletteLegend(meta) {
if (!meta) return;
meta.textContent = '';
var keyDiv = document.createElement('div');
keyDiv.style.cssText = 'display:flex;align-items:center;gap:4px;flex-wrap:wrap;font-size:11px;';
if (mapViewMode === 'flips') {
var items = [
{ col: 'rgb(19, 80, 135)', lbl: 'Dem Flip' },
{ col: isDarkMode ? 'rgb(30, 48, 72)' : 'rgb(219, 234, 254)', lbl: 'Dem Hold' },
{ col: 'rgb(153, 27, 27)', lbl: 'Rep Flip' },
{ col: isDarkMode ? 'rgb(72, 32, 32)' : 'rgb(254, 226, 226)', lbl: 'Rep Hold' }
];
items.forEach(function(it) {
var sw = document.createElement('span');
sw.style.cssText = 'display:inline-block;width:12px;height:12px;border:1px solid rgba(0,0,0,0.28);background-color:' + it.col + ';margin-left:6px;';
var tx = document.createElement('span');
tx.textContent = it.lbl;
keyDiv.appendChild(sw);
keyDiv.appendChild(tx);
});
meta.appendChild(keyDiv);
return;
}
var pal = palettes[activePalette] || palettes.nyt;
var dLbl = document.createElement('strong');
dLbl.textContent = 'D: ';
keyDiv.appendChild(dLbl);
var dSwatches = (activePalette === 'wiki' && wikiGranular)
? pal.dem8.slice().reverse()
: pal.dem.slice().reverse();
dSwatches.forEach(function(col) {
var sw = document.createElement('span');
sw.style.cssText = 'display:inline-block;width:12px;height:12px;border:1px solid rgba(0,0,0,0.28);background-color:' + col + ';';
keyDiv.appendChild(sw);
});
var sep = document.createElement('span');
sep.textContent = ' | ';
sep.style.cssText = 'opacity:0.5;margin:0 5px;';
keyDiv.appendChild(sep);
var rLbl = document.createElement('strong');
rLbl.textContent = 'R: ';
keyDiv.appendChild(rLbl);
var rSwatches = (activePalette === 'wiki' && wikiGranular)
? pal.rep8.slice().reverse()
: pal.rep.slice().reverse();
rSwatches.forEach(function(col) {
var sw = document.createElement('span');
sw.style.cssText = 'display:inline-block;width:12px;height:12px;border:1px solid rgba(0,0,0,0.28);background-color:' + col + ';';
keyDiv.appendChild(sw);
});
var rangeNote = document.createElement('span');
rangeNote.textContent = (activePalette === 'wiki' && wikiGranular)
? ' (40+ / 30 / 20 / 15 / 10 / 5 / 2 / <2)'
: ' (15+ / 5–15 / 1–5 / <1)';
rangeNote.style.cssText = 'opacity:0.75;margin-left:5px;';
keyDiv.appendChild(rangeNote);
meta.appendChild(keyDiv);
}
function updateMap() {
var drawer = document.getElementById('polling-map-drawer') || document.querySelector('.polling-map-drawer');
if (!drawer) return;
if (zoomedState) {
window.openStateCountyView(zoomedState);
return;
}
ensureDrawerContent(drawer);
var q = getQ();
var polling = getPolling();
var svg = drawer.querySelector('.polling-map-svg-wrap svg');
if (!q || !polling || !svg || !mapReady) return;
var yr = Number(q.year) || 2021;
var activeList = getActiveRaces(q, activeTab);
var demTotal = 0, repTotal = 0;
var tossupCount = 0;
var flipCount = 0;
var activeResults = [];
if (activeTab === 'senate') {
if (yr >= 2023) {
demTotal = 28;
repTotal = 39;
} else {
demTotal = 36;
repTotal = 30;
}
}
var tip = drawer.querySelector('.polling-map-tooltip');
if (!tip) {
tip = document.createElement('div');
tip.className = 'polling-map-tooltip';
drawer.appendChild(tip);
}
tip.classList.remove('visible');
states.forEach(function(pair) {
var code = pair.at(0);
var name = pair.at(1);
var res = calcRaceResult(q, polling, code, activeTab);
if (!res) return;
var prevM = base2020Margin[code] !== undefined ? base2020Margin[code] : 0;
var isFlipped = (res.margin >= 0 && prevM < 0) || (res.margin < 0 && prevM >= 0);
var isActive = (activeList === null) || (activeList.indexOf(code) !== -1);
if (isActive) {
activeResults.push({ code: code, name: res.name, margin: res.margin, ev: Number(res.ev) || 1 });
if (Math.abs(res.margin) < 2.0) tossupCount += 1;
if (isFlipped) flipCount += 1;
if (activeTab === 'pres') {
if (res.margin >= 0) demTotal += Number(res.ev);
else repTotal += Number(res.ev);
} else {
if (res.margin >= 0) demTotal += 1;
else repTotal += 1;
}
}
var shape = findStateShape(svg, code, name);
if (!shape) return;
var inactiveFill = isDarkMode ? 'rgb(38,38,38)' : 'rgb(229,229,229)';
var col = inactiveFill;
if (isActive) {
col = (mapViewMode === 'flips') ? colorForFlip(res.margin, prevM) : colorForMargin(res.margin);
}
shape.style.setProperty('fill', col, 'important');
shape.setAttribute('fill', col);
shape.querySelectorAll('path, circle, polygon').forEach(function(el) {
el.style.setProperty('fill', col, 'important');
el.setAttribute('fill', col);
});
shape.classList.add('polling-map-state');
shape.onclick = function(e) {
e.stopPropagation();
window.openStateCountyView(code);
};
shape.onpointerenter = function(e) {
renderTooltipDOM(tip, code, res, activeTab, isActive, prevM);
tip.classList.add('visible');
var r = drawer.getBoundingClientRect();
tip.style.left = Math.min(e.clientX - r.left + 12, r.width - 280) + 'px';
tip.style.top = Math.min(e.clientY - r.top + 12, r.height - 165) + 'px';
};
shape.onpointermove = shape.onpointerenter;
shape.onpointerleave = function() {
tip.classList.remove('visible');
};
});
var tippingText = '';
if (activeTab === 'pres' || activeTab === 'senate') {
var sorted = activeResults.slice().sort(function(a, b) { return b.margin - a.margin; });
var cum = (activeTab === 'senate') ? (yr >= 2023 ? 28 : 36) : 0;
var target = (activeTab === 'pres') ? 270 : 51;
for (var i = 0; i < sorted.length; i++) {
cum += (activeTab === 'pres') ? sorted[i].ev : 1;
if (cum >= target) {
var tm = sorted[i].margin;
var tPre = tm > 0 ? 'D+' : tm < 0 ? 'R+' : 'Even ';
tippingText = 'Tipping Point: ' + sorted[i].name + ' (' + tPre + Math.abs(tm).toFixed(1) + ') · ';
break;
}
}
}
renderNytScoreboard(q, activeTab, demTotal, repTotal, tippingText, tossupCount, flipCount);
renderPaletteLegend(drawer.querySelector('.polling-map-meta'));
}
function tryLoadSvg(urls, idx, wrap) {
if (idx >= urls.length) {
svgLoading = false;
wrap.textContent = 'Failed to load U.S. SVG map.';
return;
}
fetch(urls[idx])
.then(function(r) { if (!r.ok) throw new Error(r.status); return r.text(); })
.then(function(txt) {
var doc = new DOMParser().parseFromString(txt, 'image/svg+xml');
var parsed = doc.querySelector('svg');
if (!parsed) throw new Error('Bad SVG');
var svg = document.importNode(parsed, true);
svg.removeAttribute('width');
svg.removeAttribute('height');
if (!svg.getAttribute('viewBox')) svg.setAttribute('viewBox', '0 0 959 593');
svg.querySelectorAll('title').forEach(function(t) { t.remove(); });
var dc = findStateShape(svg, 'DC', 'District of Columbia');
if (dc && dc.tagName.toLowerCase() === 'circle') {
dc.setAttribute('r', '6');
}
wrap.textContent = '';
wrap.appendChild(svg);
mapReady = true;
svgLoading = false;
updateMap();
})
.catch(function() { tryLoadSvg(urls, idx + 1, wrap); });
}
// ============================================================================
// TPP / NYT-STYLE STATE -> COUNTY ZOOM & DEMOGRAPHIC SIMULATOR
// ============================================================================
var stateFips = {
AL:'01',AK:'02',AZ:'04',AR:'05',CA:'06',CO:'08',CT:'09',DE:'10',DC:'11',
FL:'12',GA:'13',HI:'15',ID:'16',IL:'17',IN:'18',IA:'19',KS:'20',KY:'21',
LA:'22',ME:'23',MD:'24',MA:'25',MI:'26',MN:'27',MS:'28',MO:'29',MT:'30',
NE:'31',NV:'32',NH:'33',NJ:'34',NM:'35',NY:'36',NC:'37',ND:'38',OH:'39',
OK:'40',OR:'41',PA:'42',RI:'44',SC:'45',SD:'46',TN:'47',TX:'48',UT:'49',
VT:'50',VA:'51',WA:'53',WV:'54',WI:'55',WY:'56'
};
var countyData = null;
function loadCountyAssets(callback, wrap) {
if (countyData) {
callback();
return;
}
fetch('counties.json')
.then(function(r) {
if (!r.ok) throw new Error('HTTP ' + r.status + ' loading counties.json');
return r.json();
})
.then(function(d) {
countyData = d;
callback();
})
.catch(function(err) {
if (wrap) wrap.textContent = 'County map error: ' + (err && err.message ? err.message : err);
});
}
function simulateStateCounties(q, polling, stCode, tab) {
var stRes = calcRaceResult(q, polling, stCode, tab);
if (!stRes || !countyData) return [];
var prefix = stateFips[stCode];
if (!prefix) return [];
var nat = q.nat_support || {};
if (!q.base_nat_support && nat.geo && nat.edu) {
q.base_nat_support = {
urban: Number(nat.geo.urban) || 65,
suburban: Number(nat.geo.suburban) || 50,
rural: Number(nat.geo.rural) || 33,
college: Number(nat.edu.college) || 58,
noncollege: Number(nat.edu.noncollege) || 44
};
}
var base = q.base_nat_support || { urban: 65, suburban: 50, rural: 33, college: 58, noncollege: 44 };
var dUrban   = ((nat.geo && nat.geo.urban) || base.urban) - base.urban;
var dSuburb  = ((nat.geo && nat.geo.suburban) || base.suburban) - base.suburban;
var dRural   = ((nat.geo && nat.geo.rural) || base.rural) - base.rural;
var dCollege = ((nat.edu && nat.edu.college) || base.college) - base.college;
var dWWC     = ((nat.edu && nat.edu.noncollege) || base.noncollege) - base.noncollege;
var coalitionTilt = ((dUrban - dRural) * 0.75) + ((dCollege - dWWC) * 0.65);
var list = [];
var weightedSum = 0;
var totalWeight = 0;
Object.keys(countyData).forEach(function(fips) {
if (fips.slice(0, 2) !== prefix) return;
var entry = countyData[fips];
var cName = entry.at(0);
var baseDem = Number(entry.at(1));
var base20M = +(baseDem - (100 - baseDem)).toFixed(2);
var weight = Number(entry.at(2)) || 1;
var urbanIndex = Math.max(-1.6, Math.min(1.6, (baseDem - 48) / 22));
var suburbWeight = Math.max(0, 1 - Math.abs(baseDem - 50) / 15);
var rawDem = baseDem + (urbanIndex * coalitionTilt) + (suburbWeight * dSuburb * 0.8);
list.push({ fips: fips, name: cName, dem: rawDem, weight: weight, prevMargin: base20M });
weightedSum += rawDem * weight;
totalWeight += weight;
});
if (list.length === 0 || totalWeight === 0) return [];
var currentAvg = weightedSum / totalWeight;
var adjust = stRes.dem - currentAvg;
list.forEach(function(c) {
c.dem = +(Math.max(1, Math.min(99, c.dem + adjust))).toFixed(2);
c.rep = +(100 - c.dem).toFixed(2);
c.margin = +(c.dem - c.rep).toFixed(2);
});
return list;
}
window.openStateCountyView = function(stCode) {
var drawer = document.getElementById('polling-map-drawer') || document.querySelector('.polling-map-drawer');
if (!drawer) return;
zoomedState = stCode;
ensureDrawerContent(drawer);
renderPaletteLegend(drawer.querySelector('.polling-map-meta'));
var wrap = drawer.querySelector('.polling-map-svg-wrap');
if (!wrap) return;
wrap.textContent = 'Loading ' + stCode + ' county map...';
loadCountyAssets(function() {
var q = getQ();
var polling = getPolling();
if (!q || !polling || !countyData) return;
var counties = simulateStateCounties(q, polling, stCode, activeTab);
var stRes = calcRaceResult(q, polling, stCode, activeTab);
var ns = 'http://' + 'www.' + 'w3.org/2000/svg';
var stSvg = document.createElementNS(ns, 'svg');
stSvg.style.width = '100%';
stSvg.style.maxHeight = '60vh';
stSvg.style.display = 'block';
stSvg.style.margin = '0 auto';
var outlineGroup = document.createElementNS(ns, 'g');
var fillGroup = document.createElementNS(ns, 'g');
var demCounties = 0, repCounties = 0, flippedCounties = 0;
var tip = drawer.querySelector('.polling-map-tooltip');
if (tip) tip.classList.remove('visible');
counties.forEach(function(c) {
if (c.margin >= 0) demCounties += 1;
else repCounties += 1;
if ((c.margin >= 0 && c.prevMargin < 0) || (c.margin < 0 && c.prevMargin >= 0)) flippedCounties += 1;
var entry = countyData[c.fips];
var dStr = entry && entry.at(3);
if (!dStr) return;
var backPath = document.createElementNS(ns, 'path');
backPath.setAttribute('d', dStr);
backPath.style.setProperty('fill', 'none', 'important');
backPath.style.setProperty('stroke', isDarkMode ? 'rgb(102,102,102)' : 'rgb(18,18,18)', 'important');
backPath.style.setProperty('stroke-width', '1.4px', 'important');
backPath.style.setProperty('stroke-linejoin', 'round', 'important');
 outlineGroup.appendChild(backPath);

        var isCountyFlipped = (c.margin >= 0 && c.prevMargin < 0) || (c.margin < 0 && c.prevMargin >= 0);
        var col = colorForMargin(c.margin);
        if (mapViewMode === 'flips') {
          if (isCountyFlipped) col = c.margin >= 0 ? 'rgb(19, 80, 135)' : 'rgb(153, 27, 27)';
          else col = c.margin >= 0 ? (isDarkMode ? 'rgb(30, 48, 72)' : 'rgb(219, 234, 254)') : (isDarkMode ? 'rgb(72, 32, 32)' : 'rgb(254, 226, 226)');
        }

        var path = document.createElementNS(ns, 'path');
        path.setAttribute('d', dStr);
        path.setAttribute('class', 'nyt-county-path');
        path.style.setProperty('fill', col, 'important');
        path.style.setProperty('stroke', isDarkMode ? 'rgb(24,24,24)' : 'rgb(255,255,255)', 'important');
        path.style.setProperty('stroke-width', '0.45px', 'important');
        path.style.setProperty('stroke-linejoin', 'round', 'important');

        path.onpointerenter = function(e) {
          if (!tip) return;
          renderTooltipDOM(tip, c.fips, {
            name: c.name,
            ev: 0,
            dem: c.dem,
            rep: c.rep,
            margin: c.margin,
            prevMargin: c.prevMargin,
            demCand: 'Democrat',
            repCand: 'Republican'
          }, 'county', true);
          tip.classList.add('visible');
          var r = drawer.getBoundingClientRect();
          tip.style.left = Math.min(e.clientX - r.left + 12, r.width - 280) + 'px';
          tip.style.top = Math.min(e.clientY - r.top + 12, r.height - 155) + 'px';
        };
        path.onpointermove = path.onpointerenter;
        path.onpointerleave = function() {
          if (tip) tip.classList.remove('visible');
        };

        fillGroup.appendChild(path);
      });

      stSvg.appendChild(outlineGroup);
      stSvg.appendChild(fillGroup);

      var countyBar = document.createElement('div');
      countyBar.className = 'nyt-county-header-bar';
      var demCol = isDarkMode ? 'rgb(96, 165, 250)' : 'rgb(19, 80, 135)';
      var repCol = isDarkMode ? 'rgb(248, 113, 113)' : 'rgb(153, 27, 27)';
      if (stRes) {
        countyBar.style.borderLeftColor = stRes.margin >= 0 ? demCol : repCol;
        var leftSummary = document.createElement('div');
        var stBold = document.createElement('strong');
        stBold.textContent = stRes.name + ' County Map';
        leftSummary.appendChild(stBold);
        var flipNote = mapViewMode === 'flips' ? (' · ' + flippedCounties + ' Flipped Counties') : '';
        leftSummary.appendChild(document.createTextNode(' · ' + demCounties + ' Democratic, ' + repCounties + ' Republican' + flipNote));

        var rightSummary = document.createElement('div');
        rightSummary.style.fontSize = '12px';
        rightSummary.style.fontWeight = '600';
        var demName = (stRes.demCand && stRes.demCand !== 'Generic Democrat') ? stRes.demCand : 'Democrat';
        var repName = (stRes.repCand && stRes.repCand !== 'Generic Republican') ? stRes.repCand : 'Republican';
        rightSummary.textContent = demName + ' ' + stRes.dem.toFixed(1) + '% · ' + repName + ' ' + stRes.rep.toFixed(1) + '%';

        countyBar.appendChild(leftSummary);
        countyBar.appendChild(rightSummary);
      }

      wrap.textContent = '';
      wrap.appendChild(countyBar);
      wrap.appendChild(stSvg);

      var bbox = fillGroup.getBBox();
      if (bbox && bbox.width > 0 && bbox.height > 0) {
        var pad = Math.max(bbox.width, bbox.height) * 0.06;
        stSvg.setAttribute('viewBox', (bbox.x - pad) + ' ' + (bbox.y - pad) + ' ' + (bbox.width + pad * 2) + ' ' + (bbox.height + pad * 2));
      }

      var headline = drawer.querySelector('.nyt-headline');
      if (headline && stRes) {
        var m = stRes.margin;
        var pre = m > 0 ? 'D+' : m < 0 ? 'R+' : 'Even ';
        headline.textContent = stRes.name + ' County Projections: ' + pre + Math.abs(m).toFixed(2);
      }
    }, wrap);
  };

  // ============================================================================
  // DOCKED, EXPANDABLE NYT NEWS SIDEBAR (SOLID BG, PINNED TO TOP OF PAGE)
  // ============================================================================
  function buildNytSectionIcon(iconType) {
    var ns = 'http://' + 'www.' + 'w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', '16');
    svg.setAttribute('height', '16');
    svg.style.cssText = 'flex-shrink:0;opacity:0.85;vertical-align:middle;';

    var makeEl = function(tag, attrs) {
      var el = document.createElementNS(ns, tag);
      Object.keys(attrs).forEach(function(k) { el.setAttribute(k, attrs[k]); });
      return el;
    };

    var strokeCol = 'currentColor';
    if (iconType === 'globe') {
      svg.appendChild(makeEl('circle', { cx: '12', cy: '12', r: '9.5', fill: 'none', stroke: strokeCol, 'stroke-width': '1.6' }));
      svg.appendChild(makeEl('ellipse', { cx: '12', cy: '12', rx: '4.5', ry: '9.5', fill: 'none', stroke: strokeCol, 'stroke-width': '1.3' }));
      svg.appendChild(makeEl('line', { x1: '2.8', y1: '9', x2: '21.2', y2: '9', stroke: strokeCol, 'stroke-width': '1.2' }));
      svg.appendChild(makeEl('line', { x1: '2.8', y1: '15', x2: '21.2', y2: '15', stroke: strokeCol, 'stroke-width': '1.2' }));
    } else if (iconType === 'ballot') {
      svg.appendChild(makeEl('rect', { x: '3.5', y: '10', width: '17', height: '10.5', rx: '1', fill: 'none', stroke: strokeCol, 'stroke-width': '1.6' }));
      svg.appendChild(makeEl('line', { x1: '7', y1: '13', x2: '17', y2: '13', stroke: strokeCol, 'stroke-width': '1.6' }));
      svg.appendChild(makeEl('polygon', { points: '9,13 11,4 16,5.5 14,13', fill: 'none', stroke: strokeCol, 'stroke-width': '1.5' }));
    } else if (iconType === 'capitol') {
      svg.appendChild(makeEl('line', { x1: '12', y1: '2', x2: '12', y2: '5', stroke: strokeCol, 'stroke-width': '1.5' }));
      svg.appendChild(makeEl('path', { d: 'M7 11 C7 6.8, 17 6.8, 17 11 Z', fill: 'none', stroke: strokeCol, 'stroke-width': '1.5' }));
      svg.appendChild(makeEl('rect', { x: '5', y: '11', width: '14', height: '3.5', fill: 'none', stroke: strokeCol, 'stroke-width': '1.4' }));
      svg.appendChild(makeEl('rect', { x: '3', y: '14.5', width: '18', height: '5.5', fill: 'none', stroke: strokeCol, 'stroke-width': '1.6' }));
      svg.appendChild(makeEl('line', { x1: '7', y1: '14.5', x2: '7', y2: '20', stroke: strokeCol, 'stroke-width': '1.3' }));
      svg.appendChild(makeEl('line', { x1: '12', y1: '14.5', x2: '12', y2: '20', stroke: strokeCol, 'stroke-width': '1.3' }));
      svg.appendChild(makeEl('line', { x1: '17', y1: '14.5', x2: '17', y2: '20', stroke: strokeCol, 'stroke-width': '1.3' }));
    } else {
      svg.appendChild(makeEl('rect', { x: '5', y: '3', width: '14', height: '18', rx: '1.5', fill: 'none', stroke: strokeCol, 'stroke-width': '1.6' }));
      svg.appendChild(makeEl('line', { x1: '8.5', y1: '8', x2: '15.5', y2: '8', stroke: strokeCol, 'stroke-width': '1.4' }));
      svg.appendChild(makeEl('line', { x1: '8.5', y1: '12', x2: '15.5', y2: '12', stroke: strokeCol, 'stroke-width': '1.4' }));
      svg.appendChild(makeEl('line', { x1: '8.5', y1: '16', x2: '13', y2: '16', stroke: strokeCol, 'stroke-width': '1.4' }));
    }
    return svg;
  }

  var lastNewsHash = '';

  function syncDockedNewsPanel() {
    var box = document.querySelector('.scrollable-box');
    var q = getQ();
    if (!q) return;
 var engine = window.dendryUI && window.dendryUI.dendryEngine;
    var curScene = (engine && engine.state && engine.state.sceneId) || 'main';
    var existingDock = document.getElementById('nyt-news-dock');
    if (curScene !== 'main') {
      if (existingDock) existingDock.style.display = 'none';
      return;
    }
    var dock = document.getElementById('nyt-news-dock');
    if (!dock) {
      dock = document.createElement('div');
      dock.id = 'nyt-news-dock';
      document.body.appendChild(dock);
    }

    var mainCol = (box && box.parentElement) || document.getElementById('content') || document.querySelector('#page');
    var leftPos = 665;
    if (mainCol) {
      var rect = mainCol.getBoundingClientRect();
      if (rect && rect.right > 200 && rect.right < window.innerWidth - 60) {
        leftPos = Math.round(rect.right + 6);
      }
    }

    var maxAvailWidth = Math.max(260, window.innerWidth - leftPos - 14);
    var panelWidth = Math.min(430, maxAvailWidth);

    dock.style.cssText =
      'position:absolute;top:38px;left:' + leftPos + 'px;z-index:35;display:flex;align-items:flex-start;pointer-events:none;';

    var handle = dock.querySelector('.nyt-news-handle');
    if (!handle) {
      handle = document.createElement('button');
      handle.type = 'button';
      handle.className = 'nyt-news-handle';
      handle.onclick = function(e) {
        e.stopPropagation();
        isNewsOpen = !isNewsOpen;
        lastNewsHash = '';
        syncDockedNewsPanel();
      };
      dock.appendChild(handle);
    }

    var bgCol = isNewsDark ? 'rgb(18, 18, 18)' : 'rgb(255, 255, 255)';
    var fgCol = isNewsDark ? 'rgb(243, 243, 243)' : 'rgb(18, 18, 18)';
    var borderCol = isNewsDark ? 'rgb(85, 85, 85)' : 'rgb(18, 18, 18)';
    var cardBg = isNewsDark ? 'rgb(28, 28, 28)' : 'rgb(250, 249, 246)';
    var cardBorder = isNewsDark ? 'rgb(55, 55, 55)' : 'rgb(216, 212, 200)';

    handle.style.cssText =
      'pointer-events:auto;writing-mode:vertical-rl;text-orientation:mixed;padding:12px 6px;' +
      'background-color:' + bgCol + ';color:' + fgCol + ';border:1.5px solid ' + borderCol + ';' +
      'border-right:' + (isNewsOpen ? 'none' : '1.5px solid ' + borderCol) + ';' +
      'font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;font-size:12px;font-weight:700;letter-spacing:0.04em;' +
      'cursor:pointer;box-shadow:0 4px 12px rgba(0,0,0,0.22);margin-top:34px;border-radius:3px 0 0 3px;opacity:1;';
    handle.textContent = isNewsOpen ? 'Close news' : 'Open news';

    var sheet = dock.querySelector('.nyt-news-sheet');
    if (!sheet) {
      sheet = document.createElement('div');
      sheet.className = 'nyt-news-sheet';
      dock.appendChild(sheet);
    }

    if (!isNewsOpen) {
sheet.style.display = 'none';
return;
}
var yr = Number(q.year) || 2021;
var mo = Math.max(1, Math.min(12, Number(q.month) || 1));
var rawHtml = box ? box.innerHTML : '';
var currentHash = yr + '-' + mo + '-' + isNewsDark + '-' + rawHtml.length + '-' + rawHtml.slice(0, 120);
sheet.style.cssText =
'pointer-events:auto;display:flex;flex-direction:column;width:' + panelWidth + 'px;max-height:84vh;' +
'background-color:' + bgCol + ';color:' + fgCol + ';border:1.5px solid ' + borderCol + ';' +
'box-shadow:0 8px 24px rgba(0,0,0,0.3);padding:12px 14px;overflow-y:auto;font-family:Georgia,"Times New Roman",serif;opacity:1;';
if (currentHash === lastNewsHash) return;
lastNewsHash = currentHash;
sheet.textContent = '';
var topBar = document.createElement('div');
topBar.style.cssText = 'display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid ' + borderCol + ';padding-bottom:6px;margin-bottom:10px;';
var titleGroup = document.createElement('div');
var liveTag = document.createElement('span');
liveTag.style.cssText = 'display:inline-block;background-color:rgb(194,45,45);color:rgb(255,255,255);font-family:-apple-system,sans-serif;font-weight:700;font-size:9px;letter-spacing:0.06em;padding:2px 4px;border-radius:2px;margin-right:6px;vertical-align:middle;';
liveTag.textContent = 'LIVE';
titleGroup.appendChild(liveTag);
var mastTitle = document.createElement('strong');
mastTitle.style.cssText = 'font-size:1.15em;letter-spacing:-0.01em;';
mastTitle.textContent = monthNamesFull.at(mo - 1) + ' ' + yr + ' Briefing';
titleGroup.appendChild(mastTitle);
var darkToggle = document.createElement('button');
darkToggle.type = 'button';
darkToggle.style.cssText =
'background-color:' + (isNewsDark ? 'rgb(38,38,38)' : 'rgb(242,242,242)') + ';color:' + fgCol + ';border:1px solid ' + borderCol + ';' +
'font-family:-apple-system,sans-serif;font-size:11px;padding:2px 7px;cursor:pointer;border-radius:2px;';
darkToggle.textContent = isNewsDark ? 'Light' : 'Dark';
darkToggle.onclick = function() {
isNewsDark = !isNewsDark;
lastNewsHash = '';
syncDockedNewsPanel();
};
topBar.appendChild(titleGroup);
topBar.appendChild(darkToggle);
sheet.appendChild(topBar);
var categories = [
{ heading: 'Electoral News', icon: 'ballot' },
{ heading: 'Republican News', icon: 'capitol' },
{ heading: 'Policy News', icon: 'policy' },
{ heading: 'Foreign News', icon: 'globe' }
];
var pCloseRe = new RegExp('\x3c/p\x3e', 'gi');
var tagRe = new RegExp('\x3c[^\x3e]\x3e', 'g');
var brSplitRe = new RegExp('\x3cbr\s/?\x3e\s*\x3cbr\s*/?\x3e|\n\s*\n');
categories.forEach(function(cat) {
var card = document.createElement('div');
card.style.cssText =
'background-color:' + cardBg + ';border:1px solid ' + cardBorder + ';' +
'border-top:2.5px solid ' + borderCol + ';padding:9px 11px;margin-bottom:10px;';
var cHead = document.createElement('div');
cHead.style.cssText = 'display:flex;align-items:center;gap:7px;border-bottom:1px solid rgba(128,128,128,0.28);padding-bottom:5px;margin-bottom:7px;';
cHead.appendChild(buildNytSectionIcon(cat.icon));
var cTitle = document.createElement('h3');
cTitle.style.cssText = 'margin:0;font-size:1.05em;font-weight:700;';
cTitle.textContent = cat.heading;
cHead.appendChild(cTitle);
card.appendChild(cHead);
var cBody = document.createElement('div');
cBody.style.cssText = 'max-height:175px;overflow-y:auto;padding-right:4px;font-size:0.93em;line-height:1.52;';
var foundSection = null;
if (box) {
var headings = box.querySelectorAll('h1');
for (var i = 0; i < headings.length; i++) {
if (headings[i].textContent.trim().toLowerCase() === cat.heading.toLowerCase()) {
var next = headings[i].nextElementSibling;
if (next && next.classList.contains('news-section')) foundSection = next;
break;
}
}
}
if (foundSection && foundSection.innerHTML.trim().length > 0) {
var strayLtRe = new RegExp('\\x3c\\s*$', 'g');
var cleaned = foundSection.innerHTML.replace(pCloseRe, '\n\n').replace(strayLtRe, '');
var blocks = cleaned.split(brSplitRe).filter(function(s) {
return s.replace(tagRe, '').trim().length > 0;
});
if (blocks.length > 0) {
blocks.forEach(function(bHtml, idx) {
var item = document.createElement('div');
item.style.cssText = idx < blocks.length - 1
? 'padding-bottom:8px;margin-bottom:8px;border-bottom:1px dashed rgba(128,128,128,0.3);'
: '';
item.innerHTML = bHtml.trim();
cBody.appendChild(item);
});
} else {
var emptySub = document.createElement('div');
emptySub.style.cssText = 'opacity:0.65;font-style:italic;';
emptySub.textContent = 'No major dispatches reported this month.';
cBody.appendChild(emptySub);
}
} else {
var emptyMsg = document.createElement('div');
emptyMsg.style.cssText = 'opacity:0.65;font-style:italic;';
emptyMsg.textContent = 'No major dispatches reported this month.';
cBody.appendChild(emptyMsg);
}
card.appendChild(cBody);
sheet.appendChild(card);
});
}
function initObserver() {
addStyles();
var drawer = document.getElementById('polling-map-drawer') || document.querySelector('.polling-map-drawer');
if (drawer) {
var isUpdating = false;
var safeUpdate = function() {
if (isUpdating) return;
isUpdating = true;
try { updateMap(); } finally { isUpdating = false; }
};
var obs = new MutationObserver(function() {
if (drawer.classList.contains('open')) safeUpdate();
});
obs.observe(drawer, { attributes: true, attributeFilter: ['class', 'style'] });
if (drawer.classList.contains('open')) safeUpdate();
}
document.addEventListener('click', function() {
setTimeout(function() {
updateMap();
syncDockedNewsPanel();
}, 50);
});
window.addEventListener('resize', function() {
lastNewsHash = '';
syncDockedNewsPanel();
});
}
window.openPollingMap = updateMap;
window.updatePollingMap = updateMap;
if (document.readyState === 'loading') {
document.addEventListener('DOMContentLoaded', initObserver);
} else {
initObserver();
}
// ============================================================================
// U.S. ECONOMIC HISTORY DASHBOARD MODAL (FLICKER-FREE SIDEBAR BUTTON)
// ============================================================================
var monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function ensureHistory(q) {
var curInf = Number(q.inflation !== undefined ? q.inflation : 1.4);
if (isNaN(curInf)) curInf = 1.4;
var curUnemp = Number(q.unemployment !== undefined ? q.unemployment : (q.unemployed !== undefined ? q.unemployed : 6.3));
if (isNaN(curUnemp)) curUnemp = 6.3;
var curGdp = Number(q.us_gdp !== undefined ? q.us_gdp : (q.gdp !== undefined ? q.gdp : 21.8));
if (isNaN(curGdp) || curGdp <= 0) curGdp = 21.8;
var curBudget = Number(q.budget !== undefined ? q.budget : -29);
if (isNaN(curBudget)) curBudget = -29;
var curSp = Number(q.sp500 !== undefined ? q.sp500 : (q.sp_500 !== undefined ? q.sp_500 : 3714));
if (isNaN(curSp) || curSp <= 0) curSp = 3714;
if (!q.econ_history) {
q.econ_history = {
labels: ['Feb 20','Mar 20','Apr 20','May 20','Jun 20','Jul 20','Aug 20','Sep 20','Oct 20','Nov 20','Dec 20','Jan 21'],
inflation:    [2.3, 1.5, 0.3, 0.1, 0.6, 1.0, 1.3, 1.4, 1.2, 1.2, 1.4, curInf],
unemployment: [3.5, 4.4, 14.8, 13.3, 11.1, 10.2, 8.4, 7.9, 6.9, 6.7, 6.7, curUnemp],
gdp:          [21.5, 21.1, 19.6, 19.8, 20.4, 21.0, 21.4, 21.6, 21.7, 21.8, 21.8, curGdp],
budget:       [-18, -22, -31, -34, -33, -32, -31, -31, -30, -30, -29, curBudget],
sp500:        [2954, 2585, 2912, 3044, 3100, 3271, 3500, 3363, 3270, 3622, 3756, curSp]
};
}
var h = q.econ_history;
if (!h.gdp) h.gdp = [21.5, 21.1, 19.6, 19.8, 20.4, 21.0, 21.4, 21.6, 21.7, 21.8, 21.8, curGdp];
if (!h.unemployment || isNaN(h.unemployment.at(-1))) h.unemployment = [3.5, 4.4, 14.8, 13.3, 11.1, 10.2, 8.4, 7.9, 6.9, 6.7, 6.7, curUnemp];
if (!h.sp500 || isNaN(h.sp500.at(-1))) h.sp500 = [2954, 2585, 2912, 3044, 3100, 3271, 3500, 3363, 3270, 3622, 3756, curSp];
var yr = Number(q.year) || 2021;
var mo = Math.max(1, Math.min(12, Number(q.month) || 1));
var currentLabel = monthNames.at(mo - 1) + ' ' + String(yr).slice(-2);
var lastIdx = h.labels.length - 1;
if (h.labels[lastIdx] !== currentLabel) {
h.labels.push(currentLabel);
h.inflation.push(curInf);
h.unemployment.push(curUnemp);
h.gdp.push(curGdp);
h.budget.push(curBudget);
h.sp500.push(curSp);
} else {
h.inflation[lastIdx] = curInf;
h.unemployment[lastIdx] = curUnemp;
h.gdp[lastIdx] = curGdp;
h.budget[lastIdx] = curBudget;
h.sp500[lastIdx] = curSp;
}
return h;
}
function buildClassicChartNode(data, labels, strokeColor, zeroLine) {
data = data.slice(-15);
labels = labels.slice(-15);
var ns = 'http://' + 'www.' + 'w3.org/2000/svg';
var w = 270, h = 115, padL = 38, padR = 12, padT = 10, padB = 26;
var plotW = w - padL - padR;
var plotH = h - padT - padB;
var rawMin = Math.min.apply(null, data);
var rawMax = Math.max.apply(null, data);
if (zeroLine) { rawMin = Math.min(rawMin, 0); rawMax = Math.max(rawMax, 0); }
if (rawMax === rawMin) { rawMax += 1; rawMin -= 1; }
var range = rawMax - rawMin;
var min = rawMin - range * 0.08;
var max = rawMax + range * 0.08;
var toX = function(i) { return padL + (data.length <= 1 ? plotW / 2 : (i / (data.length - 1)) * plotW); };
var toY = function(v) { return padT + plotH - ((v - min) / (max - min)) * plotH; };
var svg = document.createElementNS(ns, 'svg');
svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
svg.style.cssText = 'width:100%;height:auto;display:block;margin-top:4px;';
var makeLine = function(x1, y1, x2, y2, stroke, width, dash) {
var l = document.createElementNS(ns, 'line');
l.setAttribute('x1', x1); l.setAttribute('y1', y1);
l.setAttribute('x2', x2); l.setAttribute('y2', y2);
l.setAttribute('stroke', stroke); l.setAttribute('stroke-width', width);
if (dash) l.setAttribute('stroke-dasharray', dash);
return l;
};
var makeText = function(x, y, text, anchor) {
var tx = document.createElementNS(ns, 'text');
tx.setAttribute('x', x); tx.setAttribute('y', y);
tx.setAttribute('font-size', '9'); tx.setAttribute('font-family', 'Times New Roman, serif');
tx.setAttribute('fill', 'rgb(34,34,34)'); tx.setAttribute('text-anchor', anchor);
tx.textContent = text;
return tx;
};
svg.appendChild(makeLine(padL, padT, padL, padT + plotH, 'rgb(34,34,34)', '1'));
svg.appendChild(makeLine(padL, padT + plotH, w - padR, padT + plotH, 'rgb(34,34,34)', '1'));
if (zeroLine && min < 0 && max > 0) {
var zy = toY(0).toFixed(1);
svg.appendChild(makeLine(padL, zy, w - padR, zy, 'rgb(136,136,136)', '1', '2,2'));
}
for (var t = 0; t <= 4; t++) {
var val = min + (t / 4) * (max - min);
var ty = toY(val).toFixed(1);
var lbl = Math.abs(val) >= 100 ? String(Math.round(val)) : val.toFixed(1);
svg.appendChild(makeLine(padL - 4, ty, padL, ty, 'rgb(34,34,34)', '1'));
svg.appendChild(makeText(padL - 6, Number(ty) + 3, lbl, 'end'));
}
[0, Math.floor((data.length - 1) / 2), data.length - 1].forEach(function(idx) {
if (idx < 0 || idx >= data.length) return;
var tx = toX(idx).toFixed(1);
svg.appendChild(makeLine(tx, padT + plotH, tx, padT + plotH + 4, 'rgb(34,34,34)', '1'));
svg.appendChild(makeText(tx, padT + plotH + 14, labels[idx] || '', 'middle'));
});
var pts = data.map(function(v, i) { return toX(i).toFixed(1) + ',' + toY(v).toFixed(1); }).join(' ');
var poly = document.createElementNS(ns, 'polyline');
poly.setAttribute('fill', 'none');
poly.setAttribute('stroke', strokeColor);
poly.setAttribute('stroke-width', '1.8');
poly.setAttribute('points', pts);
svg.appendChild(poly);
return svg;
}
function addEconStyles() {
if (document.getElementById('us-econ-styles')) return;
var s = document.createElement('style');
s.id = 'us-econ-styles';
s.textContent =
'#us-econ-modal{display:none;position:fixed;top:6vh;left:50%;transform:translateX(-50%);width:min(960px,94vw);max-height:88vh;overflow-y:auto;z-index:50;background:rgb(244,241,234);color:rgb(28,27,24);border:2px solid rgb(44,42,38);box-shadow:0 10px 30px rgba(0,0,0,0.55);padding:16px 20px;font-family:"Times New Roman",Times,Georgia,serif}' +
'#us-econ-modal.open{display:block}' +
'.us-econ-header{display:flex;justify-content:space-between;align-items:center;border-top:1.5px solid rgb(44,42,38);border-bottom:1.5px solid rgb(44,42,38);padding:6px 4px;margin-bottom:14px}' +
'.us-econ-header h2{margin:0;font-size:1.3em;letter-spacing:0.14em;text-transform:uppercase;font-weight:normal;color:rgb(28,27,24)}' +
'.us-econ-close{background:rgb(234,230,220);border:1px solid rgb(85,85,85);color:rgb(28,27,24);padding:3px 10px;cursor:pointer;font-family:inherit;font-size:0.95em}' +
'.us-econ-close:hover{background:rgb(220,214,200)}' +
'.us-econ-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:12px}' +
'.us-econ-card{background:rgb(250,248,243);border:1px solid rgb(60,58,53);padding:10px 12px}' +
'.us-econ-card-title{text-align:center;font-size:0.95em;letter-spacing:0.06em;text-transform:uppercase;border-bottom:1px solid rgb(191,184,168);padding-bottom:4px;margin-bottom:6px;color:rgb(28,27,24)}' +
'.us-econ-val{text-align:center;font-size:1.35em;margin:3px 0}' +
'.us-econ-sub{text-align:center;font-size:0.85em;color:rgb(68,68,68);margin-bottom:4px}' +
'#open-us-econ-btn{display:block;width:100%;margin-top:8px;padding:5px 8px;background:rgb(234,230,220);color:rgb(28,27,24);border:1px solid rgb(85,85,85);font-family:"Times New Roman",Times,Georgia,serif;font-size:0.95em;cursor:pointer;text-align:center}' +
'#open-us-econ-btn:hover{background:rgb(220,214,200)}';
document.head.appendChild(s);
}
function buildCardDOM(titleText, valText, deltaArr, invertGood, decimals, subText, chartData, labels, strokeColor, zeroLine, isBudget) {
var card = document.createElement('div');
card.className = 'us-econ-card';
var title = document.createElement('div');
title.className = 'us-econ-card-title';
title.textContent = titleText;
card.appendChild(title);
var valDiv = document.createElement('div');
valDiv.className = 'us-econ-val';
var mainSpan = document.createElement('span');
mainSpan.textContent = valText;
if (isBudget) mainSpan.style.color = chartData.at(-1) < 0 ? 'rgb(127,29,29)' : 'rgb(21,128,61)';
valDiv.appendChild(mainSpan);
if (deltaArr && deltaArr.length >= 2) {
var cur = deltaArr.at(-1);
var prev = deltaArr.at(-2);
var diff = +(cur - prev).toFixed(decimals);
var badge = document.createElement('span');
badge.style.fontSize = '0.7em';
badge.style.marginLeft = '5px';
if (diff === 0) {
badge.style.color = 'rgb(102,102,102)';
badge.textContent = '—';
} else {
var up = diff > 0;
var good = invertGood ? !up : up;
badge.style.color = good ? 'rgb(21,128,61)' : 'rgb(127,29,29)';
badge.textContent = (up ? '▲ ' : '▼ ') + Math.abs(diff).toFixed(decimals);
}
valDiv.appendChild(badge);
}
card.appendChild(valDiv);
var sub = document.createElement('div');
sub.className = 'us-econ-sub';
sub.textContent = subText;
card.appendChild(sub);
card.appendChild(buildClassicChartNode(chartData, labels, strokeColor, zeroLine));
return card;
}
function renderEconModal() {
addEconStyles();
var q = getQ();
if (!q) return;
var h = ensureHistory(q);
var modal = document.getElementById('us-econ-modal');
if (!modal) {
modal = document.createElement('div');
modal.id = 'us-econ-modal';
document.body.appendChild(modal);
}
modal.textContent = '';
var header = document.createElement('div');
header.className = 'us-econ-header';
var dateSpan = document.createElement('span');
dateSpan.style.fontSize = '0.9em';
dateSpan.style.color = 'rgb(68,68,68)';
dateSpan.textContent = h.labels.at(-1);
var h2 = document.createElement('h2');
h2.textContent = 'U.S. Economic History';
var closeBtn = document.createElement('button');
closeBtn.type = 'button';
closeBtn.className = 'us-econ-close';
closeBtn.textContent = 'Close ×';
closeBtn.onclick = function() { modal.classList.remove('open'); };
header.appendChild(dateSpan);
header.appendChild(h2);
header.appendChild(closeBtn);
modal.appendChild(header);
var grid = document.createElement('div');
grid.className = 'us-econ-grid';
var inf = h.inflation.at(-1);
var unemp = h.unemployment.at(-1);
var gdp = h.gdp.at(-1);
var bud = h.budget.at(-1);
var sp = h.sp500.at(-1);
var growthRate = Number(q.economic_growth !== undefined ? q.economic_growth : 4.0);
var budBillions = Math.round(bud * 100);
var budSeriesBillions = h.budget.map(function(v) { return Math.round(v * 100); });
var budText = budBillions < 0
? 'Deficit $' + Math.abs(budBillions).toLocaleString() + 'B'
: 'Surplus +$' + budBillions.toLocaleString() + 'B';
grid.appendChild(buildCardDOM('Inflation (CPI YoY)', inf.toFixed(1) + '%', h.inflation, true, 1, 'Fed Target: 2.0%', h.inflation, h.labels, 'rgb(26,35,126)', false, false));
grid.appendChild(buildCardDOM('Unemployment Rate', unemp.toFixed(1) + '%', h.unemployment, true, 1, 'Civilian Labor Force', h.unemployment, h.labels, 'rgb(183,28,28)', false, false));
grid.appendChild(buildCardDOM('U.S. Nominal GDP', '$' + gdp.toFixed(2) + 'T', h.gdp, false, 2, 'Annualized Growth: ' + (growthRate >= 0 ? '+' : '') + growthRate.toFixed(1) + '%', h.gdp, h.labels, 'rgb(27,94,32)', false, false));
grid.appendChild(buildCardDOM('Federal Budget', budText, budSeriesBillions, false, 0, 'Annualized Balance ($ Billions)', budSeriesBillions, h.labels, 'rgb(13,71,161)', true, true));
grid.appendChild(buildCardDOM('S&P 500 Index', Math.round(sp).toLocaleString(), h.sp500, false, 0, 'Wall Street Benchmark', h.sp500, h.labels, 'rgb(46,125,50)', false, false));
modal.appendChild(grid);
}
window.openUsEconModal = function() {
renderEconModal();
var m = document.getElementById('us-econ-modal');
if (m) m.classList.add('open');
};
var sidebarObserverAttached = false;
function injectSidebarButton() {
addEconStyles();
var all = document.querySelectorAll('p, div, span, li');
for (var i = all.length - 1; i >= 0; i--) {
var el = all[i];
if (el.children.length === 0 && el.textContent && el.textContent.indexOf('Budget:') !== -1) {
if (!sidebarObserverAttached && el.parentNode) {
sidebarObserverAttached = true;
var sbObs = new MutationObserver(function() {
if (!document.getElementById('open-us-econ-btn')) {
injectSidebarButton();
}
});
sbObs.observe(el.parentNode, { childList: true, subtree: true });
}
if (!document.getElementById('open-us-econ-btn')) {
var btn = document.createElement('button');
btn.id = 'open-us-econ-btn';
btn.type = 'button';
btn.textContent = 'View Economic Charts';
btn.onclick = window.openUsEconModal;
el.parentNode.insertBefore(btn, el.nextSibling);
}
break;
}
}
}
setInterval(function() {
var q = getQ();
if (q) ensureHistory(q);
injectSidebarButton();
syncDockedNewsPanel();
var m = document.getElementById('us-econ-modal');
if (m && m.classList.contains('open')) renderEconModal();
}, 400);
})();