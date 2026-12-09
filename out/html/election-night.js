(function() {
  'use strict';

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

  var base2020 = {
    AL:-25.5,AK:-10.1,AZ:0.3,AR:-27.6,CA:29.2,CO:13.5,CT:20.1,DE:19.0,DC:86.8,
    FL:-3.4,GA:0.2,HI:29.5,ID:-30.8,IL:17.0,IN:-16.1,IA:-8.2,KS:-14.6,KY:-25.9,
    LA:-18.6,ME:9.1,MD:33.2,MA:33.5,MI:2.8,MN:7.1,MS:-16.5,MO:-15.4,MT:-16.4,
    NE:-19.1,NV:2.4,NH:7.4,NJ:15.9,NM:10.8,NY:23.1,NC:-1.3,ND:-33.4,OH:-8.0,
    OK:-33.1,OR:16.1,PA:1.2,RI:20.8,SC:-11.7,SD:-26.2,TN:-23.2,TX:-5.6,UT:-20.5,
    VT:35.4,VA:10.1,WA:19.2,WV:-38.9,WI:0.6,WY:-43.4
  };
      // ============================================================================
  // CENTRAL TUNING PANEL FOR BERNIE 2020 BASELINE
  // Edit base2020Pres above OR tweak these demographic/regional multipliers:
  // ============================================================================
  var bernie2020Config = {
    rural:      -2.9,   // Rural/WWC populist tilt vs. Biden 2020
    suburban:  -1.4,   // Affluent suburban softening vs. Biden 2020
    urban:      -0.1,   // Urban/youth turnout boost vs. Biden 2020
    newEngland: 1.4,   // VT, NH, ME, MA, RI, CT home-region bonus
    rustBelt:   3.8,   // PA, MI, WI, OH, IA, MN union/industrial bonus
    sunBelt:   -0.6,   // AZ, GA, NC, FL, TX Sun Belt adjustment
    stateOverrides: {
      // Optional hand-set 2020 margins (e.g., IA: -5.0, OH: -6.2)
    }
  };

  function get2020StateMargin(code) {
    var q = getQ();
    if (q && q.baseline_2020 && q.baseline_2020[code] !== undefined) {
      return Number(q.baseline_2020[code]);
    }
    if (bernie2020Config.stateOverrides[code] !== undefined) {
      return Number(bernie2020Config.stateOverrides[code]);
    }

    var bidenM = base2020[code] !== undefined ? base2020[code] : 0;
    var bidenDem = 50 + (bidenM / 2);

    var urbanW  = Math.max(0, Math.min(1, (bidenDem - 54) / 22));
    var ruralW  = Math.max(0, Math.min(1, (47 - bidenDem) / 20));
    var suburbW = Math.max(0, 1 - urbanW - ruralW);

    var demoShift = (ruralW * bernie2020Config.rural)
                  + (suburbW * bernie2020Config.suburban)
                  + (urbanW * bernie2020Config.urban);

    var regional = 0;
    if (['VT','NH','ME','MA','RI','CT'].indexOf(code) !== -1) regional += bernie2020Config.newEngland;
    else if (['PA','MI','WI','OH','IA','MN'].indexOf(code) !== -1) regional += bernie2020Config.rustBelt;
    else if (['AZ','GA','NC','FL','TX'].indexOf(code) !== -1) regional += bernie2020Config.sunBelt;

    return +(bidenM + demoShift + regional).toFixed(2);
  }





  var prevSenateBase = {
    AL:-1.5,AK:-13.2,AZ:2.4,AR:-35.5,CA:8.4,CO:9.2,CT:19.8,DE:22.2,FL:-0.1,
    GA:2.0,HI:42.4,ID:-30.1,IL:15.1,IN:-6.0,IA:-6.6,KS:-11.4,KY:-19.5,LA:-18.6,
    ME:8.6,MD:34.6,MA:24.1,MI:6.5,MN:24.1,MS:-7.2,MO:-5.8,MT:3.5,NE:-19.1,
    NV:5.0,NH:0.2,NJ:11.2,NM:23.6,NY:34.0,NC:-1.8,ND:-10.9,OH:6.8,OK:-27.6,
    OR:23.2,PA:13.0,RI:23.1,SC:-10.3,SD:-30.0,TN:-10.8,TX:-2.6,UT:-31.7,VT:40.0,
    VA:16.0,WA:17.4,WV:3.3,WI:10.8,WY:-36.9
  };

  var prevGovBase = {
    AL:-19.0,AK:-7.0,AZ:-12.2,AR:-33.6,CA:23.8,CO:10.6,CT:3.2,FL:-0.4,GA:-1.4,
    HI:29.0,ID:-21.6,IL:15.7,IA:-2.8,KS:5.0,KY:0.4,LA:2.6,ME:7.7,MD:11.9,
    MA:33.5,MI:9.5,MN:11.4,NE:-18.0,NH:-6.9,NJ:14.1,NM:14.4,NY:23.4,NV:4.1,
    OH:-3.7,OK:-12.1,OR:6.4,PA:17.1,RI:15.4,SC:-8.1,SD:-3.4,TN:-21.0,TX:-13.3,
    VT:15.0,VA:8.9,WI:1.1,WY:-39.6
  };

  var stateFips = {
    AL:'01',AK:'02',AZ:'04',AR:'05',CA:'06',CO:'08',CT:'09',DE:'10',DC:'11',
    FL:'12',GA:'13',HI:'15',ID:'16',IL:'17',IN:'18',IA:'19',KS:'20',KY:'21',
    LA:'22',ME:'23',MD:'24',MA:'25',MI:'26',MN:'27',MS:'28',MO:'29',MT:'30',
    NE:'31',NV:'32',NH:'33',NJ:'34',NM:'35',NY:'36',NC:'37',ND:'38',OH:'39',
    OK:'40',OR:'41',PA:'42',RI:'44',SC:'45',SD:'46',TN:'47',TX:'48',UT:'49',
    VT:'50',VA:'51',WA:'53',WV:'54',WI:'55',WY:'56'
  };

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

  var svgUrls = [
    'img/Blank_US_Map_(states_only).svg',
    'Blank_US_Map_(states_only).svg',
    'https://' + 'upload.wikimedia.' + 'org/wikipedia/commons/1/1a/Blank_US_Map_%28states_only%29.svg'
  ];

  var enState = null;
  var clockTimer = null;
  var cachedSvgText = null;
  var cachedCountyData = null;

  function getQ() {
    var ui = window.dendryUI;
    return (ui && ui.dendryEngine && ui.dendryEngine.state && ui.dendryEngine.state.qualities) || null;
  }

  function getSafeBaseline(code, mode) {
    if (enState && enState.baseline === 'prev') {
      if ((mode === 'midterm' || mode === 'senate') && prevSenateBase[code] !== undefined) {
        return Number(prevSenateBase[code]);
      }
      if (mode === 'gov' && prevGovBase[code] !== undefined) {
        return Number(prevGovBase[code]);
      }
    }
    return base2020[code] !== undefined ? Number(base2020[code]) : 0;
  }

  function colorForMargin(margin) {
    var palKey = (enState && enState.palette) || 'nyt';
    var pal = palettes[palKey] || palettes.nyt;
    var abs = Math.abs(margin);

    if (palKey === 'wiki' && enState && enState.wikiGranular) {
      var band8 = abs >= 40 ? 7 : abs >= 30 ? 6 : abs >= 20 ? 5 : abs >= 15 ? 4 : abs >= 10 ? 3 : abs >= 5 ? 2 : abs >= 2 ? 1 : 0;
      return (margin >= 0 ? pal.dem8 : pal.rep8)[band8];
    }

    var band4 = abs >= 15 ? 3 : abs >= 5 ? 2 : abs >= 1 ? 1 : 0;
    return (margin >= 0 ? pal.dem : pal.rep)[band4];
  }

  function colorForShift(shift) {
    var palKey = (enState && enState.palette) || 'nyt';
    var pal = palettes[palKey] || palettes.nyt;
    var abs = Math.abs(shift);

    if (palKey === 'wiki' && enState && enState.wikiGranular) {
      var b8 = abs >= 20 ? 7 : abs >= 15 ? 6 : abs >= 10 ? 5 : abs >= 7 ? 4 : abs >= 4.5 ? 3 : abs >= 2.5 ? 2 : abs >= 1 ? 1 : 0;
      return (shift >= 0 ? pal.dem8 : pal.rep8)[b8];
    }

    var b4 = abs >= 10 ? 3 : abs >= 5 ? 2 : abs >= 2 ? 1 : 0;
    return (shift >= 0 ? pal.dem : pal.rep)[b4];
  }

  function formatMargin(m) {
    if (Math.abs(m) < 0.05) return 'Even';
    return (m > 0 ? 'D+' : 'R+') + Math.abs(m).toFixed(1);
  }

  function getNeedleRatingFromMargin(margin, isCalled, demLabel, repLabel) {
    if (isCalled === 'DEM') {
      return { text: 'Projected ' + demLabel + ' win', color: 'rgb(19, 80, 135)', bg: 'rgb(239, 246, 255)', norm: -0.94 };
    }
    if (isCalled === 'REP') {
      return { text: 'Projected ' + repLabel + ' win', color: 'rgb(153, 27, 27)', bg: 'rgb(254, 242, 242)', norm: 0.94 };
    }
    var norm = -Math.tanh(margin / 9.5);
    if (margin >= 10) {
      return { text: 'Very likely ' + demLabel, color: 'rgb(19, 80, 135)', bg: 'rgb(239, 246, 255)', norm: norm };
    }
    if (margin >= 4.5) {
      return { text: 'Likely ' + demLabel, color: 'rgb(30, 96, 158)', bg: 'rgb(239, 246, 255)', norm: norm };
    }
    if (margin >= 1.2) {
      return { text: 'Leaning ' + demLabel, color: 'rgb(59, 122, 184)', bg: 'rgb(240, 247, 255)', norm: norm };
    }
    if (margin > -1.2) {
      return { text: 'Tossup', color: 'rgb(55, 65, 81)', bg: 'rgb(243, 244, 246)', norm: norm };
    }
    if (margin > -4.5) {
      return { text: 'Leaning ' + repLabel, color: 'rgb(194, 77, 62)', bg: 'rgb(254, 242, 242)', norm: norm };
    }
    if (margin > -10) {
      return { text: 'Likely ' + repLabel, color: 'rgb(175, 45, 45)', bg: 'rgb(254, 242, 242)', norm: norm };
    }
    return { text: 'Very likely ' + repLabel, color: 'rgb(153, 27, 27)', bg: 'rgb(254, 226, 226)', norm: norm };
  }

  function formatTime(minsFrom7) {
    var totalMins = (19 * 60) + minsFrom7;
    var hr24 = Math.floor(totalMins / 60) % 24;
    var min = totalMins % 60;
    var ampm = hr24 >= 12 ? 'PM' : 'AM';
    var hr12 = hr24 % 12;
    if (hr12 === 0) hr12 = 12;
    return hr12 + ':' + (min < 10 ? '0' + min : String(min)) + ' ' + ampm + ' ET';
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

  function polarToCart(cx, cy, r, degFromTop) {
    var rad = (degFromTop - 90) * (Math.PI / 180);
    return {
      x: cx + r * Math.cos(rad),
      y: cy + r * Math.sin(rad)
    };
  }

  function describeArc(cx, cy, r, startDeg, endDeg) {
    var start = polarToCart(cx, cy, r, startDeg);
    var end = polarToCart(cx, cy, r, endDeg);
    var largeArc = Math.abs(endDeg - startDeg) > 180 ? 1 : 0;
    return 'M ' + start.x.toFixed(1) + ' ' + start.y.toFixed(1) +
           ' A ' + r + ' ' + r + ' 0 ' + largeArc + ' 1 ' + end.x.toFixed(1) + ' ' + end.y.toFixed(1);
  }

  function buildNytNeedleSvg(estMargin, isCalled, widthPx, isStatic) {
    var ns = 'http://' + 'www.' + 'w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 280 156');
    svg.style.cssText = 'width:' + (widthPx || 245) + 'px;height:auto;display:block;margin:0 auto;';

    var makeEl = function(tag, attrs) {
      var el = document.createElementNS(ns, tag);
      Object.keys(attrs).forEach(function(k) { el.setAttribute(k, attrs[k]); });
      return el;
    };

    var cx = 140, cy = 132, r = 104;

    var segments = [
      { a0: -85, a1: -62, col: 'rgb(19, 80, 135)' },
      { a0: -62, a1: -36, col: 'rgb(70, 120, 168)' },
      { a0: -36, a1: -11, col: 'rgb(127, 166, 201)' },
      { a0: -11, a1:  11, col: 'rgb(218, 215, 210)' },
      { a0:  11, a1:  36, col: 'rgb(217, 132, 119)' },
      { a0:  36, a1:  62, col: 'rgb(194, 77, 62)' },
      { a0:  62, a1:  85, col: 'rgb(153, 27, 27)' }
    ];

    segments.forEach(function(seg) {
      svg.appendChild(makeEl('path', {
d: describeArc(cx, cy, r, seg.a0, seg.a1),
fill: 'none',
stroke: seg.col,
'stroke-width': '16'
}));
});
for (var d = -84; d <= 84; d += 6) {
var isMajor = (d === -62 || d === -36 || d === -11 || d === 0 || d === 11 || d === 36 || d === 62);
var p1 = polarToCart(cx, cy, r + (isMajor ? 9 : 8.5), d);
var p2 = polarToCart(cx, cy, r + (isMajor ? 14 : 11.5), d);
svg.appendChild(makeEl('line', {
x1: p1.x.toFixed(1),
y1: p1.y.toFixed(1),
x2: p2.x.toFixed(1),
y2: p2.y.toFixed(1),
stroke: isMajor ? 'rgb(55, 65, 81)' : 'rgb(180, 180, 180)',
'stroke-width': isMajor ? '1.3' : '0.8'
}));
}
[-62, -36, -11, 11, 36, 62].forEach(function(deg) {
var pInner = polarToCart(cx, cy, r - 8.5, deg);
var pOuter = polarToCart(cx, cy, r + 8.5, deg);
svg.appendChild(makeEl('line', {
x1: pInner.x.toFixed(1),
y1: pInner.y.toFixed(1),
x2: pOuter.x.toFixed(1),
y2: pOuter.y.toFixed(1),
stroke: 'rgb(255, 255, 255)',
'stroke-width': '1.5'
}));
});
var lblVeryDem = makeEl('text', {
x: '22', y: '149',
'font-size': '8.5', 'font-weight': '700', 'font-family': '-apple-system,sans-serif',
fill: 'rgb(19, 80, 135)', 'text-anchor': 'start'
});
lblVeryDem.textContent = 'VERY LIKELY DEM.';
svg.appendChild(lblVeryDem);
var lblToss = makeEl('text', {
x: '140', y: '10',
'font-size': '8.5', 'font-weight': '700', 'font-family': '-apple-system,sans-serif',
fill: 'rgb(107, 114, 128)', 'text-anchor': 'middle'
});
lblToss.textContent = 'TOSSUP';
svg.appendChild(lblToss);
var lblVeryRep = makeEl('text', {
x: '258', y: '149',
'font-size': '8.5', 'font-weight': '700', 'font-family': '-apple-system,sans-serif',
fill: 'rgb(153, 27, 27)', 'text-anchor': 'end'
});
lblVeryRep.textContent = 'VERY LIKELY REP.';
svg.appendChild(lblVeryRep);
var rating = getNeedleRatingFromMargin(estMargin, isCalled, 'Dem.', 'Rep.');
var jitter = (isStatic || isCalled || !enState || !enState.running) ? 0 : (Math.random() - 0.5) * 1.8;
var angleDeg = Math.max(-84, Math.min(84, rating.norm * 83 + jitter));
var tipPt = polarToCart(cx, cy, r - 3, angleDeg);
var baseLeft = polarToCart(cx, cy, 4.2, angleDeg - 90);
var baseRight = polarToCart(cx, cy, 4.2, angleDeg + 90);
svg.appendChild(makeEl('polygon', {
points: baseLeft.x.toFixed(1) + ',' + baseLeft.y.toFixed(1) + ' ' +
tipPt.x.toFixed(1) + ',' + tipPt.y.toFixed(1) + ' ' +
baseRight.x.toFixed(1) + ',' + baseRight.y.toFixed(1),
fill: 'rgb(18, 18, 18)'
}));
svg.appendChild(makeEl('circle', {
cx: String(cx), cy: String(cy), r: '6.5',
fill: 'rgb(18, 18, 18)', stroke: 'rgb(255, 255, 255)', 'stroke-width': '1.5'
}));
return svg;
}
function injectSvgPatterns(svg) {
var ns = 'http://' + 'www.' + 'w3.org/2000/svg';
var defs = svg.querySelector('defs');
if (!defs) {
defs = document.createElementNS(ns, 'defs');
svg.insertBefore(defs, svg.firstChild);
}
var palKey = (enState && enState.palette) || 'nyt';
var pal = palettes[palKey] || palettes.nyt;
var makeHatch = function(id, bgCol, stripeCol) {
var pat = document.createElementNS(ns, 'pattern');
pat.setAttribute('id', id);
pat.setAttribute('width', '6');
pat.setAttribute('height', '6');
pat.setAttribute('patternTransform', 'rotate(45 0 0)');
pat.setAttribute('patternUnits', 'userSpaceOnUse');
var rect = document.createElementNS(ns, 'rect');
rect.setAttribute('width', '6');
rect.setAttribute('height', '6');
rect.setAttribute('fill', bgCol);
pat.appendChild(rect);
var line = document.createElementNS(ns, 'line');
line.setAttribute('x1', '0');
line.setAttribute('y1', '0');
line.setAttribute('x2', '0');
line.setAttribute('y2', '6');
line.setAttribute('stroke', stripeCol);
line.setAttribute('stroke-width', '2.4');
pat.appendChild(line);
defs.appendChild(pat);
};
makeHatch('nyt-hatch-dem', pal.dem[0], pal.dem[2]);
makeHatch('nyt-hatch-rep', pal.rep[0], pal.rep[2]);
}
function createSleekNytArrow(ns, cx, cy, len, shaftThick, angleDeg, fillCol, strokeWidthPx) {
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
poly.setAttribute('stroke', 'rgb(255, 255, 255)');
poly.setAttribute('stroke-width', String(strokeWidthPx));
poly.setAttribute('stroke-linejoin', 'round');
return poly;
}
function renderNytStateShiftArrows(svg) {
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
Object.keys(enState.states).forEach(function(code) {
var st = enState.states[code];
if (st.reporting === 0 || Math.abs(st.shift) < 0.15) return;
var el = findStateShape(svg, code, st.name);
if (!el || typeof el.getBBox !== 'function') return;
var bb = el.getBBox();
if (!bb || (bb.width === 0 && bb.height === 0)) return;
var cx = bb.x + bb.width * 0.5;
var cy = bb.y + bb.height * 0.5;
if (centerTweaks[code]) {
cx += centerTweaks[code][0];
cy += centerTweaks[code][1];
}
var isDemShift = st.shift >= 0;
var mag = Math.min(18, Math.abs(st.shift));
var len = 7.5 + Math.pow(mag, 0.88) * 2.1;
var shaftThick = 1.65;
var angleDeg = isDemShift ? -145 : -35;
var col = colorForShift(isDemShift ? Math.max(5, mag) : -Math.max(5, mag));
arrowGroup.appendChild(createSleekNytArrow(ns, cx, cy, len, shaftThick, angleDeg, col, 0.45));
});
svg.appendChild(arrowGroup);
}
      // Demographic county-shift engine reconciled to each state's exact margin
      var highHispFips = {
    '48427':0.96,'48489':0.95,'48215':0.92,'48323':0.95,'48507':0.94,'48061':0.90,'48141':0.83,'48465':0.82,
    '48377':0.83,'48131':0.88,'48247':0.92,'48479':0.95,'48047':0.91,'48261':0.78,'48505':0.94,'48109':0.77,
    '48229':0.79,'48389':0.84,'48371':0.72,'48127':0.86,'48163':0.84,'48283':0.83,'48013':0.65,'48029':0.61,
    '48355':0.65,'48201':0.44,'48113':0.41,'48439':0.30,'48453':0.34,'48135':0.62,'48329':0.45,'48303':0.37,
    '06025':0.85,'06107':0.66,'06019':0.54,'06031':0.56,'06029':0.55,'06039':0.59,'06047':0.62,'06053':0.61,
    '06069':0.61,'06077':0.43,'06099':0.49,'06071':0.55,'06065':0.50,'06037':0.49,'06059':0.35,'06073':0.34,
    '06083':0.47,'06111':0.44,'06085':0.26,'06001':0.23,'35013':0.68,'35039':0.71,'35047':0.76,'35033':0.81,
    '35019':0.79,'35055':0.56,'35049':0.51,'35001':0.50,'35005':0.58,'35015':0.50,'35025':0.60,'35029':0.66,
    '35061':0.61,'35035':0.38,'35045':0.21,'04023':0.83,'04027':0.65,'04019':0.38,'04013':0.32,'04003':0.36,
    '04011':0.48,'12086':0.69,'12097':0.56,'12011':0.32,'12051':0.55,'12049':0.44,'12057':0.30,'12095':0.33,
    '36005':0.56,'36081':0.28,'34017':0.43,'34031':0.43,'34013':0.24,'34039':0.33,'17031':0.26,'08031':0.30,
    '08001':0.41,'08003':0.47,'08023':0.62,'08071':0.42,'08101':0.44,'32003':0.32,'53077':0.51,'53021':0.54,'53001':0.64
  };

  function getCountyDemographics(fips, baseDem, relW) {
    var f = String(fips).padStart(5, '0');
    var stFips = f.slice(0, 2);

    // 1. Metro Size Factor (0 = small rural county, 1 = major metro/suburban county)
    var sizeFactor = Math.max(0, Math.min(1, (relW - 0.55) / 1.75));
    var metroMass = Math.pow(sizeFactor, 1.30);

    // 2. Urban Core vs. Suburban Halo vs. Rural
    var urbanW  = Math.max(0, Math.min(1, (baseDem - 60) / 16)) * metroMass;
    var subReach = Math.max(0, Math.min(1, (baseDem - 25) / 14)) * Math.max(0, Math.min(1, (72 - baseDem) / 12));
    var suburbW = metroMass * subReach * (1 - urbanW);
    var ruralW  = Math.max(0, 1 - urbanW - suburbW);

    // 3. Hispanic Share (exact high-Hispanic counties + regional state baseline)
    var hispPct = highHispFips[f] !== undefined ? highHispFips[f] : 0.04;
    if (highHispFips[f] === undefined) {
      if (['48','06','35','04','32','12','08'].indexOf(stFips) !== -1) {
        hispPct = 0.14 + (0.18 * Math.max(0, Math.min(1, (baseDem - 35) / 35)));
      } else if (['36','34','17','09','25','44','53','41','49','20'].indexOf(stFips) !== -1) {
        hispPct = 0.06 + (0.14 * metroMass);
      }
    }

    // 4. Black Share (Southern Black Belt + major urban metros)
    var blackPct = 0.03;
    var isBlackBeltState = ['01','05','13','22','28','37','45','47','51','24','10'].indexOf(stFips) !== -1;
    if (isBlackBeltState) {
      // In the South, rural/small counties with baseDem > 43% are majority/plurality Black Belt counties
      var bbScore = Math.max(0, Math.min(1, (baseDem - 38) / 30));
      blackPct = 0.10 + (0.58 * bbScore * (1 - 0.35 * suburbW));
    } else if (['26','17','39','42','36','34','29','18','55','12'].indexOf(stFips) !== -1) {
      // Northern/Midwestern Black urban cores (Wayne, Cook, Cuyahoga, Philly, Bronx/Kings, Essex, St. Louis, Milwaukee)
      blackPct = 0.03 + (0.36 * urbanW);
    }

    // 5. White Share, Education, & Income Proxies
    var whitePct   = Math.max(0.05, 1 - hispPct - blackPct - 0.04);
    var collegeW   = Math.max(0.12, Math.min(0.65, 0.18 + (0.34 * metroMass * Math.max(0, Math.min(1, (baseDem - 30) / 40)))));
    var nonCollW   = 1 - collegeW;
    var highIncW   = Math.max(0.10, Math.min(0.65, 0.16 + (0.38 * (suburbW + 0.5 * urbanW))));
    var lowIncW    = Math.max(0.10, Math.min(0.65, 0.18 + (0.32 * ruralW) + (0.22 * (hispPct + blackPct))));

    return {
      urbanW: urbanW, suburbW: suburbW, ruralW: ruralW,
      hispPct: hispPct, blackPct: blackPct, whitePct: whitePct,
      collegeW: collegeW, nonCollW: nonCollW,
      highIncW: highIncW, lowIncW: lowIncW
    };
  }

  function calcCountyRawDem(fips, baseDem, nat, stSup, stLegacyGeo, relWeight) {
    var relW = Number(relWeight) || 1.0;
    var d = getCountyDemographics(fips, baseDem, relW);

    // National deltas relative to Jan 2021 starting values in root.scene.dry
    var g = (nat && nat.geo)  || {};
    var r = (nat && nat.race) || {};
    var e = (nat && nat.edu)  || {};
    var i = (nat && nat.inc)  || {};

    var dUrban   = (g.urban      !== undefined ? Number(g.urban)      : 65) - 65;
    var dSuburb  = (g.suburban   !== undefined ? Number(g.suburban)   : 50) - 50;
    var dRural   = (g.rural      !== undefined ? Number(g.rural)      : 33) - 33;

    var dWhite   = (r.white      !== undefined ? Number(r.white)      : 43) - 43;
    var dBlack   = (r.black      !== undefined ? Number(r.black)      : 83) - 83;
    var dHisp    = (r.hispanic   !== undefined ? Number(r.hispanic)   : 64) - 64;

    var dCollege = (e.college    !== undefined ? Number(e.college)    : 58) - 58;
    var dNonColl = (e.noncollege !== undefined ? Number(e.noncollege) : 44) - 44;

    var dLowInc  = (i.low        !== undefined ? Number(i.low)        : 56) - 56;
    var dHighInc = (i.high       !== undefined ? Number(i.high)       : 45) - 45;

    // State-specific overrides (Q.state_dem_support[st] and Q.state_demo_buffs[st])
    var stG = (stSup && stSup.geo)  || {};
    var stR = (stSup && stSup.race) || {};
    var stE = (stSup && stSup.edu)  || {};
    var stI = (stSup && stSup.inc)  || {};
    var leg = stLegacyGeo || {};

    var stUrban   = (Number(stG.urban) || 0)    + (Number(leg.urban) || 0);
    var stSuburb  = (Number(stG.suburban) || 0) + (Number(leg.suburban) || 0);
    var stRural   = (Number(stG.rural) || 0)    + (Number(leg.rural) || 0);

    // Weighted shift matching simulate_polling() category weights (race 0.35, edu 0.25, geo 0.20, inc 0.10)
    var geoShift  = d.urbanW * (dUrban * 0.25 + stUrban * 0.65)
                  + d.suburbW * (dSuburb * 0.35 + stSuburb * 0.65)
                  + d.ruralW * (dRural * 0.25 + stRural * 0.65);

    var raceShift = d.hispPct  * ((dHisp + (Number(stR.hispanic) || 0)) * 0.45)
                  + d.blackPct * ((dBlack + (Number(stR.black) || 0)) * 0.45)
                  + d.whitePct * ((dWhite + (Number(stR.white) || 0)) * 0.35);

    var eduShift  = d.collegeW * ((dCollege + (Number(stE.college) || 0)) * 0.25)
                  + d.nonCollW * ((dNonColl + (Number(stE.noncollege) || 0)) * 0.25);

    var incShift  = d.lowIncW  * ((dLowInc + (Number(stI.low) || 0)) * 0.15)
                  + d.highIncW * ((dHighInc + (Number(stI.high) || 0)) * 0.15);

    // Log-odds edge compression & deterministic FIPS micro-texture
    var edgeDamp = Math.max(0.25, Math.pow((baseDem * (100 - baseDem)) / 2500, 0.70));
    var fNum = parseInt(String(fips).replace(/\D/g, '').slice(-5), 10) || 1001;
    var hash = Math.sin(fNum * 12.9898) * 43758.5453;
    var unit = (hash - Math.floor(hash)) * 2 - 1;
    var localTexture = (fips === '00000') ? 0 : (unit * 0.55 * edgeDamp);

    return baseDem + ((geoShift + raceShift + eduShift + incShift) * edgeDamp) + localTexture;
  }

  function buildCountyDataForState(q, cData, stCode, stateNowMargin, stateBaseMargin) {
    var pref = stateFips[stCode];
    var out = {};
    if (!pref || !cData) return out;

    var nat = (q && q.nat_support) || {};
    var stSup = (q && q.state_dem_support && q.state_dem_support[stCode]) || {};
    var stLegacyGeo = (q && q.state_demo_buffs && q.state_demo_buffs[stCode]) || {};

    var targetDem = 50 + (stateNowMargin / 2);
    var target2020Dem = 50 + (get2020StateMargin(stCode) / 2);
    var weightedSum = 0;
    var baseWeightedSum = 0;
    var totalWeight = 0;
    var temp = [];

    var stateKeys = Object.keys(cData).filter(function(fips) {
      return String(fips).replace(/^.*US/i, '').padStart(5, '0').slice(0, 2) === pref;
    });
    var countyCount = Math.max(1, stateKeys.length);
    var rawWeightSum = stateKeys.reduce(function(acc, fips) {
      return acc + (Number(cData[fips].at(2)) || 1);
    }, 0);
    var meanW = (rawWeightSum / countyCount) || 1;

    stateKeys.forEach(function(fips) {
      var cleanFips = String(fips).replace(/^.*US/i, '').padStart(5, '0');
      var entry = cData[fips];
      var base20Dem = Number(entry.at(1));
      var weight = Number(entry.at(2)) || meanW;

      var rawDem = calcCountyRawDem(cleanFips, base20Dem, nat, stSup, stLegacyGeo, weight / meanW);
      var raw2020Dem = calcCountyRawDem(
        '00000',
        base20Dem,
        { geo: { urban: 65 + bernie2020Config.urban, suburban: 50 + bernie2020Config.suburban, rural: 33 + bernie2020Config.rural } },
        {},
        {},
        weight / meanW
      );

      temp.push({ fips: cleanFips, name: entry.at(0), baseDem: base20Dem, rawDem: rawDem, raw2020Dem: raw2020Dem, weight: weight, dStr: entry.at(3) });
      weightedSum += rawDem * weight;
      baseWeightedSum += raw2020Dem * weight;
      totalWeight += weight;
    });

    if (!temp.length || !totalWeight) return out;
        var baseStateDem = 0;
    temp.forEach(function(c) { baseStateDem += c.baseDem * c.weight; });
    baseStateDem /= totalWeight;

    var predDelta = (weightedSum / totalWeight) - baseStateDem;
    var actualDelta = targetDem - baseStateDem;
    var scale = (Math.abs(predDelta) > 0.25 && (predDelta * actualDelta) > 0)
      ? Math.max(0.35, Math.min(1.65, actualDelta / predDelta))
      : 1.0;

    var scaledSum = 0;
    temp.forEach(function(c) {
      c.scaledDem = c.baseDem + ((c.rawDem - c.baseDem) * scale);
      scaledSum += c.scaledDem * c.weight;
    });
    var residualAdjust = targetDem - (scaledSum / totalWeight);
    var adjust2020 = target2020Dem - (baseWeightedSum / totalWeight);

    temp.forEach(function(c) {
      var dem = +(Math.max(1, Math.min(99, c.scaledDem + residualAdjust))).toFixed(2);

      var margin = +(dem - (100 - dem)).toFixed(2);
      var b20Dem = Math.max(1, Math.min(99, c.raw2020Dem + adjust2020));
      var cBaseMargin = +(b20Dem - (100 - b20Dem)).toFixed(2);
      var shift = +(margin - cBaseMargin).toFixed(2);

      out[c.fips] = {
        fips: c.fips,
        name: c.name,
        dem: dem,
        rep: +(100 - dem).toFixed(2),
        margin: margin,
        baseMargin: cBaseMargin,
        shift: shift,
        flipped: (margin >= 0 && cBaseMargin < 0) || (margin < 0 && cBaseMargin >= 0),
        dStr: c.dStr
      };
    });

    return out;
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
var defaultBaseline = (mode === 'pres') ? '2020' : 'prev';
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
var noise = (Math.random() - 0.5) * 2.4;
var trueDem = Math.max(2, Math.min(98, Number(p.dem) + buff + noise));
var trueMargin = +(trueDem - (100 - trueDem)).toFixed(2);
var earlySkew = (['PA','MI','WI','OH'].indexOf(code) !== -1) ? -5.8 : (['AZ','FL','NC','GA','VA'].indexOf(code) !== -1 ? 4.0 : 0);
var prevMargin = get2020StateMargin(code);
if (defaultBaseline === 'prev') {
if (mode === 'midterm' && prevSenateBase[code] !== undefined) prevMargin = Number(prevSenateBase[code]);
else if (mode === 'gov' && prevGovBase[code] !== undefined) prevMargin = Number(prevGovBase[code]);
}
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
prevMargin: prevMargin,
earlySkew: earlySkew,
reporting: 0,
curMargin: 0,
shift: 0,
flipped: false,
called: null,
demCand: (cands.dem && cands.dem !== 'Generic Democrat') ? cands.dem : 'Democrat',
repCand: (cands.rep && cands.rep !== 'Generic Republican') ? cands.rep : 'Republican'
};
});
return {
mode: mode,
year: yr,
mins: 0,
running: false,
started: false,
mapMode: 'results',
geoLevel: 'state',
shiftStyle: 'arrows',
baseline: defaultBaseline,
palette: 'nyt',
wikiGranular: true,
zoomedState: null,
states: statesObj,
log: [{ time: '7:00 PM ET', text: 'Polls are beginning to close on the East Coast. Click "Start Election Night" to begin live coverage.', type: 'info' }],
raceCalled: null,
demCand: mode === 'pres' ? (presCands.dem || 'Democrat') : 'Democrats',
repCand: mode === 'pres' ? (presCands.rep || 'Republican') : 'Republicans',
baseDemSeats: (mode === 'midterm') ? (yr >= 2023 ? 28 : 36) : 0,
baseRepSeats: (mode === 'midterm') ? (yr >= 2023 ? 39 : 30) : 0
};
}
function recomputeAllStateShifts() {
if (!enState) return;
Object.keys(enState.states).forEach(function(c) {
var s = enState.states[c];
s.prevMargin = getSafeBaseline(c, enState.mode);
if (s.reporting > 0) {
s.shift = +(s.curMargin - s.prevMargin).toFixed(2);
}
if (s.called) {
s.flipped = (s.called === 'DEM' && s.prevMargin < 0) || (s.called === 'REP' && s.prevMargin >= 0);
}
});
}
function advanceMinutes(stepMins) {
if (!enState) return;
var prevMins = enState.mins;
enState.mins = Math.min(480, enState.mins + stepMins);
var newlyCalled = [];
var newlyClosed = [];
Object.keys(enState.states).forEach(function(code) {
var st = enState.states[code];
if (enState.mins < st.closeMin) return;
if (prevMins < st.closeMin || (prevMins === 0 && st.closeMin === 0 && st.reporting === 0)) {
newlyClosed.push(st.name);
}
var minsOpen = enState.mins - st.closeMin;
var targetRep = Math.min(100, Math.round(4 + (minsOpen / 210) * 96));
if (targetRep > st.reporting) st.reporting = targetRep;
var remFrac = (100 - st.reporting) / 100;
st.curMargin = +(st.trueMargin + (st.earlySkew * remFrac)).toFixed(2);
st.shift = +(st.curMargin - st.prevMargin).toFixed(2);
if (!st.called) {
var absTrue = Math.abs(st.trueMargin);
var absCur = Math.abs(st.curMargin);
var sameSide = Math.sign(st.curMargin) === Math.sign(st.trueMargin);
var isBlowoutAtClose = (minsOpen <= 2 && absTrue >= 22);
var isSafeEnough = (st.reporting >= 55 && sameSide && absCur > (remFrac * 24));
var isFinalCount = (st.reporting >= 99);
if (isBlowoutAtClose || isSafeEnough || isFinalCount) {
st.called = st.trueMargin >= 0 ? 'DEM' : 'REP';
st.flipped = (st.called === 'DEM' && st.prevMargin < 0) || (st.called === 'REP' && st.prevMargin >= 0);
newlyCalled.push(st);
}
}
});
var timeStr = formatTime(enState.mins);
if (newlyClosed.length > 0) {
enState.log.unshift({ time: timeStr, text: 'Polls close in ' + newlyClosed.join(', ') + '.', type: 'info' });
}
if (newlyCalled.length > 0) {
if (enState.mode === 'gov') {
newlyCalled.forEach(function(s) {
var winnerName = s.called === 'DEM' ? s.demCand : s.repCand;
var flipTag = s.flipped ? ' (FLIP)' : '';
enState.log.unshift({ time: timeStr, text: 'PROJECTION: ' + winnerName + ' wins ' + s.name + ' Governor' + flipTag + '.', type: s.called });
});
} else {
var dCalls = newlyCalled.filter(function(s) { return s.called === 'DEM'; }).map(function(s) { return s.name + (s.flipped ? ' (FLIP)' : ''); });
var rCalls = newlyCalled.filter(function(s) { return s.called === 'REP'; }).map(function(s) { return s.name + (s.flipped ? ' (FLIP)' : ''); });
if (dCalls.length) enState.log.unshift({ time: timeStr, text: 'PROJECTION: ' + enState.demCand + ' wins ' + dCalls.join(', ') + '.', type: 'DEM' });
if (rCalls.length) enState.log.unshift({ time: timeStr, text: 'PROJECTION: ' + enState.repCand + ' wins ' + rCalls.join(', ') + '.', type: 'REP' });
}
}
checkOverallCall(timeStr);
if (enState.log.length > 45) enState.log.length = 45;
}
function checkOverallCall(timeStr) {
var totals = getTotals();
var totalRaces = Object.keys(enState.states).length;
if (!enState.raceCalled) {
if (enState.mode === 'gov') {
if (totals.demCalled + totals.repCalled >= totalRaces) {
enState.raceCalled = totals.demCalled >= totals.repCalled ? 'DEM' : 'REP';
enState.log.unshift({ time: timeStr || formatTime(enState.mins), text: 'FINAL CALL: All ' + enState.year + ' gubernatorial races have been projected.', type: enState.raceCalled });
}
} else {
var target = enState.mode === 'pres' ? 270 : 51;
if (totals.demCalled >= target) {
enState.raceCalled = 'DEM';
enState.log.unshift({ time: timeStr || formatTime(enState.mins), text: 'BREAKING CALL: ' + enState.demCand.toUpperCase() + ' WINS ' + (enState.mode === 'pres' ? 'THE PRESIDENCY!' : 'SENATE MAJORITY!'), type: 'DEM' });
} else if (totals.repCalled >= target) {
enState.raceCalled = 'REP';
enState.log.unshift({ time: timeStr || formatTime(enState.mins), text: 'BREAKING CALL: ' + enState.repCand.toUpperCase() + ' WINS ' + (enState.mode === 'pres' ? 'THE PRESIDENCY!' : 'SENATE MAJORITY!'), type: 'REP' });
}
}
}
}
function getTotals() {
var demCalled = enState.baseDemSeats;
var repCalled = enState.baseRepSeats;
var demProj = enState.baseDemSeats;
var repProj = enState.baseRepSeats;
var weightedMarginSum = 0;
var totalWeight = 0;
Object.keys(enState.states).forEach(function(code) {
var st = enState.states[code];
var val = enState.mode === 'pres' ? st.ev : 1;
if (st.called === 'DEM') demCalled += val;
else if (st.called === 'REP') repCalled += val;
var estMargin = st.reporting > 0 ? st.curMargin : st.trueMargin;
if (estMargin >= 0) demProj += val;
else repProj += val;
weightedMarginSum += estMargin * val;
totalWeight += val;
});
var target = enState.mode === 'pres' ? 270 : 51;
var leadOverTarget = demProj - target;
var effectiveMargin = enState.mode === 'pres'
? (leadOverTarget * 0.28)
: (leadOverTarget * 2.2);
if (totalWeight > 0 && Math.abs(leadOverTarget) <= 1) {
effectiveMargin += (weightedMarginSum / totalWeight) * 0.25;
}
return {
demCalled: demCalled,
repCalled: repCalled,
demProj: demProj,
repProj: repProj,
effectiveMargin: +(effectiveMargin).toFixed(1)
};
}
function loadMapSvgText(callback) {
if (cachedSvgText) { callback(cachedSvgText); return; }
var tryUrl = function(idx) {
if (idx >= svgUrls.length) return;
fetch(svgUrls[idx])
.then(function(r) { if (!r.ok) throw new Error(r.status); return r.text(); })
.then(function(txt) { cachedSvgText = txt; callback(txt); })
.catch(function() { tryUrl(idx + 1); });
};
tryUrl(0);
}
function loadCountyJson(callback) {
if (cachedCountyData) { callback(cachedCountyData); return; }
fetch('counties.json')
.then(function(r) { if (!r.ok) throw new Error(r.status); return r.json(); })
.then(function(d) { cachedCountyData = d; callback(d); })
.catch(function() { callback(null); });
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
function positionFixedTooltip(tip, e) {
tip.style.display = 'block';
var tipW = 240;
var tipH = tip.offsetHeight || 200;
var x = e.clientX + 14;
var y = e.clientY + 14;
if (x + tipW > window.innerWidth - 12) {
x = Math.max(12, e.clientX - tipW - 14);
}
if (y + tipH > window.innerHeight - 12) {
y = Math.max(12, e.clientY - tipH - 12);
}
tip.style.left = x + 'px';
tip.style.top = y + 'px';
}
function renderStateTooltip(tip, st, e) {
tip.textContent = '';
var titleDiv = document.createElement('div');
titleDiv.style.cssText = 'font-weight:700;font-size:13.5px;display:flex;justify-content:space-between;align-items:baseline;';
var nameSpan = document.createElement('span');
nameSpan.textContent = st.name;
titleDiv.appendChild(nameSpan);
if (enState.mode === 'pres') {
var evSpan = document.createElement('span');
evSpan.style.cssText = 'font-size:11.5px;color:rgb(85,85,85);font-weight:600;';
evSpan.textContent = st.ev + ' EV';
titleDiv.appendChild(evSpan);
}
tip.appendChild(titleDiv);
var subDiv = document.createElement('div');
subDiv.style.cssText = 'font-size:11px;color:rgb(85,85,85);margin-bottom:6px;padding-bottom:4px;border-bottom:1px solid rgb(229,231,235);';
var statusText = st.reporting === 0
? 'Polls close at ' + formatTime(st.closeMin)
: (st.called ? ('CALLED · ' + st.reporting + '% in') : ('Est. ' + st.reporting + '% reporting'));
subDiv.textContent = statusText;
tip.appendChild(subDiv);
var stEstMargin = st.reporting > 0 ? st.curMargin : st.trueMargin;
var rating = getNeedleRatingFromMargin(stEstMargin, st.called, 'Dem.', 'Rep.');
var needleBox = document.createElement('div');
needleBox.style.cssText = 'background:rgb(250,249,246);border:1px solid rgb(229,231,235);padding:5px 6px;margin-bottom:6px;text-align:center;';
needleBox.appendChild(buildNytNeedleSvg(stEstMargin, st.called, 145, true));
var pBadge = document.createElement('div');
pBadge.style.cssText = 'display:inline-block;font-size:11px;font-weight:700;padding:2px 7px;border-radius:2px;margin-top:2px;color:' + rating.color + ';background:' + rating.bg + ';';
if (st.called === 'DEM') {
pBadge.textContent = '✓ ' + st.demCand + ' (' + formatMargin(st.curMargin) + ')';
} else if (st.called === 'REP') {
pBadge.textContent = '✓ ' + st.repCand + ' (' + formatMargin(st.curMargin) + ')';
} else {
pBadge.textContent = rating.text + ' · Est. ' + formatMargin(stEstMargin);
}
needleBox.appendChild(pBadge);
tip.appendChild(needleBox);
if (st.reporting > 0) {
var dPct = +(50 + st.curMargin / 2).toFixed(1);
var rPct = +(100 - dPct).toFixed(1);
var dLine = document.createElement('div');
dLine.style.cssText = 'display:flex;justify-content:space-between;font-size:12px;';
var dSpan = document.createElement('strong');
dSpan.style.color = 'rgb(19, 80, 135)';
dSpan.textContent = (st.called === 'DEM' ? '✓ ' : '') + st.demCand;
var dVal = document.createElement('span');
dVal.style.fontWeight = '700';
dVal.textContent = dPct + '%';
dLine.appendChild(dSpan);
dLine.appendChild(dVal);
tip.appendChild(dLine);
var rLine = document.createElement('div');
rLine.style.cssText = 'display:flex;justify-content:space-between;font-size:12px;margin-top:2px;';
var rSpan = document.createElement('strong');
rSpan.style.color = 'rgb(153, 27, 27)';
rSpan.textContent = (st.called === 'REP' ? '✓ ' : '') + st.repCand;
var rVal = document.createElement('span');
rVal.style.fontWeight = '700';
rVal.textContent = rPct + '%';
rLine.appendChild(rSpan);
rLine.appendChild(rVal);
tip.appendChild(rLine);
if (enState.mapMode === 'shifts') {
var baseLbl = enState.baseline === 'prev' ? 'Last Race' : '2020';
var sLine = document.createElement('div');
sLine.style.cssText = 'margin-top:5px;padding-top:4px;border-top:1px solid rgb(221,221,221);font-size:11.5px;font-weight:700;display:flex;justify-content:space-between;';
sLine.style.color = st.shift >= 0 ? 'rgb(19, 80, 135)' : 'rgb(153, 27, 27)';
var sLbl = document.createElement('span');
sLbl.textContent = 'Shift vs. ' + baseLbl + ':';
var sVal = document.createElement('span');
sVal.textContent = (st.shift >= 0 ? '↖ D+' : '↗ R+') + Math.abs(st.shift).toFixed(1);
sLine.appendChild(sLbl);
sLine.appendChild(sVal);
tip.appendChild(sLine);
} else if (enState.mapMode === 'flips' && st.flipped) {
var fLine = document.createElement('div');
fLine.style.cssText = 'margin-top:5px;padding-top:4px;border-top:1px solid rgb(221,221,221);font-size:11px;font-weight:700;color:' + (st.called === 'DEM' ? 'rgb(19, 80, 135)' : 'rgb(153, 27, 27)') + ';';
fLine.textContent = 'FLIPPED FROM ' + (enState.baseline === 'prev' ? 'LAST RACE' : '2020');
tip.appendChild(fLine);
}
}
var hint = document.createElement('div');
hint.style.cssText = 'font-size:10px;color:rgb(119,119,119);margin-top:5px;border-top:1px solid rgb(243,244,246);padding-top:3px;';
hint.textContent = 'Click state to zoom into counties';
tip.appendChild(hint);
positionFixedTooltip(tip, e);
}
function renderMapLegend(container) {
var leg = document.createElement('div');
leg.style.cssText = 'display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:10px;padding:7px 8px 2px 8px;margin-top:6px;border-top:1px solid rgb(229,231,235);font-family:-apple-system,sans-serif;font-size:11px;color:rgb(55,65,81);';
var addSwatch = function(bgCss, label) {
var item = document.createElement('span');
item.style.cssText = 'display:inline-flex;align-items:center;gap:4px;';
var box = document.createElement('span');
box.style.cssText = 'display:inline-block;width:11px;height:11px;border:1px solid rgba(0,0,0,0.28);background:' + bgCss + ';';
var txt = document.createElement('span');
txt.textContent = label;
item.appendChild(box);
item.appendChild(txt);
leg.appendChild(item);
};
if (enState.mapMode === 'shifts') {
if (enState.shiftStyle === 'arrows') {
var demKey = document.createElement('span');
demKey.style.cssText = 'font-weight:700;color:' + colorForMargin(20) + ';';
demKey.textContent = '↖ More Dem.';
var repKey = document.createElement('span');
repKey.style.cssText = 'font-weight:700;color:' + colorForMargin(-20) + ';';
repKey.textContent = '↗ More Rep.';
var boldSub = document.createElement('strong');
boldSub.style.color = 'rgb(18,18,18)';
boldSub.textContent = 'Shift from ' + (enState.baseline === 'prev' ? 'Last Race' : '2020');
var note = document.createElement('span');
note.style.color = 'rgb(107, 114, 128)';
note.textContent = '· Arrow length shows shift size';
leg.appendChild(demKey);
leg.appendChild(repKey);
leg.appendChild(boldSub);
leg.appendChild(note);
} else {
var palS = palettes[enState.palette] || palettes.nyt;
var dLblS = document.createElement('strong');
dLblS.textContent = 'Dem Shift: ';
leg.appendChild(dLblS);
palS.dem.slice().reverse().forEach(function(c) {
var sw = document.createElement('span');
sw.style.cssText = 'display:inline-block;width:11px;height:11px;border:1px solid rgba(0,0,0,0.28);background:' + c + ';';
leg.appendChild(sw);
});
var sepS = document.createElement('span');
sepS.textContent = ' | ';
leg.appendChild(sepS);
var rLblS = document.createElement('strong');
rLblS.textContent = 'Rep Shift: ';
leg.appendChild(rLblS);
palS.rep.slice().reverse().forEach(function(c) {
var sw = document.createElement('span');
sw.style.cssText = 'display:inline-block;width:11px;height:11px;border:1px solid rgba(0,0,0,0.28);background:' + c + ';';
leg.appendChild(sw);
});
var bandS = document.createElement('span');
bandS.style.color = 'rgb(107, 114, 128)';
bandS.textContent = '(10+ / 5–10 / 2–5 / <2 pts)';
leg.appendChild(bandS);
}
} else if (enState.mapMode === 'flips') {
addSwatch(colorForMargin(20), 'Dem. Flip');
addSwatch('rgb(219, 234, 254)', 'Dem. Hold');
addSwatch(colorForMargin(-20), 'Rep. Flip');
addSwatch('rgb(254, 226, 226)', 'Rep. Hold');
} else {
var pal = palettes[enState.palette] || palettes.nyt;
var dLbl = document.createElement('strong');
dLbl.textContent = 'D: ';
leg.appendChild(dLbl);
var dSwatches = (enState.palette === 'wiki' && enState.wikiGranular) ? pal.dem8.slice().reverse() : pal.dem.slice().reverse();
dSwatches.forEach(function(c) {
var sw = document.createElement('span');
sw.style.cssText = 'display:inline-block;width:11px;height:11px;border:1px solid rgba(0,0,0,0.28);background:' + c + ';';
leg.appendChild(sw);
});
var sep = document.createElement('span');
sep.textContent = ' | ';
sep.style.opacity = '0.5';
leg.appendChild(sep);
   var rLbl = document.createElement('strong');
      rLbl.textContent = 'R: ';
      leg.appendChild(rLbl);
      var rSwatches = (enState.palette === 'wiki' && enState.wikiGranular) ? pal.rep8.slice().reverse() : pal.rep.slice().reverse();
      rSwatches.forEach(function(c) {
        var sw = document.createElement('span');
        sw.style.cssText = 'display:inline-block;width:11px;height:11px;border:1px solid rgba(0,0,0,0.28);background:' + c + ';';
        leg.appendChild(sw);
      });

      var bandText = document.createElement('span');
      bandText.style.color = 'rgb(107, 114, 128)';
      bandText.textContent = (enState.palette === 'wiki' && enState.wikiGranular)
        ? '(40+ / 30 / 20 / 15 / 10 / 5 / 2 / <2) · Striped = Leading'
        : '(15+ / 5–15 / 1–5 / <1) · Striped = Leading';
      leg.appendChild(bandText);
    }

    container.appendChild(leg);
  }


  function renderCountyMapView(centerPanel, q, tip, targetStateCode) {
    if (!enState.baseline) enState.baseline = '2020';
    if (!enState.shiftStyle) enState.shiftStyle = 'arrows';

    if (targetStateCode && enState.states[targetStateCode]) {
      var zSt = enState.states[targetStateCode];
      var zBar = document.createElement('div');
      zBar.style.cssText = 'display:flex;justify-content:space-between;align-items:center;padding-bottom:8px;margin-bottom:8px;border-bottom:1px solid rgb(221,221,221);font-family:-apple-system,sans-serif;';
      var backBtn = document.createElement('button');
      backBtn.type = 'button';
      backBtn.textContent = '← Back to U.S. Map';
      backBtn.style.cssText = 'background:rgb(18,18,18);color:rgb(255,255,255);border:none;padding:5px 11px;font-size:12px;font-weight:700;cursor:pointer;border-radius:2px;';
      backBtn.onclick = function() { enState.zoomedState = null; renderModal(); };
      var zTitle = document.createElement('strong');
      zTitle.style.fontSize = '14px';
      zTitle.textContent = zSt.name + ' County Returns · ' + zSt.reporting + '% Reporting';
      zBar.appendChild(backBtn);
      zBar.appendChild(zTitle);
      centerPanel.appendChild(zBar);
    }

    loadCountyJson(function(cData) {
      if (!cData) return;
      var targetPref = targetStateCode ? stateFips[targetStateCode] : null;
      var ns = 'http://' + 'www.' + 'w3.org/2000/svg';
      var cSvg = document.createElementNS(ns, 'svg');
      cSvg.style.cssText = 'width:100%;max-height:540px;height:auto;display:block;margin:0 auto;';
      var g = document.createElementNS(ns, 'g');
      var arrowG = document.createElementNS(ns, 'g');
      arrowG.setAttribute('pointer-events', 'none');

      var stateCountyCache = {};
      Object.keys(enState.states).forEach(function(code) {
        if (targetStateCode && code !== targetStateCode) return;
        var st = enState.states[code];
        var estMargin = st.reporting > 0 ? st.curMargin : st.trueMargin;
        stateCountyCache[stateFips[code]] = {
          code: code,
          st: st,
          counties: buildCountyDataForState(q, cData, code, estMargin, st.prevMargin)
        };
      });

      Object.keys(cData).forEach(function(fips) {
        var pref = fips.slice(0, 2);
        if (targetPref && pref !== targetPref) return;
        var entry = cData[fips];
        var dStr = entry[3];
        if (!dStr) return;

        var bundle = stateCountyCache[pref];
        var stObj = bundle ? bundle.st : null;
        var c = bundle && bundle.counties ? bundle.counties[fips] : null;
        var isActiveRace = Boolean(stObj);
        var isReporting = isActiveRace && stObj.reporting > 0;

        var col = isActiveRace ? 'rgb(229, 231, 235)' : 'rgb(245, 246, 248)';
        if (isReporting && c) {
          if (enState.mapMode === 'shifts') {
            col = enState.shiftStyle === 'arrows' ? 'rgb(233, 235, 238)' : colorForShift(c.shift);
          } else if (enState.mapMode === 'flips') {
            if (c.flipped) col = c.margin >= 0 ? colorForMargin(20) : colorForMargin(-20);
            else col = c.margin >= 0 ? 'rgb(219, 234, 254)' : 'rgb(254, 226, 226)';
          } else {
            col = colorForMargin(c.margin);
          }
        }

        var p = document.createElementNS(ns, 'path');
        p.setAttribute('d', dStr);
        p.setAttribute('data-fips', fips);
        var strokeW = targetPref ? '0.65px' : '0.24px';
        p.style.cssText = 'fill:' + col + ';stroke:rgb(255,255,255);stroke-width:' + strokeW + ';cursor:' + (isActiveRace ? 'pointer' : 'default') + ';';

        if (isActiveRace && c) {
          p.onclick = function() {
            if (!targetPref && bundle.code) {
              tip.style.display = 'none';
              enState.zoomedState = bundle.code;
              renderModal();
            }
          };
          p.onpointerenter = function(e) {
            tip.textContent = '';
            var t1 = document.createElement('div');
            t1.style.cssText = 'font-weight:700;font-size:13px;margin-bottom:2px;';
            t1.textContent = c.name + ', ' + bundle.code;
            tip.appendChild(t1);

            var t2 = document.createElement('div');
            t2.style.fontSize = '11.5px';
            if (!isReporting) {
t2.textContent = 'Polls close at ' + formatTime(stObj.closeMin);
} else {
var dPct = +(50 + c.margin / 2).toFixed(1);
var rPct = +(100 - dPct).toFixed(1);
t2.textContent = 'Est. Margin: ' + formatMargin(c.margin) + ' (' + dPct + '%–' + rPct + '%)';
}
tip.appendChild(t2);
if (isReporting && enState.mapMode === 'shifts') {
var baseLbl = enState.baseline === 'prev' ? 'Last Race' : '2020';
var arrowChar = c.shift > 0.05 ? '↖ ' : (c.shift < -0.05 ? '↗ ' : '');
var t3 = document.createElement('div');
t3.style.cssText = 'margin-top:4px;padding-top:4px;border-top:1px solid rgb(221,221,221);font-weight:700;font-size:11.5px;color:' + (c.shift >= 0 ? colorForMargin(20) : colorForMargin(-20)) + ';';
t3.textContent = 'Shift vs. ' + baseLbl + ': ' + arrowChar + formatMargin(c.shift) + (c.flipped ? ' (FLIP)' : '');
tip.appendChild(t3);
}
if (!targetPref) {
var t4 = document.createElement('div');
t4.style.cssText = 'font-size:10px;color:rgb(119,119,119);margin-top:4px;';
t4.textContent = 'Click to zoom into ' + stObj.name;
tip.appendChild(t4);
}
positionFixedTooltip(tip, e);
};
p.onpointermove = p.onpointerenter;
p.onpointerleave = function() { tip.style.display = 'none'; };
}
g.appendChild(p);
});
cSvg.appendChild(g);
centerPanel.appendChild(cSvg);
var bb = g.getBBox();
if (bb && bb.width > 0) {
if (targetPref) {
var pad = Math.max(bb.width, bb.height) * 0.06;
cSvg.setAttribute('viewBox', (bb.x - pad) + ' ' + (bb.y - pad) + ' ' + (bb.width + pad * 2) + ' ' + (bb.height + pad * 2));
} else {
cSvg.setAttribute('viewBox', '0 0 959 593');
}
if (enState.mapMode === 'shifts' && enState.shiftStyle === 'arrows') {
var baseScale = targetPref ? Math.max(bb.width, bb.height) : 100;
g.querySelectorAll('path').forEach(function(cp) {
var fips = cp.getAttribute('data-fips');
var pref = fips.slice(0, 2);
var bundle = stateCountyCache[pref];
if (!bundle || bundle.st.reporting === 0) return;
var c = bundle.counties[fips];
if (!c || Math.abs(c.shift) < 0.25) return;
var cb = cp.getBBox();
if (!cb || cb.width === 0) return;
var isDem = c.shift >= 0;
var mag = Math.min(18, Math.abs(c.shift));
var len = targetPref
? baseScale * (0.026 + Math.pow(mag, 0.88) * 0.0072)
: (4.5 + Math.pow(mag, 0.88) * 1.45);
var shaftThick = targetPref
? Math.max(baseScale * 0.0042, len * 0.095)
: 0.95;
var strokeW = targetPref ? (baseScale * 0.0016) : 0.25;
var angleDeg = isDem ? -145 : -35;
var fillCol = colorForShift(isDem ? Math.max(5, mag) : -Math.max(5, mag));
var cx = cb.x + cb.width * 0.5;
var cy = cb.y + cb.height * 0.5;
arrowG.appendChild(createSleekNytArrow(ns, cx, cy, len, shaftThick, angleDeg, fillCol, strokeW.toFixed(3)));
});
cSvg.appendChild(arrowG);
}
}
renderMapLegend(centerPanel);
});
}
function renderModal() {
if (!enState.baseline) enState.baseline = '2020';
if (!enState.shiftStyle) enState.shiftStyle = 'arrows';
if (!enState.geoLevel) enState.geoLevel = 'state';
var q = getQ();
var modal = document.getElementById('nyt-election-night-modal');
if (!modal) {
modal = document.createElement('div');
modal.id = 'nyt-election-night-modal';
document.body.appendChild(modal);
}
modal.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,0.82);display:flex;align-items:center;justify-content:center;padding:8px;';
var tip = modal.querySelector('.en-fixed-tooltip');
if (!tip) {
tip = document.createElement('div');
tip.className = 'en-fixed-tooltip';
modal.appendChild(tip);
}
tip.style.cssText = 'display:none;position:fixed;z-index:10050;background:rgb(255,255,255);color:rgb(18,18,18);border:1.5px solid rgb(18,18,18);padding:8px 10px;font:12px/1.4 -apple-system,sans-serif;pointer-events:none;box-shadow:0 6px 18px rgba(0,0,0,0.28);width:245px;';
var sheet = modal.querySelector('.en-sheet');
if (!sheet) {
sheet = document.createElement('div');
sheet.className = 'en-sheet';
modal.appendChild(sheet);
}
sheet.style.cssText = 'position:relative;width:min(1360px,96vw);height:95vh;overflow-y:auto;overflow-x:hidden;box-sizing:border-box;background:rgb(255,255,255);color:rgb(18,18,18);border:2px solid rgb(18,18,18);padding:14px 18px;font-family:Georgia,"Times New Roman",serif;box-shadow:0 18px 54px rgba(0,0,0,0.65);';
sheet.textContent = '';
var totals = getTotals();
var totalRaces = Object.keys(enState.states).length;
var target = enState.mode === 'pres' ? 270 : enState.mode === 'midterm' ? 51 : totalRaces;
var topBar = document.createElement('div');
topBar.style.cssText = 'display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;border-bottom:1.5px solid rgb(18,18,18);padding-bottom:10px;margin-bottom:14px;font-family:-apple-system,sans-serif;';
var leftStatus = document.createElement('div');
leftStatus.style.cssText = 'display:flex;align-items:center;gap:10px;flex-wrap:wrap;';
var livePill = document.createElement('span');
livePill.style.cssText = 'background:rgb(194,45,45);color:rgb(255,255,255);font-weight:700;font-size:11px;padding:3px 8px;border-radius:2px;letter-spacing:0.06em;';
livePill.textContent = 'ELECTION NIGHT LIVE';
var clockText = document.createElement('strong');
clockText.style.cssText = 'font-size:14.5px;';
clockText.textContent = formatTime(enState.mins) + ' · November ' + enState.year;
leftStatus.appendChild(livePill);
leftStatus.appendChild(clockText);
if (enState.mapMode !== 'flips') {
var palSelect = document.createElement('select');
palSelect.style.cssText = 'background:rgb(255,255,255);color:rgb(18,18,18);border:1px solid rgb(180,180,180);padding:4px 8px;font-size:12px;border-radius:2px;cursor:pointer;';
Object.keys(palettes).forEach(function(k) {
var opt = document.createElement('option');
opt.value = k;
opt.textContent = 'Colors: ' + palettes[k].name;
palSelect.appendChild(opt);
});
palSelect.value = enState.palette;
palSelect.onchange = function() {
enState.palette = palSelect.value;
renderModal();
};
leftStatus.appendChild(palSelect);
if (enState.palette === 'wiki') {
var wikiBtn = document.createElement('button');
wikiBtn.type = 'button';
wikiBtn.textContent = enState.wikiGranular ? 'Wiki: 8 Bands' : 'Wiki: 4 Bands';
wikiBtn.style.cssText = 'background:rgb(255,255,255);color:rgb(18,18,18);border:1px solid rgb(180,180,180);padding:4px 8px;font-size:12px;border-radius:2px;cursor:pointer;';
wikiBtn.onclick = function() {
enState.wikiGranular = !enState.wikiGranular;
renderModal();
};
leftStatus.appendChild(wikiBtn);
}
}
topBar.appendChild(leftStatus);
var btnGroup = document.createElement('div');
btnGroup.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;align-items:center;';
var startPauseBtn = document.createElement('button');
startPauseBtn.type = 'button';
if (!enState.started) {
startPauseBtn.textContent = '▶ Start Election Night';
startPauseBtn.style.cssText = 'background:rgb(194,45,45);color:rgb(255,255,255);border:none;padding:6px 14px;font-weight:700;cursor:pointer;border-radius:2px;font-size:13px;';
startPauseBtn.onclick = function() { startClock(); };
} else if (enState.running) {
startPauseBtn.textContent = '⏸ Pause';
startPauseBtn.style.cssText = 'background:rgb(18,18,18);color:rgb(255,255,255);border:none;padding:6px 12px;font-weight:700;cursor:pointer;border-radius:2px;';
startPauseBtn.onclick = function() { stopClock(); renderModal(); };
} else {
startPauseBtn.textContent = '▶ Resume (1m/s)';
startPauseBtn.style.cssText = 'background:rgb(19,80,135);color:rgb(255,255,255);border:none;padding:6px 12px;font-weight:700;cursor:pointer;border-radius:2px;';
startPauseBtn.onclick = function() { startClock(); };
}
btnGroup.appendChild(startPauseBtn);
var plus15Btn = document.createElement('button');
plus15Btn.type = 'button';
plus15Btn.textContent = '+15 Mins';
plus15Btn.style.cssText = 'background:rgb(255,255,255);color:rgb(18,18,18);border:1px solid rgb(18,18,18);padding:6px 10px;font-weight:600;cursor:pointer;border-radius:2px;';
plus15Btn.onclick = function() { enState.started = true; advanceMinutes(15); renderModal(); };
btnGroup.appendChild(plus15Btn);
var plus1HrBtn = document.createElement('button');
plus1HrBtn.type = 'button';
plus1HrBtn.textContent = '+1 Hour';
plus1HrBtn.style.cssText = 'background:rgb(255,255,255);color:rgb(18,18,18);border:1px solid rgb(18,18,18);padding:6px 10px;font-weight:600;cursor:pointer;border-radius:2px;';
plus1HrBtn.onclick = function() { enState.started = true; advanceMinutes(60); renderModal(); };
btnGroup.appendChild(plus1HrBtn);
var skipBtn = document.createElement('button');
skipBtn.type = 'button';
skipBtn.textContent = 'Skip to Final Results ⏭';
skipBtn.style.cssText = 'background:rgb(243,244,246);color:rgb(18,18,18);border:1px solid rgb(136,136,136);padding:6px 12px;font-weight:600;cursor:pointer;border-radius:2px;';
skipBtn.onclick = function() {
stopClock();
enState.started = true;
enState.mins = 360;
Object.keys(enState.states).forEach(function(c) {
var s = enState.states[c];
s.reporting = 100;
s.curMargin = s.trueMargin;
s.shift = +(s.curMargin - s.prevMargin).toFixed(2);
s.called = s.trueMargin >= 0 ? 'DEM' : 'REP';
s.flipped = (s.called === 'DEM' && s.prevMargin < 0) || (s.called === 'REP' && s.prevMargin >= 0);
});
checkOverallCall('1:00 AM ET');
renderModal();
};
btnGroup.appendChild(skipBtn);
if (enState.raceCalled) {
var doneBtn = document.createElement('button');
doneBtn.type = 'button';
doneBtn.textContent = 'Continue Game ✓';
doneBtn.style.cssText = 'background:rgb(21,128,61);color:rgb(255,255,255);border:none;padding:6px 14px;font-weight:700;cursor:pointer;border-radius:2px;';
doneBtn.onclick = function() {
stopClock();
var qObj = getQ();
if (qObj) {
qObj.last_election_winner = enState.raceCalled;
if (enState.mode === 'midterm') qObj.dem_senate_seats = totals.demCalled;
else if (enState.mode === 'pres') qObj.projected_dem_ev = totals.demCalled;
else if (enState.mode === 'gov') {
qObj.gov_winners = qObj.gov_winners || {};
Object.keys(enState.states).forEach(function(c) { qObj.gov_winners[c] = enState.states[c].called; });
}
}
modal.remove();
};
btnGroup.appendChild(doneBtn);
}
topBar.appendChild(btnGroup);
sheet.appendChild(topBar);
var h1 = document.createElement('h1');
h1.style.cssText = 'font-size:2.2em;font-weight:700;margin:0 0 14px 0;line-height:1.12;letter-spacing:-0.015em;';
if (enState.mode === 'gov') {
h1.textContent = enState.raceCalled ? (enState.year + ' Gubernatorial Results: Final Projections') : ('Live ' + enState.year + ' Gubernatorial Election Results');
} else if (enState.raceCalled === 'DEM') {
h1.textContent = (enState.mode === 'pres' ? 'Presidential Election Results: ' + enState.demCand + ' Wins' : 'Senate Election Results: Democrats Hold Majority');
} else if (enState.raceCalled === 'REP') {
h1.textContent = (enState.mode === 'pres' ? 'Presidential Election Results: ' + enState.repCand + ' Wins' : 'Senate Election Results: Republicans Win Majority');
} else {
h1.textContent = (enState.mode === 'pres' ? 'Live Presidential Election Results' : 'Live Senate Balance of Power');
}
sheet.appendChild(h1);
var showOverallNeedle = (enState.mode === 'pres' || enState.mode === 'midterm');
var topGrid = document.createElement('div');
topGrid.style.cssText = showOverallNeedle
? 'display:grid;grid-template-columns:1fr 310px;gap:24px;align-items:center;margin-bottom:16px;'
: 'display:block;margin-bottom:16px;';
var scoreBox = document.createElement('div');
scoreBox.style.cssText = 'font-family:-apple-system,sans-serif;';
var numsRow = document.createElement('div');
numsRow.style.cssText = 'display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:6px;';
var demColDiv = document.createElement('div');
var demNum = document.createElement('div');
demNum.style.cssText = 'font-size:2.8em;font-weight:800;color:rgb(19,80,135);line-height:1;letter-spacing:-0.02em;';
demNum.textContent = String(totals.demCalled);
var demLbl = document.createElement('div');
demLbl.style.cssText = 'font-weight:700;font-size:14.5px;color:rgb(19,80,135);margin-top:3px;';
demLbl.textContent = enState.demCand + (enState.raceCalled === 'DEM' && enState.mode !== 'gov' ? ' ✓' : '');
demColDiv.appendChild(demNum);
demColDiv.appendChild(demLbl);
var repColDiv = document.createElement('div');
repColDiv.style.cssText = 'text-align:right;';
var repNum = document.createElement('div');
repNum.style.cssText = 'font-size:2.8em;font-weight:800;color:rgb(153,27,27);line-height:1;letter-spacing:-0.02em;';
repNum.textContent = String(totals.repCalled);
var repLbl = document.createElement('div');
repLbl.style.cssText = 'font-weight:700;font-size:14.5px;color:rgb(153,27,27);margin-top:3px;';
repLbl.textContent = (enState.raceCalled === 'REP' && enState.mode !== 'gov' ? '✓ ' : '') + enState.repCand;
repColDiv.appendChild(repNum);
repColDiv.appendChild(repLbl);
numsRow.appendChild(demColDiv);
numsRow.appendChild(repColDiv);
scoreBox.appendChild(numsRow);
var barDenominator = enState.mode === 'pres' ? 538 : enState.mode === 'midterm' ? 100 : Math.max(1, totalRaces);
var barTrack = document.createElement('div');
barTrack.style.cssText = 'position:relative;width:100%;height:17px;background:rgb(229,231,235);display:flex;overflow:hidden;border-radius:2px;';
var dCalledPct = (totals.demCalled / barDenominator) * 100;
var dLeadExtraPct = Math.max(0, ((totals.demProj - totals.demCalled) / barDenominator) * 100);
var rCalledPct = (totals.repCalled / barDenominator) * 100;
var rLeadExtraPct = Math.max(0, ((totals.repProj - totals.repCalled) / barDenominator) * 100);
var dBar = document.createElement('div');
dBar.style.cssText = 'width:' + dCalledPct.toFixed(1) + '%;background:rgb(19,80,135);height:100%;transition:width 0.25s;';
barTrack.appendChild(dBar);
if (dLeadExtraPct > 0) {
var dLeadBar = document.createElement('div');
dLeadBar.style.cssText = 'width:' + dLeadExtraPct.toFixed(1) + '%;background:rgb(147,197,253);height:100%;transition:width 0.25s;';
barTrack.appendChild(dLeadBar);
}
if (enState.mode !== 'gov') {
var midTick = document.createElement('div');
midTick.style.cssText = 'position:absolute;left:50%;top:0;bottom:0;width:2px;background:rgb(18,18,18);z-index:2;';
barTrack.appendChild(midTick);
}
var rWrap = document.createElement('div');
rWrap.style.cssText = 'margin-left:auto;display:flex;height:100%;width:' + (rCalledPct + rLeadExtraPct).toFixed(1) + '%;';
if (rLeadExtraPct > 0) {
var rLeadBar = document.createElement('div');
rLeadBar.style.cssText = 'width:' + ((rLeadExtraPct / (rCalledPct + rLeadExtraPct)) * 100).toFixed(1) + '%;background:rgb(252,165,165);height:100%;transition:width 0.25s;';
rWrap.appendChild(rLeadBar);
}
var rBar = document.createElement('div');
rBar.style.cssText = 'width:' + ((rCalledPct / Math.max(0.1, rCalledPct + rLeadExtraPct)) * 100).toFixed(1) + '%;background:rgb(153,27,27);height:100%;transition:width 0.25s;';
rWrap.appendChild(rBar);
barTrack.appendChild(rWrap);
scoreBox.appendChild(barTrack);
var barCaption = document.createElement('div');
barCaption.style.cssText = 'display:flex;justify-content:space-between;align-items:center;font-size:11.5px;margin-top:5px;color:rgb(75,85,99);';
var leftKey = document.createElement('span');
leftKey.textContent = 'Dark = Called · Light = Leading';
var centerKey = document.createElement('strong');
centerKey.style.cssText = 'letter-spacing:0.04em;color:rgb(18,18,18);';
centerKey.textContent = enState.mode === 'gov'
? (totals.demCalled + totals.repCalled) + ' OF ' + target + ' RACES CALLED'
: '▲ ' + target + ' TO WIN';
var rightKey = document.createElement('span');
rightKey.textContent = 'Est. ' + totals.demProj + '–' + totals.repProj;
barCaption.appendChild(leftKey);
barCaption.appendChild(centerKey);
barCaption.appendChild(rightKey);
scoreBox.appendChild(barCaption);
topGrid.appendChild(scoreBox);
if (showOverallNeedle) {
var overallRating = getNeedleRatingFromMargin(totals.effectiveMargin, enState.raceCalled, 'Dem.', 'Rep.');
var needleBox = document.createElement('div');
needleBox.style.cssText = 'border:1px solid rgb(209,213,219);background:rgb(250,249,246);padding:8px 12px 10px 12px;text-align:center;font-family:-apple-system,sans-serif;';
var nTitle = document.createElement('div');
nTitle.style.cssText = 'font-size:10.5px;font-weight:800;text-transform:uppercase;letter-spacing:0.07em;color:rgb(55,65,81);margin-bottom:2px;';
nTitle.textContent = enState.mode === 'pres' ? 'NYT Presidential Forecast' : 'NYT Senate Control Forecast';
needleBox.appendChild(nTitle);
needleBox.appendChild(buildNytNeedleSvg(totals.effectiveMargin, enState.raceCalled, 250, false));
var ratingPill = document.createElement('div');
ratingPill.style.cssText = 'display:inline-block;font-size:12px;font-weight:800;padding:2px 9px;border-radius:2px;margin-top:2px;color:' + overallRating.color + ';background:' + overallRating.bg + ';border:1px solid rgba(0,0,0,0.08);';
ratingPill.textContent = overallRating.text;
needleBox.appendChild(ratingPill);
var nSub = document.createElement('div');
nSub.style.cssText = 'font-size:11.5px;color:rgb(75,85,99);margin-top:4px;';
nSub.textContent = 'Projected: ' + totals.demProj + ' ' + enState.demCand + ' – ' + totals.repProj + ' ' + enState.repCand;
needleBox.appendChild(nSub);
topGrid.appendChild(needleBox);
}
sheet.appendChild(topGrid);
var bodyGrid = document.createElement('div');
bodyGrid.style.cssText = 'display:grid;grid-template-columns:210px minmax(0, 1fr) 245px;gap:12px;align-items:start;';
var leftPanel = document.createElement('div');
leftPanel.style.cssText = 'border:1px solid rgb(209,213,219);background:rgb(250,249,246);padding:10px;font-family:-apple-system,sans-serif;max-height:580px;overflow-y:auto;min-width:0;';
var modeBar = document.createElement('div');
modeBar.style.cssText = 'display:flex;gap:4px;margin-bottom:8px;';
[
{ id: 'results', label: 'Results' },
{ id: 'shifts', label: 'Shifts' },
{ id: 'flips', label: 'Flips' }
].forEach(function(m) {
var b = document.createElement('button');
b.type = 'button';
b.textContent = m.label;
var active = enState.mapMode === m.id;
b.style.cssText = 'flex:1;padding:5px 0;font-size:11.5px;font-weight:700;cursor:pointer;border-radius:2px;border:1px solid rgb(18,18,18);background:' + (active ? 'rgb(18,18,18)' : 'rgb(255,255,255)') + ';color:' + (active ? 'rgb(255,255,255)' : 'rgb(18,18,18)') + ';';
b.onclick = function() {
enState.mapMode = m.id;
if (m.id !== 'shifts') enState.geoLevel = 'state';
renderModal();
};
modeBar.appendChild(b);
});
leftPanel.appendChild(modeBar);
if (enState.mapMode === 'shifts') {
var geoBar = document.createElement('div');
geoBar.style.cssText = 'display:flex;gap:4px;margin-bottom:6px;';
[
{ id: 'state', label: 'By State' },
{ id: 'county', label: 'By County' }
].forEach(function(gOpt) {
var gb = document.createElement('button');
gb.type = 'button';
gb.textContent = gOpt.label;
var isAct = !enState.zoomedState && enState.geoLevel === gOpt.id;
gb.style.cssText = 'flex:1;padding:4px 0;font-size:10.5px;font-weight:700;cursor:pointer;border-radius:2px;border:1px solid rgb(156,163,175);background:' + (isAct ? 'rgb(55,65,81)' : 'rgb(255,255,255)') + ';color:' + (isAct ? 'rgb(255,255,255)' : 'rgb(55,65,81)') + ';';
gb.onclick = function() {
enState.zoomedState = null;
enState.geoLevel = gOpt.id;
renderModal();
};
geoBar.appendChild(gb);
});
leftPanel.appendChild(geoBar);
var styleBar = document.createElement('div');
styleBar.style.cssText = 'display:flex;gap:4px;margin-bottom:6px;';
[
{ id: 'arrows', label: 'Arrows' },
{ id: 'shaded', label: 'Shaded' }
].forEach(function(sOpt) {
var sb = document.createElement('button');
sb.type = 'button';
sb.textContent = sOpt.label;
var isAct = enState.shiftStyle === sOpt.id;
sb.style.cssText = 'flex:1;padding:4px 0;font-size:10.5px;font-weight:700;cursor:pointer;border-radius:2px;border:1px solid rgb(156,163,175);background:' + (isAct ? 'rgb(55,65,81)' : 'rgb(255,255,255)') + ';color:' + (isAct ? 'rgb(255,255,255)' : 'rgb(55,65,81)') + ';';
sb.onclick = function() {
enState.shiftStyle = sOpt.id;
renderModal();
};
styleBar.appendChild(sb);
});
leftPanel.appendChild(styleBar);
if (enState.mode !== 'pres') {
var baseBar = document.createElement('div');
baseBar.style.cssText = 'display:flex;gap:4px;margin-bottom:10px;';
[
{ id: '2020', label: 'vs. 2020' },
{ id: 'prev', label: 'vs. Last Race' }
].forEach(function(bOpt) {
var bbBtn = document.createElement('button');
bbBtn.type = 'button';
bbBtn.textContent = bOpt.label;
var isAct = enState.baseline === bOpt.id;
bbBtn.style.cssText = 'flex:1;padding:4px 0;font-size:10.5px;font-weight:700;cursor:pointer;border-radius:2px;border:1px solid rgb(156,163,175);background:' + (isAct ? 'rgb(55,65,81)' : 'rgb(255,255,255)') + ';color:' + (isAct ? 'rgb(255,255,255)' : 'rgb(55,65,81)') + ';';
bbBtn.onclick = function() {
enState.baseline = bOpt.id;
recomputeAllStateShifts();
renderModal();
};
baseBar.appendChild(bbBtn);
});
leftPanel.appendChild(baseBar);
}
}
var flippedList = Object.keys(enState.states).map(function(c) { return enState.states[c]; }).filter(function(s) { return s.called && s.flipped; });
var flipHdr = document.createElement('div');
flipHdr.style.cssText = 'font-size:10px;font-weight:800;letter-spacing:0.06em;border-bottom:1.5px solid rgb(18,18,18);padding-bottom:4px;margin-bottom:6px;';
flipHdr.textContent = 'FLIPS VS. ' + (enState.baseline === 'prev' ? 'LAST RACE' : '2020') + ' (' + flippedList.length + ')';
leftPanel.appendChild(flipHdr);
if (flippedList.length === 0) {
var noFlip = document.createElement('div');
noFlip.style.cssText = 'font-size:11px;color:rgb(107,114,128);font-style:italic;margin-bottom:10px;';
noFlip.textContent = 'No states flipped yet.';
leftPanel.appendChild(noFlip);
} else {
flippedList.forEach(function(f) {
var fRow = document.createElement('div');
fRow.style.cssText = 'display:flex;justify-content:space-between;align-items:center;font-size:11.5px;padding:4px 6px;margin-bottom:4px;background:rgb(255,255,255);border:1px solid rgb(229,231,235);border-left:3.5px solid ' + (f.called === 'DEM' ? 'rgb(19,80,135)' : 'rgb(153,27,27)') + ';cursor:pointer;';
var fn = document.createElement('span');
fn.style.fontWeight = '600';
fn.textContent = f.name;
var ft = document.createElement('strong');
ft.style.fontSize = '10px';
ft.style.color = f.called === 'DEM' ? 'rgb(19,80,135)' : 'rgb(153,27,27)';
ft.textContent = f.called === 'DEM' ? 'DEM FLIP' : 'REP FLIP';
fRow.appendChild(fn);
fRow.appendChild(ft);
fRow.onclick = function() { enState.zoomedState = f.code; renderModal(); };
leftPanel.appendChild(fRow);
});
}
var shiftHdr = document.createElement('div');
shiftHdr.style.cssText = 'font-size:10px;font-weight:800;letter-spacing:0.06em;border-bottom:1.5px solid rgb(18,18,18);padding-bottom:4px;margin:10px 0 6px 0;';
shiftHdr.textContent = 'MARGIN SHIFTS';
leftPanel.appendChild(shiftHdr);
var reportingStates = Object.keys(enState.states).map(function(c) { return enState.states[c]; }).filter(function(s) { return s.reporting > 0; });
reportingStates.sort(function(a, b) { return Math.abs(b.shift) - Math.abs(a.shift); });
if (reportingStates.length === 0) {
var noRep = document.createElement('div');
noRep.style.cssText = 'font-size:11px;color:rgb(107,114,128);font-style:italic;';
noRep.textContent = 'Awaiting first precincts...';
leftPanel.appendChild(noRep);
} else {
reportingStates.slice(0, 12).forEach(function(s) {
var sRow = document.createElement('div');
sRow.style.cssText = 'display:flex;justify-content:space-between;align-items:center;font-size:11.5px;padding:4px 2px;border-bottom:1px solid rgb(229,231,235);cursor:pointer;';
var nSpan = document.createElement('span');
nSpan.textContent = s.name;
var vSpan = document.createElement('strong');
vSpan.style.color = s.shift >= 0 ? 'rgb(19,80,135)' : 'rgb(153,27,27)';
vSpan.textContent = (s.shift >= 0 ? '↖ D+' : '↗ R+') + Math.abs(s.shift).toFixed(1);
sRow.appendChild(nSpan);
sRow.appendChild(vSpan);
sRow.onclick = function() { enState.zoomedState = s.code; renderModal(); };
leftPanel.appendChild(sRow);
});
}
bodyGrid.appendChild(leftPanel);
var centerPanel = document.createElement('div');
centerPanel.style.cssText = 'border:1px solid rgb(209,213,219);padding:12px;min-height:480px;background:rgb(255,255,255);overflow:hidden;min-width:0;';
bodyGrid.appendChild(centerPanel);
var feedWrap = document.createElement('div');
feedWrap.style.cssText = 'border:1px solid rgb(209,213,219);background:rgb(250,249,246);padding:10px 12px;max-height:580px;overflow-y:auto;font-family:-apple-system,sans-serif;min-width:0;';
var feedHead = document.createElement('div');
feedHead.style.cssText = 'font-weight:800;font-size:10.5px;letter-spacing:0.06em;border-bottom:1.5px solid rgb(18,18,18);padding-bottom:6px;margin-bottom:8px;';
feedHead.textContent = 'LIVE DISPATCHES & CALLS';
feedWrap.appendChild(feedHead);
enState.log.forEach(function(item) {
var row = document.createElement('div');
var borderLeft = item.type === 'DEM' ? '3.5px solid rgb(19,80,135)' : item.type === 'REP' ? '3.5px solid rgb(153,27,27)' : '3.5px solid rgb(204,204,204)';
var bgTint = item.type === 'DEM' ? 'rgb(239,246,255)' : item.type === 'REP' ? 'rgb(254,242,242)' : 'rgb(255,255,255)';
row.style.cssText = 'padding:6px 8px;margin-bottom:6px;background:' + bgTint + ';border:1px solid rgb(229,231,235);border-left:' + borderLeft + ';font-size:11.5px;line-height:1.38;word-break:break-word;';
var tBadge = document.createElement('div');
tBadge.style.cssText = 'font-size:10px;font-weight:700;color:rgb(85,85,85);margin-bottom:2px;';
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
if (enState.zoomedState && enState.states[enState.zoomedState]) {
renderCountyMapView(centerPanel, q, tip, enState.zoomedState);
return;
}
if (enState.mapMode === 'shifts' && enState.geoLevel === 'county') {
renderCountyMapView(centerPanel, q, tip, null);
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
injectSvgPatterns(svg);
svg.querySelectorAll('path,circle,polygon').forEach(function(p) {
p.style.setProperty('fill', 'rgb(243, 244, 246)', 'important');
p.style.setProperty('stroke', 'rgb(255, 255, 255)', 'important');
p.style.setProperty('stroke-width', '0.95px', 'important');
});
Object.keys(enState.states).forEach(function(code) {
var st = enState.states[code];
var el = findStateShape(svg, code, st.name);
if (!el) return;
var col = 'rgb(229, 231, 235)';
if (enState.mapMode === 'shifts') {
if (st.reporting === 0) {
col = 'rgb(229, 231, 235)';
} else if (enState.shiftStyle === 'arrows') {
col = 'rgb(233, 235, 238)';
} else {
col = colorForShift(st.shift);
}
} else if (enState.mapMode === 'flips') {
if (!st.called) {
col = st.reporting > 0
? (st.curMargin >= 0 ? 'url(#nyt-hatch-dem)' : 'url(#nyt-hatch-rep)')
: 'rgb(229, 231, 235)';
} else if (st.flipped) {
col = st.called === 'DEM' ? colorForMargin(20) : colorForMargin(-20);
} else {
col = st.called === 'DEM' ? 'rgb(219, 234, 254)' : 'rgb(254, 226, 226)';
}
} else {
if (st.called) {
col = colorForMargin(st.curMargin);
} else if (st.reporting > 0) {
col = st.curMargin >= 0 ? 'url(#nyt-hatch-dem)' : 'url(#nyt-hatch-rep)';
}
}
el.style.setProperty('fill', col, 'important');
el.style.cursor = 'pointer';
el.querySelectorAll('path,circle,polygon').forEach(function(p) {
p.style.setProperty('fill', col, 'important');
});
el.onclick = function() {
tip.style.display = 'none';
enState.zoomedState = code;
renderModal();
};
el.onpointerenter = function(e) { renderStateTooltip(tip, st, e); };
el.onpointermove = el.onpointerenter;
el.onpointerleave = function() { tip.style.display = 'none'; };
});
centerPanel.appendChild(svg);
if (enState.mapMode === 'shifts' && enState.shiftStyle === 'arrows') {
renderNytStateShiftArrows(svg);
}
renderMapLegend(centerPanel);
});
}
window.startElectionNight = function(mode) {
stopClock();
enState = initElectionData(mode || 'pres');
if (!enState) return;
renderModal();
};
})();