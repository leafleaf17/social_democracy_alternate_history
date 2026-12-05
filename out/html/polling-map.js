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

  var stateFips = {
    AL:'01',AK:'02',AZ:'04',AR:'05',CA:'06',CO:'08',CT:'09',DE:'10',DC:'11',
    FL:'12',GA:'13',HI:'15',ID:'16',IL:'17',IN:'18',IA:'19',KS:'20',KY:'21',
    LA:'22',ME:'23',MD:'24',MA:'25',MI:'26',MN:'27',MS:'28',MO:'29',MT:'30',
    NE:'31',NV:'32',NH:'33',NJ:'34',NM:'35',NY:'36',NC:'37',ND:'38',OH:'39',
    OK:'40',OR:'41',PA:'42',RI:'44',SC:'45',SD:'46',TN:'47',TX:'48',UT:'49',
    VT:'50',VA:'51',WA:'53',WV:'54',WI:'55',WY:'56'
  };

  var fipsToState = {};
  Object.keys(stateFips).forEach(function(k) { fipsToState[stateFips[k]] = k; });

  // 2020 Presidential Margin (D - R)
  var base2020PresMargin = {
    AL:-25.5,AK:-10.1,AZ:0.3,AR:-27.6,CA:29.2,CO:13.5,CT:20.1,DE:19.0,DC:86.8,
    FL:-3.4,GA:0.2,HI:29.5,ID:-30.8,IL:17.0,IN:-16.1,IA:-8.2,KS:-14.6,KY:-25.9,
    LA:-18.6,ME:9.1,MD:33.2,MA:33.5,MI:2.8,MN:7.1,MS:-16.5,MO:-15.4,MT:-16.4,
    NE:-19.1,NV:2.4,NH:7.4,NJ:15.9,NM:10.8,NY:23.1,NC:-1.3,ND:-33.4,OH:-8.0,
    OK:-33.1,OR:16.1,PA:1.2,RI:20.8,SC:-11.7,SD:-26.2,TN:-23.2,TX:-5.6,UT:-20.5,
    VT:35.4,VA:10.1,WA:19.2,WV:-38.9,WI:0.6,WY:-43.4
  };

  // Previous Senate seat margins (2016/2018 Class 3 & Class 1 baselines)
  var baseLastSenateMargin = {
    AL:-28.0,AK:-17.5,AZ:2.4,AR:-23.6,CA:23.2,CO:5.7,CT:19.8,DE:22.2,DC:86.8,
    FL:0.1,GA:-3.3,HI:42.4,ID:-38.3,IL:15.1,IN:-6.0,IA:-24.5,KS:-29.9,KY:-15.4,
    LA:-21.4,ME:14.7,MD:30.6,MA:24.2,MI:6.5,MN:24.1,MS:-7.2,MO:-5.8,MT:3.5,
    NE:-19.1,NV:5.0,NH:0.2,NJ:11.2,NM:23.6,NY:33.0,NC:-5.7,ND:-10.6,OH:6.8,
    OK:-38.4,OR:23.2,PA:13.0,RI:23.0,SC:-23.6,SD:-43.6,TN:-10.8,TX:-2.6,UT:-31.7,
    VT:34.6,VA:16.0,WA:16.8,WV:3.3,WI:10.8,WY:-36.9
  };

  // Previous Gubernatorial margins (2017 VA/NJ, 2018 cycle, 2019 KY/LA/MS)
  var baseLastGovMargin = {
    AL:-19.0,AK:-7.0,AZ:-14.2,AR:-33.5,CA:23.8,CO:10.6,CT:3.2,DE:19.4,DC:86.8,
    FL:-0.4,GA:-1.4,HI:29.0,ID:-21.6,IL:15.7,IN:-26.7,IA:-2.8,KS:5.0,KY:0.4,
    LA:2.6,ME:7.7,MD:11.9,MA:33.5,MI:9.5,MN:11.4,MS:-5.1,MO:-16.5,MT:-12.8,
    NE:-18.0,NV:4.1,NH:-7.6,NJ:14.1,NM:14.4,NY:23.4,NC:4.5,ND:-39.6,OH:-3.7,
    OK:-12.1,OR:6.4,PA:17.1,RI:15.4,SC:-8.1,SD:-3.4,TN:-21.0,TX:-13.3,UT:-27.4,
    VT:-15.0,VA:8.9,WA:13.2,WV:-33.5,WI:1.1,WY:-39.6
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
  var cachedCountyData = null;
  var activeTab = 'pres';
  var activePalette = 'nyt';
  var mapViewMode = 'results';   // 'results', 'shifts', 'flips'
  var geoLevel = 'state';        // 'state' or 'county'
  var shiftStyle = 'arrows';     // 'arrows' or 'shaded'
  var shiftBaseline = '2020';    // '2020' or 'last'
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

  function getStateBaselineMargin(code, tab) {
    if (shiftBaseline === 'last') {
      if (tab === 'gov' && baseLastGovMargin[code] !== undefined) return baseLastGovMargin[code];
      if (tab === 'senate' && baseLastSenateMargin[code] !== undefined) return baseLastSenateMargin[code];
    }
    return base2020PresMargin[code] !== undefined ? base2020PresMargin[code] : 0;
  }

  function getBaselineLabel(tab) {
    if (shiftBaseline === 'last') {
      if (tab === 'gov') return 'Last Gov.';
      if (tab === 'senate') return 'Last Sen.';
    }
    return '2020';
  }

  function colorForMargin(margin) {
    var pal = palettes[activePalette] || palettes.nyt;
    var abs = Math.abs(margin);

    if (activePalette === 'wiki' && wikiGranular) {
      var band8 = abs >= 40 ? 7 : abs >= 30 ? 6 : abs >= 20 ? 5 : abs >= 15 ? 4 : abs >= 10 ? 3 : abs >= 5 ? 2 : abs >= 2 ? 1 : 0;
      return (margin >= 0 ? pal.dem8 : pal.rep8)[band8];
    }

    var band4 = abs >= 15 ? 3 : abs >= 5 ? 2 : abs >= 1 ? 1 : 0;
    return (margin >= 0 ? pal.dem : pal.rep)[band4];
  }

  function colorForShift(shift) {
    var pal = palettes[activePalette] || palettes.nyt;
    var abs = Math.abs(shift);
    if (abs < 0.25) return isDarkMode ? 'rgb(42, 42, 42)' : 'rgb(236, 238, 241)';

    if (activePalette === 'wiki' && wikiGranular) {
      var band8 = abs >= 16 ? 7 : abs >= 12 ? 6 : abs >= 9 ? 5 : abs >= 6 ? 4 : abs >= 4 ? 3 : abs >= 2 ? 2 : abs >= 1 ? 1 : 0;
      return (shift >= 0 ? pal.dem8 : pal.rep8)[band8];
    }

    var band4 = abs >= 10 ? 3 : abs >= 5 ? 2 : abs >= 1.5 ? 1 : 0;
    return (shift >= 0 ? pal.dem : pal.rep)[band4];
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
// Computes county margins using nat_support demographic swings reconciled to the state's exact margin
 function buildCountyDataForState(q, cData, stateCode, stateTargetMargin, stateBaseMargin) {
    var pref = stateFips[stateCode];
    var nat = (q && q.nat_support) || {};
    var geo = nat.geo || {};
    var edu = nat.edu || {};
    var stSup = (q && q.state_dem_support && q.state_dem_support[stateCode]) || {};
    var stGeo = stSup.geo || {};
    var stEdu = stSup.edu || {};

    // Exact initial baselines from root.scene.dry (urban: 65, suburban: 49, rural: 38; college: 55, noncollege: 49)
    var dUrban = ((Number(geo.urban) || 65) + (Number(stGeo.urban) || 0)) - 65;
    var dSuburb = ((Number(geo.suburban) || 49) + (Number(stGeo.suburban) || 0)) - 49;
    var dRural = ((Number(geo.rural) || 38) + (Number(stGeo.rural) || 0)) - 38;
    var dCollege = ((Number(edu.college) || 55) + (Number(stEdu.college) || 0)) - 55;
    var dNonCol = ((Number(edu.noncollege) || 49) + (Number(stEdu.noncollege) || 0)) - 49;

    var rawList = [];
    var totalWeight = 0;
    var weightedSum = 0;

    Object.keys(cData || {}).forEach(function(fips) {
      if (fips.slice(0, 2) !== pref) return;
      var entry = cData[fips];
      var cName = entry[0];
      var base20Dem = Number(entry[1]);
      var weight = Math.max(0.0001, Number(entry[2]) || 1);
      var dStr = entry[3];
      if (!dStr) return;

      var c20Margin = (base20Dem - (100 - base20Dem));

      // Distinct county urban/suburban/rural classification from vote weight + 2020 baseline
      var urbanScore = 0;
      var suburbScore = 0;
      var ruralScore = 0;
      if (weight >= 0.045 || c20Margin >= 28) {
        urbanScore = 0.78;
        suburbScore = 0.22;
      } else if (weight >= 0.014 || c20Margin >= -5) {
        urbanScore = 0.15;
        suburbScore = 0.65;
        ruralScore = 0.20;
      } else {
        suburbScore = 0.12;
        ruralScore = 0.88;
      }

      var collegeScore = Math.min(0.85, Math.max(0.15, 0.22 + urbanScore * 0.42 + suburbScore * 0.36));

      // Full-strength log-odds-to-margin demographic swing (~1.1x percentage swing)
      var geoSwing = (urbanScore * dUrban + suburbScore * dSuburb + ruralScore * dRural) * 0.85;
      var eduSwing = (collegeScore * dCollege + (1 - collegeScore) * dNonCol) * 0.45;
      var rawMargin = c20Margin + geoSwing + eduSwing;

      rawList.push({
        fips: fips,
        name: cName,
        baseMargin: c20Margin,
        weight: weight,
        dStr: dStr,
        rawMargin: rawMargin
      });
      totalWeight += weight;
      weightedSum += rawMargin * weight;
    });

    // Reconcile vote-weighted county average so the statewide total matches exact polling/election margin
    var rawAvg = totalWeight > 0 ? (weightedSum / totalWeight) : stateTargetMargin;
    var reconcileDelta = stateTargetMargin - rawAvg;

    var out = {};
    rawList.forEach(function(c) {
      var finalMargin = Math.max(-96, Math.min(96, +(c.rawMargin + reconcileDelta).toFixed(2)));
      var shiftDelta = +(finalMargin - c.baseMargin).toFixed(2);
      var isFlip = (finalMargin >= 0 && c.baseMargin < 0) || (finalMargin < 0 && c.baseMargin >= 0);
      out[c.fips] = {
        fips: c.fips,
        name: c.name,
        baseMargin: +c.baseMargin.toFixed(1),
        margin: finalMargin,
        shift: shiftDelta,
        flipped: isFlip,
        dStr: c.dStr
      };
    });
    return out;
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
var prevM = (prevMarginOverride !== undefined) ? prevMarginOverride : getStateBaselineMargin(code, tab);
var shift = +(m - prevM).toFixed(1);
var isFlipped = (m >= 0 && prevM < 0) || (m < 0 && prevM >= 0);
var baseLbl = getBaselineLabel(activeTab);
var sRow = document.createElement('div');
sRow.style.fontSize = '11.5px';
sRow.style.fontWeight = 'bold';
sRow.style.marginTop = '2px';
sRow.style.color = shift >= 0 ? demCol : repCol;
var arrowSym = shift > 0.05 ? '↖ ' : shift < -0.05 ? '↗ ' : '';
var shiftStr = Math.abs(shift) < 0.05 ? 'Even' : (shift > 0 ? 'D+' : 'R+') + Math.abs(shift).toFixed(1);
sRow.textContent = 'vs. ' + baseLbl + ': ' + arrowSym + shiftStr + (isFlipped ? ' (FLIP)' : '');
tip.appendChild(sRow);
}
function createSleekNytArrow(ns, cx, cy, len, shaftThick, angleDeg, fillCol, strokeCol, strokeWidthPx) {
var halfShaft = shaftThick * 0.5;
var headHalf = shaftThick * 1.95;
var headLen = Math.min(len * 0.45, shaftThick * 3.6);
var shaftLen = Math.max(0.8, len - headLen);
var pts = [
[0, -halfShaft],
[shaftLen, -halfShaft],
[shaftLen, -headHalf],
[len, 0],
[shaftLen, headHalf],
[shaftLen, halfShaft],
[0, halfShaft]
].map(function(p) { return p[0].toFixed(2) + ',' + p[1].toFixed(2); }).join(' ');
var poly = document.createElementNS(ns, 'polygon');
poly.setAttribute('points', pts);
poly.setAttribute('transform', 'translate(' + cx.toFixed(2) + ',' + cy.toFixed(2) + ') rotate(' + angleDeg + ')');
poly.setAttribute('fill', fillCol);
poly.setAttribute('stroke', strokeCol);
poly.setAttribute('stroke-width', String(strokeWidthPx));
poly.setAttribute('stroke-linejoin', 'round');
return poly;
}
function renderStateShiftArrows(svg, q, polling, activeList) {
var ns = 'http://' + 'www.' + 'w3.org/2000/svg';
var arrowGroup = document.createElementNS(ns, 'g');
arrowGroup.setAttribute('pointer-events', 'none');
var centerTweaks = {
FL: new Array(14, 6),
LA: new Array(-5, 4),
MI: new Array(8, 10),
CA: new Array(-3, 4),
MD: new Array(4, -2),
VA: new Array(5, 2),
NY: new Array(5, -2),
ID: new Array(-2, 10)
};
var haloCol = isDarkMode ? 'rgb(18, 18, 18)' : 'rgb(255, 255, 255)';
states.forEach(function(pair) {
var code = pair[0];
var name = pair[1];
var isActive = (activeList === null) || (activeList.indexOf(code) !== -1);
if (!isActive) return;
var res = calcRaceResult(q, polling, code, activeTab);
if (!res) return;
var prevM = getStateBaselineMargin(code, activeTab);
var shift = +(res.margin - prevM).toFixed(2);
if (Math.abs(shift) < 0.15) return;
var shape = findStateShape(svg, code, name);
if (!shape || typeof shape.getBBox !== 'function') return;
var bb = shape.getBBox();
if (!bb || (bb.width === 0 && bb.height === 0)) return;
var cx = bb.x + bb.width * 0.5;
var cy = bb.y + bb.height * 0.5;
if (centerTweaks[code]) {
cx += centerTweaks[code][0];
cy += centerTweaks[code][1];
}
var isDem = shift >= 0;
var mag = Math.min(20, Math.abs(shift));
var len = 7.5 + Math.pow(mag, 0.88) * 2.1;
var angleDeg = isDem ? -145 : -35;
var col = colorForShift(isDem ? Math.max(5, mag) : -Math.max(5, mag));
arrowGroup.appendChild(createSleekNytArrow(ns, cx, cy, len, 1.65, angleDeg, col, haloCol, 0.45));
});
svg.appendChild(arrowGroup);
}
function addStyles() {
if (document.getElementById('polling-map-styles')) return;
var s = document.createElement('style');
s.id = 'polling-map-styles';
s.textContent =
'#polling-map-drawer,.polling-map-drawer{width:min(1140px,95vw) !important;height:min(90vh,920px) !important;top:5vh !important;right:2.5vw !important;overflow:auto !important;z-index:45 !important;padding:1.2em 1.6em !important;font-family:"Georgia","Times New Roman",Times,serif !important;box-shadow:0 12px 36px rgba(0,0,0,0.4) !important;transition:background-color 0.15s,color 0.15s}' +
'#polling-map-drawer.theme-light,.polling-map-drawer.theme-light{background:rgb(255,255,255) !important;background-color:rgb(255,255,255) !important;color:rgb(18,18,18) !important;border:1.5px solid rgb(18,18,18) !important}' +
'#polling-map-drawer.theme-light button,#polling-map-drawer.theme-light select{background:rgb(255,255,255) !important;color:rgb(18,18,18) !important;border:1px solid rgb(204,204,204) !important;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif !important;padding:4px 9px;cursor:pointer;font-size:12px;border-radius:2px}' +
'#polling-map-drawer.theme-light button:hover,#polling-map-drawer.theme-light select:hover{background:rgb(245,245,245) !important;border-color:rgb(18,18,18) !important}' +
'#polling-map-drawer.theme-light .nyt-mode-btn.active{background:rgb(18,18,18) !important;color:rgb(255,255,255) !important;border-color:rgb(18,18,18) !important;font-weight:700}' +
'#polling-map-drawer.theme-light .nyt-race-tab{border:none !important;border-bottom:2px solid transparent !important;background:transparent !important;font-size:13px !important;padding:6px 12px !important;color:rgb(85,85,85) !important;border-radius:0 !important}' +
'#polling-map-drawer.theme-light .nyt-race-tab.active{border-bottom:2.5px solid rgb(18,18,18) !important;color:rgb(18,18,18) !important;font-weight:700 !important}' +
'#polling-map-drawer.theme-light .polling-map-svg-wrap{background:rgb(255,255,255) !important;border-top:1px solid rgb(226,226,226) !important}' +
'#polling-map-drawer.theme-light .polling-map-svg-wrap svg{background:rgb(255,255,255) !important}' +
'#polling-map-drawer.theme-light .polling-map-svg-wrap svg rect{fill:rgb(255,255,255) !important}' +
'#polling-map-drawer.theme-light .polling-map-state{stroke:rgb(255,255,255) !important;stroke-width:0.9px}' +
'#polling-map-drawer.theme-light .polling-map-tooltip{background:rgb(255,255,255) !important;color:rgb(18,18,18) !important;border:1px solid rgb(18,18,18) !important;box-shadow:0 4px 14px rgba(0,0,0,0.18)}' +
'#polling-map-drawer.theme-dark,.polling-map-drawer.theme-dark{background:rgb(18,18,18) !important;background-color:rgb(18,18,18) !important;color:rgb(243,243,243) !important;border:1.5px solid rgb(68,68,68) !important}' +
'#polling-map-drawer.theme-dark button,#polling-map-drawer.theme-dark select{background:rgb(30,30,30) !important;color:rgb(229,229,229) !important;border:1px solid rgb(68,68,68) !important;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif !important;padding:4px 9px;cursor:pointer;font-size:12px;border-radius:2px}' +
'#polling-map-drawer.theme-dark button:hover,#polling-map-drawer.theme-dark select:hover{background:rgb(43,43,43) !important;border-color:rgb(255,255,255) !important}' +
'#polling-map-drawer.theme-dark .nyt-mode-btn.active{background:rgb(243,243,243) !important;color:rgb(18,18,18) !important;border-color:rgb(243,243,243) !important;font-weight:700}' +
'#polling-map-drawer.theme-dark .nyt-race-tab{border:none !important;border-bottom:2px solid transparent !important;background:transparent !important;font-size:13px !important;padding:6px 12px !important;color:rgb(153,153,153) !important;border-radius:0 !important}' +
'#polling-map-drawer.theme-dark .nyt-race-tab.active{border-bottom:2.5px solid rgb(255,255,255) !important;color:rgb(255,255,255) !important;font-weight:700 !important}' +
'#polling-map-drawer.theme-dark .polling-map-svg-wrap{background:rgb(18,18,18) !important;border-top:1px solid rgb(46,46,46) !important}' +
'#polling-map-drawer.theme-dark .polling-map-svg-wrap svg{background:rgb(18,18,18) !important}' +
'#polling-map-drawer.theme-dark .polling-map-svg-wrap svg rect{fill:rgb(18,18,18) !important}' +
'#polling-map-drawer.theme-dark .polling-map-state{stroke:rgb(31,31,31) !important;stroke-width:0.9px}' +
'#polling-map-drawer.theme-dark .polling-map-tooltip{background:rgb(28,28,28) !important;color:rgb(243,243,243) !important;border:1px solid rgb(119,119,119) !important;box-shadow:0 4px 16px rgba(0,0,0,0.65)}' +
'.nyt-masthead{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;padding-bottom:8px;padding-right:68px;border-bottom:1px solid rgba(128,128,128,0.28);margin-bottom:12px;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}' +
'.nyt-live-badge{display:inline-block;background:rgb(194,45,45);color:rgb(255,255,255) !important;font-weight:700;font-size:10px;letter-spacing:0.06em;padding:2px 5px;border-radius:2px;margin-right:7px;vertical-align:middle}' +
'.nyt-section-bar{display:flex;gap:5px;flex-wrap:wrap;align-items:center}' +
'.nyt-subbar{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;border-top:1px solid rgba(128,128,128,0.25);padding-top:6px;margin-bottom:8px;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}' +
'.polling-map-svg-wrap{width:100%;min-height:300px;overflow:auto;padding-top:6px}' +
'.polling-map-svg-wrap svg{display:block;width:100%;max-width:960px;height:auto;margin:0 auto}' +
'.polling-map-state{cursor:pointer;transition:opacity 0.1s}.polling-map-state:hover{opacity:0.84;stroke:rgb(217,119,6) !important;stroke-width:1.6px !important}' +
'.nyt-county-path{cursor:pointer;transition:opacity 0.08s}.nyt-county-path:hover{opacity:0.85;stroke:rgb(18,18,18) !important;stroke-width:1.1px !important}' +
'#polling-map-drawer.theme-dark .nyt-county-path:hover{stroke:rgb(255,255,255) !important}' +
'.nyt-county-header-bar{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:12px;padding:8px 12px;margin-bottom:8px;border-left:3.5px solid rgb(19,80,135);background:rgba(128,128,128,0.08);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}' +
'.polling-map-tooltip{display:none;position:fixed;z-index:9999;white-space:normal;padding:0.55em 0.8em;width:255px;font:13px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;pointer-events:none}' +
'.polling-map-tooltip.visible{display:block}';
document.head.appendChild(s);
}
function positionFixedTip(tip, e) {
tip.classList.add('visible');
var w = 255;
var h = tip.offsetHeight || 135;
var x = e.clientX + 14;
var y = e.clientY + 14;
if (x + w > window.innerWidth - 12) x = Math.max(12, e.clientX - w - 14);
if (y + h > window.innerHeight - 12) y = Math.max(12, e.clientY - h - 12);
tip.style.left = x + 'px';
tip.style.top = y + 'px';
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
[
{ id: 'results', label: 'Results' },
{ id: 'shifts', label: 'Shifts' },
{ id: 'flips', label: 'Flips' }
].forEach(function(m) {
var btn = document.createElement('button');
btn.type = 'button';
btn.className = 'nyt-mode-btn nyt-view-' + m.id;
btn.textContent = m.label;
btn.onclick = function() {
mapViewMode = m.id;
if (m.id !== 'shifts') geoLevel = 'state';
updateMap();
};
secBar.appendChild(btn);
});
var geoBtn = document.createElement('button');
geoBtn.type = 'button';
geoBtn.className = 'nyt-geo-toggle-btn';
geoBtn.onclick = function() {
zoomedState = null;
geoLevel = (geoLevel === 'state') ? 'county' : 'state';
if (geoLevel === 'state') {
mapReady = false;
svgLoading = false;
}
updateMap();
};
secBar.appendChild(geoBtn);
var shiftStyleBtn = document.createElement('button');
shiftStyleBtn.type = 'button';
shiftStyleBtn.className = 'nyt-shift-style-btn';
shiftStyleBtn.onclick = function() {
shiftStyle = (shiftStyle === 'arrows') ? 'shaded' : 'arrows';
updateMap();
};
secBar.appendChild(shiftStyleBtn);
var baseSelect = document.createElement('select');
baseSelect.className = 'nyt-baseline-select';
var opt20 = document.createElement('option');
opt20.value = '2020';
opt20.textContent = 'Baseline: 2020 Pres';
var optLast = document.createElement('option');
optLast.value = 'last';
optLast.textContent = 'Baseline: Last Race';
baseSelect.appendChild(opt20);
baseSelect.appendChild(optLast);
baseSelect.onchange = function() {
shiftBaseline = baseSelect.value;
updateMap();
};
secBar.appendChild(baseSelect);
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
secBar.appendChild(palSelect);
var wikiBtn = document.createElement('button');
wikiBtn.type = 'button';
wikiBtn.className = 'nyt-wiki-scale-btn';
wikiBtn.onclick = function() {
wikiGranular = !wikiGranular;
updateMap();
};
secBar.appendChild(wikiBtn);
var themeBtn = document.createElement('button');
themeBtn.type = 'button';
themeBtn.className = 'polling-map-theme-btn';
themeBtn.onclick = function() {
isDarkMode = !isDarkMode;
applyDrawerTheme(drawer);
updateMap();
};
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
stamp.textContent = 'Updated ' + monthNamesFull[mo - 1] + ' ' + yr + ' · Election Desk';
leftLive.appendChild(stamp);
}
['results', 'shifts', 'flips'].forEach(function(mId) {
var b = masthead.querySelector('.nyt-view-' + mId);
if (!b) return;
if (mapViewMode === mId) b.classList.add('active');
else b.classList.remove('active');
});
var gBtn = masthead.querySelector('.nyt-geo-toggle-btn');
if (gBtn) {
gBtn.style.display = (!zoomedState && mapViewMode === 'shifts') ? 'inline-block' : 'none';
gBtn.textContent = geoLevel === 'county' ? 'Shifts: By County' : 'Shifts: By State';
if (geoLevel === 'county') gBtn.classList.add('active');
else gBtn.classList.remove('active');
}
var ssBtn = masthead.querySelector('.nyt-shift-style-btn');
if (ssBtn) {
ssBtn.style.display = (mapViewMode === 'shifts') ? 'inline-block' : 'none';
ssBtn.textContent = shiftStyle === 'arrows' ? 'Shift Style: Arrows' : 'Shift Style: Shaded';
}
var bSel = masthead.querySelector('.nyt-baseline-select');
if (bSel) {
bSel.value = shiftBaseline;
bSel.style.display = (activeTab !== 'pres') ? 'inline-block' : 'none';
}
var showPaletteControls = (mapViewMode === 'results') || (mapViewMode === 'shifts');
var palSel = masthead.querySelector('.polling-map-palette-select');
if (palSel) {
palSel.value = activePalette;
palSel.style.display = showPaletteControls ? 'inline-block' : 'none';
}
var wikiBtn = masthead.querySelector('.nyt-wiki-scale-btn');
if (wikiBtn) {
wikiBtn.style.display = (showPaletteControls && activePalette === 'wiki') ? 'inline-block' : 'none';
wikiBtn.textContent = wikiGranular ? 'Wiki: 8 Bands' : 'Wiki: 4 Bands';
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
if (geoLevel === 'state') {
mapReady = false;
svgLoading = false;
var w = drawer.querySelector('.polling-map-svg-wrap');
if (w) w.textContent = 'Loading map...';
}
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
if (!zoomedState && geoLevel === 'state' && !mapReady && !svgLoading) {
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
rightNote.textContent = tippingText + 'Flips vs ' + getBaselineLabel(activeTab) + ': ' + flipCount + ' · Tossups (<2%): ' + tossupCount;
barFoot.appendChild(leftNote);
barFoot.appendChild(midNote);
barFoot.appendChild(rightNote);
scoreboard.appendChild(barFoot);
}
  var zoomedStateCode = null;
  var cachedSvgText = null;

  function formatMargin(m) {
    if (Math.abs(m) < 0.05) return 'Even';
    return (m > 0 ? 'D+' : 'R+') + Math.abs(m).toFixed(1);
  }

  function formatShiftTooltipLine(curMargin, baseMargin, baselineLabel) {
    var shift = +(curMargin - baseMargin).toFixed(1);
    var isFlip = (curMargin >= 0 && baseMargin < 0) || (curMargin < 0 && baseMargin >= 0);
    var arrow = shift > 0.05 ? '↖ ' : (shift < -0.05 ? '↗ ' : '');
    var dirStr = Math.abs(shift) < 0.05 ? 'Even' : (shift > 0 ? 'D+' : 'R+') + Math.abs(shift).toFixed(1);
    return {
      text: 'vs. ' + baselineLabel + ': ' + arrow + dirStr + (isFlip ? ' (FLIP)' : ''),
      color: shift >= 0 ? colorForMargin(16) : colorForMargin(-16)
    };
  }

  function createPaletteShiftArrow(ns, cx, cy, shiftVal, baseScale, isNational) {
    var isDem = shiftVal >= 0;
    var mag = Math.min(18, Math.abs(shiftVal));
    var len = isNational
      ? (4.5 + Math.pow(mag, 0.88) * 1.45)
      : baseScale * (0.026 + Math.pow(mag, 0.88) * 0.0072);
    var shaftThick = isNational ? 0.95 : Math.max(baseScale * 0.0042, len * 0.095);
    var strokeW = isNational ? 0.25 : (baseScale * 0.0016);
    var angleDeg = isDem ? -145 : -35;
    var fillCol = colorForShift(isDem ? Math.max(5, mag) : -Math.max(5, mag));
    var haloCol = isDarkMode ? 'rgb(18, 18, 18)' : 'rgb(255, 255, 255)';
    return createSleekNytArrow(ns, cx, cy, len, shaftThick, angleDeg, fillCol, haloCol, strokeW.toFixed(3));
  }

  function getBaselineMargin(code, tab) {
    return getStateBaselineMargin(code, tab);
  }

  function getStateRaceData(q, code, tab) {
    var polling = getPolling();
    var activeList = getActiveRaces(q, tab);
    var res = calcRaceResult(q, polling, code, tab);
    if (!res) return null;
    res.active = (activeList === null) || (activeList.indexOf(code) !== -1);
    res.demPct = res.dem;
    res.repPct = res.rep;
    return res;
  }

  function loadMapSvgText(cb) {
    if (cachedSvgText) { cb(cachedSvgText); return; }
    var tryIdx = function(i) {
      if (i >= svgUrls.length) return;
      fetch(svgUrls[i])
        .then(function(r) { if (!r.ok) throw new Error(r.status); return r.text(); })
        .then(function(txt) { cachedSvgText = txt; cb(txt); })
        .catch(function() { tryIdx(i + 1); });
    };
    tryIdx(0);
  }

  function tryLoadSvg(urls, idx, wrap) {
    loadMapSvgText(function() {
      mapReady = true;
      svgLoading = false;
      updateMap();
    });
  }

  function loadCountyJson(cb) {
    if (cachedCountyData) { cb(cachedCountyData); return; }
    fetch('counties.json')
      .then(function(r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function(d) { cachedCountyData = d; cb(d); })
      .catch(function() { cb(null); });
  }

  function renderPollingDrawer() {
    var drawer = document.getElementById('polling-map-drawer') || document.querySelector('.polling-map-drawer');
    if (!drawer) {
      drawer = document.createElement('div');
      drawer.id = 'polling-map-drawer';
      document.body.appendChild(drawer);
    }
    drawer.style.display = 'block';
    zoomedState = zoomedStateCode;
    ensureDrawerContent(drawer);
    updateMap();
  }

  function updateMap() {
    var drawer = document.getElementById('polling-map-drawer') || document.querySelector('.polling-map-drawer');
    if (!drawer) return;
    zoomedState = zoomedStateCode;
    ensureDrawerContent(drawer);

    var q = getQ();
    var polling = getPolling();
    if (!q || !polling) return;

    var activeList = getActiveRaces(q, activeTab);
    var demTotal = (activeTab === 'senate') ? (Number(q.year) >= 2023 ? 28 : 36) : 0;
    var repTotal = (activeTab === 'senate') ? (Number(q.year) >= 2023 ? 39 : 30) : 0;
    var tossupCount = 0;
    var flipCount = 0;

    states.forEach(function(pair) {
      var code = pair[0];
      var isActive = (activeList === null) || (activeList.indexOf(code) !== -1);
      if (!isActive) return;
      var res = calcRaceResult(q, polling, code, activeTab);
      if (!res) return;
      var val = activeTab === 'pres' ? Number(res.ev) : 1;
      if (res.margin >= 0) demTotal += val;
      else repTotal += val;
      if (Math.abs(res.margin) < 2) tossupCount++;
      var baseM = getBaselineMargin(code, activeTab);
      if ((res.margin >= 0 && baseM < 0) || (res.margin < 0 && baseM >= 0)) flipCount++;
    });

    renderNytScoreboard(q, activeTab, demTotal, repTotal, '', tossupCount, flipCount);

    var mapWrap = drawer.querySelector('.polling-map-svg-wrap');
    if (!mapWrap) return;
    mapWrap.textContent = '';

    var tip = document.getElementById('pm-fixed-tooltip');
    if (!tip) {
      tip = document.createElement('div');
      tip.id = 'pm-fixed-tooltip';
      document.body.appendChild(tip);
    }
    tip.style.cssText = 'display:none;position:fixed;z-index:10060;background:' + (isDarkMode ? 'rgb(31,41,55)' : 'rgb(255,255,255)') + ';color:' + (isDarkMode ? 'rgb(249,250,251)' : 'rgb(18,18,18)') + ';border:1.5px solid ' + (isDarkMode ? 'rgb(156,163,175)' : 'rgb(18,18,18)') + ';padding:8px 10px;font:12px/1.4 -apple-system,sans-serif;pointer-events:none;box-shadow:0 6px 18px rgba(0,0,0,0.28);width:235px;';

    function positionTip(e) {
      tip.style.display = 'block';
      var w = 235;
      var h = tip.offsetHeight || 125;
      var x = e.clientX + 14;
      var y = e.clientY + 14;
      if (x + w > window.innerWidth - 12) x = Math.max(12, e.clientX - w - 14);
      if (y + h > window.innerHeight - 12) y = Math.max(12, e.clientY - h - 12);
      tip.style.left = x + 'px';
      tip.style.top = y + 'px';
    }

    if (zoomedStateCode && q.polling && q.polling[zoomedStateCode]) {
      renderSingleStateCountyZoom(mapWrap, q, zoomedStateCode, tip, positionTip);
      return;
    }

    if (mapViewMode === 'shifts' && geoLevel === 'county') {
      renderNationalCountyShiftMap(mapWrap, q, tip, positionTip);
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
      svg.style.cssText = 'width:100%;max-height:540px;height:auto;display:block;margin:0 auto;';
      svg.querySelectorAll('title').forEach(function(t) { t.remove(); });

      var inactiveCol = isDarkMode ? 'rgb(55,65,81)' : 'rgb(229,231,235)';
      var strokeCol = isDarkMode ? 'rgb(31,41,55)' : 'rgb(255,255,255)';

      svg.querySelectorAll('path,circle,polygon').forEach(function(p) {
        p.style.setProperty('fill', inactiveCol, 'important');
        p.style.setProperty('stroke', strokeCol, 'important');
        p.style.setProperty('stroke-width', '1px', 'important');
      });

      var ns = 'http://' + 'www.' + 'w3.org/2000/svg';
      var arrowGroup = document.createElementNS(ns, 'g');
      arrowGroup.setAttribute('pointer-events', 'none');

      var centerTweaks = {
        FL: new Array(14, 6),
        LA: new Array(-5, 4),
        MI: new Array(8, 10),
        CA: new Array(-3, 4),
        MD: new Array(4, -2),
        VA: new Array(5, 2),
        NY: new Array(5, -2),
        ID: new Array(-2, 10)
      };

      Object.keys(q.polling || {}).forEach(function(code) {
        var st = getStateRaceData(q, code, activeTab);
        if (!st || !st.active) return;

        var el = findStateShape(svg, code, st.name);
        if (!el) return;

        var baseM = getBaselineMargin(code, activeTab);
        var shiftDelta = +(st.margin - baseM).toFixed(2);
        var isFlip = (st.margin >= 0 && baseM < 0) || (st.margin < 0 && baseM >= 0);

        var col = inactiveCol;
        if (mapViewMode === 'flips') {
          if (isFlip) {
            col = st.margin >= 0 ? colorForMargin(20) : colorForMargin(-20);
          } else {
            col = st.margin >= 0
              ? (isDarkMode ? 'rgb(30,58,95)' : 'rgb(219,234,254)')
              : (isDarkMode ? 'rgb(95,30,30)' : 'rgb(254,226,226)');
          }
        } else if (mapViewMode === 'shifts') {
          if (shiftStyle === 'arrows') {
            col = isDarkMode ? 'rgb(55,65,81)' : 'rgb(233,235,238)';
          } else {
            col = colorForShift(shiftDelta);
          }
        } else {
          col = colorForMargin(st.margin);
        }

        el.style.setProperty('fill', col, 'important');
        el.style.cursor = 'pointer';
        el.querySelectorAll('path,circle,polygon').forEach(function(p) {
          p.style.setProperty('fill', col, 'important');
        });

        if (mapViewMode === 'shifts' && shiftStyle === 'arrows' && Math.abs(shiftDelta) >= 0.2) {
          var bb = el.getBBox();
          if (bb && bb.width > 0) {
            var cx = bb.x + bb.width * 0.5;
            var cy = bb.y + bb.height * 0.5;
            if (centerTweaks[code]) {
              cx += centerTweaks[code][0];
              cy += centerTweaks[code][1];
            }
            arrowGroup.appendChild(createPaletteShiftArrow(ns, cx, cy, shiftDelta, 100, true));
          }
        }

        el.onclick = function() {
          tip.style.display = 'none';
          zoomedStateCode = code;
          renderPollingDrawer();
        };

        el.onpointerenter = function(e) {
          tip.textContent = '';
          var tHead = document.createElement('div');
          tHead.style.cssText = 'font-weight:700;font-size:13.5px;display:flex;justify-content:space-between;margin-bottom:4px;';
          var tName = document.createElement('span');
          tName.textContent = st.name;
          tHead.appendChild(tName);
          if (activeTab === 'pres') {
            var tEv = document.createElement('span');
            tEv.style.cssText = 'font-size:11.5px;opacity:0.75;';
tEv.textContent = st.ev + ' EV';
tHead.appendChild(tEv);
}
tip.appendChild(tHead);
var dLine = document.createElement('div');
dLine.style.cssText = 'display:flex;justify-content:space-between;font-size:12px;';
var dLbl = document.createElement('strong');
dLbl.style.color = colorForMargin(20);
dLbl.textContent = st.demCand + ':';
var dVal = document.createElement('span');
dVal.style.fontWeight = '700';
dVal.textContent = st.demPct.toFixed(2) + '%';
dLine.appendChild(dLbl);
dLine.appendChild(dVal);
tip.appendChild(dLine);
var rLine = document.createElement('div');
rLine.style.cssText = 'display:flex;justify-content:space-between;font-size:12px;margin-top:2px;';
var rLbl = document.createElement('strong');
rLbl.style.color = colorForMargin(-20);
rLbl.textContent = st.repCand + ':';
var rVal = document.createElement('span');
rVal.style.fontWeight = '700';
rVal.textContent = st.repPct.toFixed(2) + '%';
rLine.appendChild(rLbl);
rLine.appendChild(rVal);
tip.appendChild(rLine);
var mLine = document.createElement('div');
mLine.style.cssText = 'margin-top:5px;padding-top:4px;border-top:1px solid rgba(128,128,128,0.25);font-size:12px;display:flex;justify-content:space-between;';
var mLbl = document.createElement('span');
mLbl.textContent = 'Margin:';
var mVal = document.createElement('strong');
mVal.style.color = st.margin >= 0 ? colorForMargin(20) : colorForMargin(-20);
mVal.textContent = formatMargin(st.margin);
mLine.appendChild(mLbl);
mLine.appendChild(mVal);
tip.appendChild(mLine);
var shiftInfo = formatShiftTooltipLine(st.margin, baseM, getBaselineLabel(activeTab));
var sLine = document.createElement('div');
sLine.style.cssText = 'font-size:11.5px;font-weight:700;margin-top:2px;color:' + shiftInfo.color + ';';
sLine.textContent = shiftInfo.text;
tip.appendChild(sLine);
positionTip(e);
};
el.onpointermove = el.onpointerenter;
el.onpointerleave = function() { tip.style.display = 'none'; };
});
mapWrap.appendChild(svg);
if (mapViewMode === 'shifts' && shiftStyle === 'arrows') {
svg.appendChild(arrowGroup);
}
});
}
      function computeCountyMarginsForState(q, stateCode, stateTargetMargin, stateBaseMargin) {
    return computeCountyResultsForState(q, cachedCountyData, stateCode, stateTargetMargin, stateBaseMargin);
  }

  function renderSingleStateCountyZoom(mapWrap, q, code, tip, positionTip) {
    var st = getStateRaceData(q, code, activeTab);
    var baseM = getBaselineMargin(code, activeTab);

    var topBar = document.createElement('div');

    topBar.style.cssText = 'display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;padding-bottom:8px;margin-bottom:8px;border-bottom:1px solid rgba(128,128,128,0.28);font-family:-apple-system,sans-serif;';

    var leftGrp = document.createElement('div');
    leftGrp.style.cssText = 'display:flex;align-items:center;gap:10px;';
    var backBtn = document.createElement('button');
    backBtn.type = 'button';
    backBtn.textContent = '← Back to U.S. Map';
    backBtn.style.cssText = 'background:rgb(18,18,18);color:rgb(255,255,255);border:none;padding:5px 10px;font-size:12px;font-weight:700;cursor:pointer;border-radius:2px;';
    backBtn.onclick = function() {
      zoomedStateCode = null;
      renderPollingDrawer();
    };
    leftGrp.appendChild(backBtn);

    var titleStrong = document.createElement('strong');
    titleStrong.style.fontSize = '15px';
    titleStrong.textContent = st.name + ' County Projections';
    leftGrp.appendChild(titleStrong);
    topBar.appendChild(leftGrp);

    var rightStats = document.createElement('div');
    rightStats.style.cssText = 'font-size:12.5px;font-weight:600;';
    rightStats.textContent = st.demCand + ' ' + st.demPct.toFixed(1) + '% · ' + st.repCand + ' ' + st.repPct.toFixed(1) + '% (' + formatMargin(st.margin) + ')';
    topBar.appendChild(rightStats);
    mapWrap.appendChild(topBar);

    loadCountyJson(function(cData) {
      if (!cData) return;
var counties = computeCountyMarginsForState(q, code, st.margin, baseM);
var ns = 'http://' + 'www.' + 'w3.org/2000/svg';
var svg = document.createElementNS(ns, 'svg');
svg.style.cssText = 'width:100%;max-height:460px;display:block;margin:0 auto;';
var g = document.createElementNS(ns, 'g');
var arrowG = document.createElementNS(ns, 'g');
arrowG.setAttribute('pointer-events', 'none');
var demCounties = 0;
var repCounties = 0;
Object.keys(counties).forEach(function(fips) {
var c = counties[fips];
if (c.margin >= 0) demCounties++;
else repCounties++;
        var col = colorForMargin(c.margin);
        if (mapViewMode === 'flips') {
          if (c.flipped) col = c.margin >= 0 ? colorForMargin(20) : colorForMargin(-20);
          else col = c.margin >= 0 ? 'rgb(219,234,254)' : 'rgb(254,226,226)';
        } else if (mapViewMode === 'shifts') {
          col = shiftStyle === 'arrows' ? 'rgb(233,235,238)' : colorForShift(c.shift);
        }

var p = document.createElementNS(ns, 'path');
p.setAttribute('d', c.dStr);
p.setAttribute('data-fips', fips);
p.style.cssText = 'fill:' + col + ';stroke:rgb(255,255,255);stroke-width:0.65px;cursor:pointer;';
p.onpointerenter = function(e) {
tip.textContent = '';
var h = document.createElement('div');
h.style.cssText = 'font-weight:700;font-size:13px;margin-bottom:3px;';
h.textContent = c.name;
tip.appendChild(h);
var dPct = +(50 + c.margin / 2).toFixed(2);
var rPct = +(100 - dPct).toFixed(2);
var l1 = document.createElement('div');
l1.style.cssText = 'display:flex;justify-content:space-between;font-size:12px;';
var s1 = document.createElement('strong');
s1.style.color = colorForMargin(20);
s1.textContent = 'Democrat:';
var v1 = document.createElement('span');
v1.textContent = dPct + '%';
l1.appendChild(s1);
l1.appendChild(v1);
tip.appendChild(l1);
var l2 = document.createElement('div');
l2.style.cssText = 'display:flex;justify-content:space-between;font-size:12px;';
var s2 = document.createElement('strong');
s2.style.color = colorForMargin(-20);
s2.textContent = 'Republican:';
var v2 = document.createElement('span');
v2.textContent = rPct + '%';
l2.appendChild(s2);
l2.appendChild(v2);
tip.appendChild(l2);
var l3 = document.createElement('div');
l3.style.cssText = 'margin-top:4px;padding-top:4px;border-top:1px solid rgba(128,128,128,0.25);font-size:12px;display:flex;justify-content:space-between;';
var mLbl = document.createElement('span');
mLbl.textContent = 'Margin:';
var mVal = document.createElement('strong');
mVal.style.color = c.margin >= 0 ? colorForMargin(20) : colorForMargin(-20);
mVal.textContent = formatMargin(c.margin);
l3.appendChild(mLbl);
l3.appendChild(mVal);
tip.appendChild(l3);
var shiftInfo = formatShiftTooltipLine(c.margin, c.baseMargin, getBaselineLabel(activeTab));
var l4 = document.createElement('div');
l4.style.cssText = 'font-size:11.5px;font-weight:700;margin-top:2px;color:' + shiftInfo.color + ';';
l4.textContent = shiftInfo.text;
tip.appendChild(l4);
positionTip(e);
};
p.onpointermove = p.onpointerenter;
p.onpointerleave = function() { tip.style.display = 'none'; };
g.appendChild(p);
});
titleStrong.textContent = st.name + ' County Map · ' + demCounties + ' Democratic, ' + repCounties + ' Republican';
svg.appendChild(g);
mapWrap.appendChild(svg);
var bb = g.getBBox();
if (bb && bb.width > 0) {
var pad = Math.max(bb.width, bb.height) * 0.06;
svg.setAttribute('viewBox', (bb.x - pad) + ' ' + (bb.y - pad) + ' ' + (bb.width + pad * 2) + ' ' + (bb.height + pad * 2));
        if (mapViewMode === 'shifts' && shiftStyle === 'arrows') {
var baseScale = Math.max(bb.width, bb.height);
g.querySelectorAll('path').forEach(function(cp) {
var fips = cp.getAttribute('data-fips');
var c = counties[fips];
if (!c || Math.abs(c.shift) < 0.2) return;
var cb = cp.getBBox();
if (!cb || cb.width === 0) return;
var cx = cb.x + cb.width * 0.5;
var cy = cb.y + cb.height * 0.5;
arrowG.appendChild(createPaletteShiftArrow(ns, cx, cy, c.shift, baseScale, false));
});
svg.appendChild(arrowG);
}
}
});
}
function renderNationalCountyShiftMap(mapWrap, q, tip, positionTip) {
loadCountyJson(function(cData) {
if (!cData) return;
var ns = 'http://' + 'www.' + 'w3.org/2000/svg';
var svg = document.createElementNS(ns, 'svg');
svg.setAttribute('viewBox', '0 0 959 593');
svg.style.cssText = 'width:100%;max-height:540px;height:auto;display:block;margin:0 auto;';
var g = document.createElementNS(ns, 'g');
var arrowG = document.createElementNS(ns, 'g');
arrowG.setAttribute('pointer-events', 'none');
var stateCountyCache = {};
Object.keys(q.polling || {}).forEach(function(code) {
var st = getStateRaceData(q, code, activeTab);
if (st && st.active) {
stateCountyCache[stateFips[code]] = {
code: code,
st: st,
counties: computeCountyMarginsForState(q, code, st.margin, getBaselineMargin(code, activeTab))
};
}
});
var fipsToCode = {};
Object.keys(stateFips).forEach(function(k) { fipsToCode[stateFips[k]] = k; });
Object.keys(cData).forEach(function(fips) {
var pref = fips.slice(0, 2);
var entry = cData[fips];
var dStr = entry[3];
if (!dStr) return;
var bundle = stateCountyCache[pref];
var c = bundle && bundle.counties ? bundle.counties[fips] : null;
var col = isDarkMode ? 'rgb(55,65,81)' : 'rgb(241,243,245)';
        if (c) {
          col = shiftStyle === 'arrows'
            ? (isDarkMode ? 'rgb(55,65,81)' : 'rgb(233,235,238)')
            : colorForShift(c.shift);
        }

var p = document.createElementNS(ns, 'path');
p.setAttribute('d', dStr);
p.setAttribute('data-fips', fips);
p.style.cssText = 'fill:' + col + ';stroke:rgb(255,255,255);stroke-width:0.22px;cursor:' + (c ? 'pointer' : 'default') + ';';
if (c) {
p.onclick = function() {
tip.style.display = 'none';
zoomedStateCode = bundle.code;
renderPollingDrawer();
};
p.onpointerenter = function(e) {
tip.textContent = '';
var h = document.createElement('div');
h.style.cssText = 'font-weight:700;font-size:13px;margin-bottom:3px;';
h.textContent = c.name + ', ' + bundle.code;
tip.appendChild(h);
var mLine = document.createElement('div');
mLine.style.fontSize = '12px';
mLine.textContent = 'Projected Margin: ' + formatMargin(c.margin);
tip.appendChild(mLine);
var shiftInfo = formatShiftTooltipLine(c.margin, c.baseMargin, getBaselineLabel(activeTab));
var sLine = document.createElement('div');
sLine.style.cssText = 'font-size:11.5px;font-weight:700;margin-top:3px;color:' + shiftInfo.color + ';';
sLine.textContent = shiftInfo.text;
tip.appendChild(sLine);
positionTip(e);
};
p.onpointermove = p.onpointerenter;
p.onpointerleave = function() { tip.style.display = 'none'; };
}
g.appendChild(p);
});
svg.appendChild(g);
mapWrap.appendChild(svg);
if (shiftStyle === 'arrows') {
g.querySelectorAll('path').forEach(function(cp) {
var fips = cp.getAttribute('data-fips');
var pref = fips.slice(0, 2);
var bundle = stateCountyCache[pref];
var c = bundle && bundle.counties ? bundle.counties[fips] : null;
if (!c || Math.abs(c.shift) < 0.25) return;
var cb = cp.getBBox();
if (!cb || cb.width === 0) return;
var cx = cb.x + cb.width * 0.5;
var cy = cb.y + cb.height * 0.5;
arrowG.appendChild(createPaletteShiftArrow(ns, cx, cy, c.shift, 100, true));
});
svg.appendChild(arrowG);
}
});
}
 // =========================================================================
  // 2. DOCKED EXPANDABLE NYT NEWS SIDEBAR (#nyt-news-dock)
  // =========================================================================
  var newsDockOpen = true;
  var newsDarkMode = false;

  function updateNewsDock() {
    var scrollBox = document.querySelector('.scrollable-box');
    if (!scrollBox) return;

    var dock = document.getElementById('nyt-news-dock');
    if (!dock) {
      dock = document.createElement('aside');
      dock.id = 'nyt-news-dock';
      document.body.appendChild(dock);
    }

    var bgMain = newsDarkMode ? 'rgb(18,18,18)' : 'rgb(255,255,255)';
    var fgMain = newsDarkMode ? 'rgb(245,245,245)' : 'rgb(18,18,18)';
    var bdrMain = newsDarkMode ? 'rgb(65,65,65)' : 'rgb(18,18,18)';

    dock.style.cssText = 'position:fixed;top:42px;right:12px;z-index:40;display:flex;align-items:flex-start;font-family:Georgia,"Times New Roman",serif;';
    dock.textContent = '';

    var handle = document.createElement('button');
    handle.type = 'button';
    handle.style.cssText = 'writing-mode:vertical-rl;transform:rotate(180deg);background:' + bdrMain + ';color:rgb(255,255,255);border:none;padding:10px 6px;font:700 11px/1 -apple-system,sans-serif;letter-spacing:0.06em;cursor:pointer;border-radius:3px 0 0 3px;';
    handle.textContent = newsDockOpen ? 'Close news' : 'Open news';
    handle.onclick = function() {
      newsDockOpen = !newsDockOpen;
      updateNewsDock();
    };
    dock.appendChild(handle);

    if (!newsDockOpen) return;

    var panel = document.createElement('div');
    panel.style.cssText = 'width:295px;max-height:82vh;overflow-y:auto;background:' + bgMain + ';color:' + fgMain + ';border:1.5px solid ' + bdrMain + ';padding:10px 12px;box-shadow:0 8px 24px rgba(0,0,0,0.22);';

    var hdr = document.createElement('div');
    hdr.style.cssText = 'display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid ' + bdrMain + ';padding-bottom:6px;margin-bottom:8px;';
    var title = document.createElement('strong');
    title.style.cssText = 'font-size:14px;letter-spacing:-0.01em;';
    title.textContent = 'The National Dispatch';
    var themeBtn = document.createElement('button');
    themeBtn.type = 'button';
    themeBtn.textContent = newsDarkMode ? 'Light' : 'Dark';
    themeBtn.style.cssText = 'background:transparent;color:' + fgMain + ';border:1px solid ' + bdrMain + ';padding:2px 6px;font:600 10px -apple-system,sans-serif;cursor:pointer;border-radius:2px;';
    themeBtn.onclick = function() {
      newsDarkMode = !newsDarkMode;
      updateNewsDock();
    };
    hdr.appendChild(title);
    hdr.appendChild(themeBtn);
    panel.appendChild(hdr);

    var sections = [
      { key: 'Electoral News', label: 'Electoral News', accent: 'rgb(19,80,135)' },
      { key: 'Republican News', label: 'Republican News', accent: 'rgb(153,27,27)' },
      { key: 'Policy News', label: 'Policy News', accent: 'rgb(21,128,61)' },
      { key: 'Foreign News', label: 'Foreign News', accent: 'rgb(107,114,128)' }
    ];

    var rawText = scrollBox.innerText || '';
    sections.forEach(function(sec) {
      var card = document.createElement('div');
      card.style.cssText = 'border:1px solid rgba(128,128,128,0.35);border-left:3.5px solid ' + sec.accent + ';padding:6px 8px;margin-bottom:8px;max-height:135px;overflow-y:auto;background:' + (newsDarkMode ? 'rgb(28,28,30)' : 'rgb(250,249,246)') + ';';

      var cTitle = document.createElement('div');
      cTitle.style.cssText = 'font:800 10px -apple-system,sans-serif;text-transform:uppercase;letter-spacing:0.06em;color:' + sec.accent + ';margin-bottom:4px;';
      cTitle.textContent = sec.label;
      card.appendChild(cTitle);

      var idx = rawText.indexOf(sec.key);
      var snippet = 'No breaking dispatches this month.';
      if (idx !== -1) {
        var after = rawText.slice(idx + sec.key.length).trim();
        var nextCut = after.length;
        sections.forEach(function(other) {
          if (other.key !== sec.key) {
            var oIdx = after.indexOf(other.key);
            if (oIdx !== -1 && oIdx < nextCut) nextCut = oIdx;
          }
        });
        var extracted = after.slice(0, nextCut).replace(/\s+/g, ' ').trim();
        if (extracted) snippet = extracted;
      }

      var bodyP = document.createElement('div');
      bodyP.style.cssText = 'font-size:12px;line-height:1.4;';
      bodyP.textContent = snippet;
      card.appendChild(bodyP);
      panel.appendChild(card);
    });

    dock.appendChild(panel);
  }

  // =========================================================================
  // 3. U.S. ECONOMIC HISTORY MODAL (#us-econ-modal) + SIDEBAR BUTTON
  // =========================================================================
  function recordEconSnapshot(q) {
    if (!q) return;
    q.econ_history = q.econ_history || [];
    var stamp = (Number(q.year) || 2021) + '-' + (Number(q.month) || 1);
    var last = q.econ_history.length > 0 ? q.econ_history[q.econ_history.length - 1] : null;
    var entry = {
      stamp: stamp,
      label: (Number(q.month) || 1) + '/' + String(Number(q.year) || 2021).slice(-2),
      inflation: Number(q.inflation || 0),
      unemployment: Number(q.unemployment || 0),
      us_gdp: Number(q.us_gdp || 0),
      budget: Number(q.budget || 0),
      sp500: Number(q.sp500 || 0)
    };
    if (last && last.stamp === stamp) {
      q.econ_history[q.econ_history.length - 1] = entry;
    } else {
      q.econ_history.push(entry);
    }
  }

  function openEconHistoryModal() {
    var q = getQ();
    if (!q) return;
    recordEconSnapshot(q);
    var hist = q.econ_history || [];

    var modal = document.getElementById('us-econ-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'us-econ-modal';
      document.body.appendChild(modal);
    }
    modal.style.cssText = 'position:fixed;inset:0;z-index:9998;background:rgba(0,0,0,0.72);display:flex;align-items:center;justify-content:center;padding:16px;';
    modal.textContent = '';

    var sheet = document.createElement('div');
    sheet.style.cssText = 'width:min(960px,95vw);max-height:90vh;overflow-y:auto;background:rgb(255,255,255);color:rgb(18,18,18);border:2px solid rgb(18,18,18);padding:18px 22px;font-family:Georgia,"Times New Roman",serif;box-shadow:0 16px 44px rgba(0,0,0,0.5);';

    var topRow = document.createElement('div');
    topRow.style.cssText = 'display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid rgb(18,18,18);padding-bottom:8px;margin-bottom:14px;';
    var h2 = document.createElement('h2');
    h2.style.cssText = 'margin:0;font-size:1.5em;';
    h2.textContent = 'U.S. Macroeconomic Indicators (' + (q.year || 2021) + ')';
    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.textContent = 'Close ✕';
    closeBtn.style.cssText = 'background:rgb(18,18,18);color:rgb(255,255,255);border:none;padding:5px 12px;font:700 12px -apple-system,sans-serif;cursor:pointer;border-radius:2px;';
    closeBtn.onclick = function() { modal.remove(); };
    topRow.appendChild(h2);
    topRow.appendChild(closeBtn);
    sheet.appendChild(topRow);

    var metrics = [
      { key: 'inflation', title: 'Inflation Rate (CPI)', suffix: '%', color: 'rgb(194, 77, 62)' },
      { key: 'unemployment', title: 'Unemployment Rate', suffix: '%', color: 'rgb(19, 80, 135)' },
      { key: 'us_gdp', title: 'Nominal U.S. GDP ($T)', suffix: 'T', color: 'rgb(21, 128, 61)' },
      { key: 'budget', title: 'Federal Budget Balance ($B)', suffix: 'B', color: 'rgb(109, 40, 217)' },
      { key: 'sp500', title: 'S&P 500 Index', suffix: '', color: 'rgb(180, 83, 9)' }
    ];

    var grid = document.createElement('div');
    grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:14px;font-family:-apple-system,sans-serif;';

    var ns = 'http://' + 'www.' + 'w3.org/2000/svg';
    metrics.forEach(function(m) {
      var card = document.createElement('div');
      card.style.cssText = 'border:1px solid rgb(209,213,219);background:rgb(250,249,246);padding:10px 12px;';

      var vals = hist.map(function(pt) { return Number(pt[m.key] || 0); });
      var latest = vals.length > 0 ? vals[vals.length - 1] : 0;

      var cHdr = document.createElement('div');
      cHdr.style.cssText = 'display:flex;justify-content:space-between;align-items:baseline;margin-bottom:6px;';
      var cName = document.createElement('strong');
      cName.style.fontSize = '12.5px';
      cName.textContent = m.title;
      var cVal = document.createElement('strong');
      cVal.style.cssText = 'font-size:14px;color:' + m.color + ';';
      cVal.textContent = latest.toFixed(m.key === 'sp500' ? 0 : 1) + m.suffix;
      cHdr.appendChild(cName);
      cHdr.appendChild(cVal);
      card.appendChild(cHdr);

      var svg = document.createElementNS(ns, 'svg');
      svg.setAttribute('viewBox', '0 0 260 90');
      svg.style.cssText = 'width:100%;height:90px;display:block;background:rgb(255,255,255);border:1px solid rgb(229,231,235);';

      if (vals.length >= 1) {
        var minV = Math.min.apply(null, vals);
        var maxV = Math.max.apply(null, vals);
        if (maxV === minV) { maxV += 1; minV -= 1; }
        var span = maxV - minV;

        var pts = vals.map(function(v, idx) {
          var x = vals.length === 1 ? 130 : (14 + (idx / (vals.length - 1)) * 232);
          var y = 76 - ((v - minV) / span) * 62;
          return x.toFixed(1) + ',' + y.toFixed(1);
        });

        if (vals.length >= 2) {
          var poly = document.createElementNS(ns, 'polyline');
          poly.setAttribute('points', pts.join(' '));
          poly.setAttribute('fill', 'none');
          poly.setAttribute('stroke', m.color);
          poly.setAttribute('stroke-width', '2.2');
          svg.appendChild(poly);
        }

        pts.forEach(function(ptStr) {
var xy = ptStr.split(',');
var dot = document.createElementNS(ns, 'circle');
dot.setAttribute('cx', xy[0]);
dot.setAttribute('cy', xy[1]);
dot.setAttribute('r', '2.8');
dot.setAttribute('fill', m.color);
svg.appendChild(dot);
});
}
card.appendChild(svg);
grid.appendChild(card);
});
sheet.appendChild(grid);
modal.appendChild(sheet);
}
function injectSidebarEconButton() {
if (document.getElementById('us-econ-sidebar-btn')) return;
var statsCells = document.querySelectorAll('#stats td, .stats td, #qualities td, li, p, div');
for (var i = 0; i < statsCells.length; i++) {
var el = statsCells[i];
if (el.children.length === 0 && el.textContent && el.textContent.indexOf('Budget:') !== -1) {
var wrap = document.createElement('div');
wrap.style.cssText = 'margin:6px 0 4px 0;';
var btn = document.createElement('button');
btn.id = 'us-econ-sidebar-btn';
btn.type = 'button';
btn.textContent = 'View Economic Charts';
btn.style.cssText = 'background:rgb(18,18,18);color:rgb(255,255,255);border:none;padding:5px 10px;font:700 11.5px -apple-system,sans-serif;cursor:pointer;border-radius:2px;width:100%;';
btn.onclick = function() { openEconHistoryModal(); };
wrap.appendChild(btn);
el.parentNode.insertBefore(wrap, el.nextSibling);
break;
}
}
}
// Watch the built-in #polling-map-drawer so clicking the top "Close/Open polling maps" button renders immediately
function watchBuiltInDrawer() {
var drawer = document.getElementById('polling-map-drawer') || document.querySelector('.polling-map-drawer');
if (!drawer || drawer.dataset.nytBound) return;
drawer.dataset.nytBound = 'true';
drawer.style.cssText = 'position:fixed;top:40px;left:50%;transform:translateX(-50%);width:min(1260px,96vw);max-height:90vh;overflow-y:auto;overflow-x:hidden;box-sizing:border-box;z-index:9990;padding:16px 22px;box-shadow:0 16px 48px rgba(0,0,0,0.45);border:1.5px solid rgb(18,18,18);background:' + (isDarkMode ? 'rgb(18,18,18)' : 'rgb(255,255,255)') + ';';

ensureDrawerContent(drawer);
var drawerObs = new MutationObserver(function() {
var isHidden = drawer.style.display === 'none' || drawer.hasAttribute('hidden');
if (!isHidden) {
ensureDrawerContent(drawer);
updateMap();
}
});
drawerObs.observe(drawer, { attributes: true, attributeFilter: ['style', 'class', 'hidden'] });
}
function syncUiHooks() {
var q = getQ();
if (q) recordEconSnapshot(q);
injectSidebarEconButton();
updateNewsDock();
watchBuiltInDrawer();
}
var observer = new MutationObserver(function() {
injectSidebarEconButton();
watchBuiltInDrawer();
});
if (document.body) {
observer.observe(document.body, { childList: true, subtree: true });
setTimeout(syncUiHooks, 150);
} else {
window.addEventListener('DOMContentLoaded', function() {
observer.observe(document.body, { childList: true, subtree: true });
setTimeout(syncUiHooks, 150);
});
}
window.openPollingMap = function() {
var drawer = document.getElementById('polling-map-drawer') || document.querySelector('.polling-map-drawer');
if (drawer) {
drawer.style.display = drawer.style.display === 'none' ? 'block' : 'none';
if (drawer.style.display !== 'none') renderPollingDrawer();
} else {
renderPollingDrawer();
}
};
window.refreshPollingMap = function() {
syncUiHooks();
var drawer = document.getElementById('polling-map-drawer') || document.querySelector('.polling-map-drawer');
if (drawer && drawer.style.display !== 'none') renderPollingDrawer();
};
})();