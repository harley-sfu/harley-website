/* HARLEY: a Thousand Sunny that sails the top bar to Treasure Tree Adam as you scroll, past one
   island for each part of the page, each in haze until its part comes near; and a serpent from the
   Elbaph mural that swims around the rings. Everything is SVG and every motion is driven by elapsed
   time, never by frame count; what the voyage shows is set by the scroll position, so it runs in
   reverse too. The page picks which ones to use with data-parts on the script tag.
   The islands are the page's section links, so ?calm keeps the voyage but without easing or drift,
   as reduced motion does, and sends the serpent away. */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg', TAU = Math.PI * 2;
  var calm = /[?&]calm\b/.test(location.search);
  var still = calm || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var uid = 0;

  function make(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function f(x) { return (Math.round(x * 10) / 10).toString(); }
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  /* a bone from (x1,y1) to (x2,y2): ink underlay, white shaft, two knuckles at each end */
  function bone(x1, y1, x2, y2, w) {
    var dx = x2 - x1, dy = y2 - y1, L = Math.sqrt(dx * dx + dy * dy), px = -dy / L * w * .42, py = dx / L * w * .42;
    var ends = [[x1, y1], [x2, y2]], knobs = '', i;
    for (i = 0; i < 2; i++) {
      knobs += '<circle cx="' + f(ends[i][0] + px) + '" cy="' + f(ends[i][1] + py) + '" r="' + f(w * .5) + '"/>' +
               '<circle cx="' + f(ends[i][0] - px) + '" cy="' + f(ends[i][1] - py) + '" r="' + f(w * .5) + '"/>';
    }
    var line = 'x1="' + f(x1) + '" y1="' + f(y1) + '" x2="' + f(x2) + '" y2="' + f(y2) + '"';
    return '<g class="s-bone">' +
      '<g class="s-bone-ink"><line ' + line + ' stroke-width="' + f(w + 1.4) + '"/>' + knobs.replace(/r="([\d.]+)"/g, function (m, r) { return 'r="' + f(+r + .7) + '"'; }) + '</g>' +
      '<g class="s-bone-white"><line ' + line + ' stroke-width="' + f(w) + '"/>' + knobs + '</g></g>';
  }

  /* a dome striped red and yellow, the Sunny's crow's nest and stern tower both wear one */
  function dome(cx, base, rx, ry, id) {
    var d = 'M' + f(cx - rx) + ' ' + base + 'A' + rx + ' ' + ry + ' 0 0 1 ' + f(cx + rx) + ' ' + base + 'Z', stripes = '';
    for (var x = cx - rx + rx / 3.5; x < cx + rx; x += rx / 1.75) {
      stripes += '<rect x="' + f(x) + '" y="' + f(base - ry - 1) + '" width="' + f(rx / 3.5) + '" height="' + f(ry + 1) + '"/>';
    }
    return '<clipPath id="' + id + '"><path d="' + d + '"/></clipPath>' +
      '<path class="s-yellow" d="' + d + '"/><g class="s-red-f" clip-path="url(#' + id + ')">' + stripes + '</g>' +
      '<path class="s-line" fill="none" d="' + d + '"/>';
  }

  /* ---------------- the Thousand Sunny, broadside, bow to the right ----------------
     Laid out on a side elevation (Oda's SBS blueprint icons, the "Sunny at Yo" painting and a
     broadside pixel study, mirrored): a deep round bowl of a hull, two red U-panels framed in
     white, the dark band through the big "1" ring, the lion on its gold collar over crossed
     bones, the foremast with the crow's nest and the straw-hat sail, the taller mainmast with a
     white topsail over the red-and-black gaff sail, the galley house, the domed stern tower and
     the paddle drum. Units are those of the 690px study; SHIP.water is the waterline. */
  var SHIP = { w: 725, water: 640, mid: 378 };
  function port(x, y) {
    return '<rect class="s-port" x="' + (x - 13) + '" y="' + (y - 11) + '" width="26" height="22" rx="7"/>' +
           '<rect class="s-port-glass" x="' + (x - 5) + '" y="' + (y - 4) + '" width="10" height="8" rx="3"/>';
  }
  function shipMarkup() {
    var k = 'sunny' + (++uid), petals = '', stripes = '', rivets = '', i, a;
    for (i = 0; i < 11; i++) petals += '<path transform="rotate(' + f(i * 32.7 + 6) + ')" d="M-15 -26C-17 -46 -8 -62 8 -76C3 -57 13 -42 15 -26Z"/>';
    for (i = 0; i < 7; i++) stripes += '<path d="M' + (44 + i * 40) + ' 80h20l-48 290h-20z"/>';
    for (i = 0; i < 9; i++) { a = i / 9 * TAU; rivets += '<circle cx="' + f(566 + 29 * Math.cos(a)) + '" cy="' + f(494 + 77 * Math.sin(a)) + '" r="4.5"/>'; }
    var uPanel = 'M216 436L300 432C300 478 322 512 360 514C398 514 420 478 420 428L502 410C506 470 474 538 418 560C390 576 330 578 300 562C252 542 222 494 216 436Z';
    var shield = 'M504 412L598 418C604 500 590 568 550 606C528 580 512 510 504 412Z';
    var hull = 'M118 522L224 522L224 440L598 416C604 500 586 598 522 642C452 684 268 684 198 652C146 628 120 588 118 522Z';
    var curl = 'M424 436C412 408 432 388 458 392C482 396 486 424 466 432C452 438 444 426 452 418';
    return '' +
      '<path class="s-rig" d="M445 130L592 405M440 140L392 428M450 140L424 428M396 392H426M399 362H429M213 44L440 108M210 60L60 364M213 56L330 92"/>' +
      /* mainmast: white topsail over the red-and-black gaff sail */
      '<rect class="s-wood-2" x="204" y="34" width="12" height="390"/>' +
      '<clipPath id="' + k + 'g"><path d="M38 98C110 120 160 150 207 178L207 338C140 320 70 305 12 292C22 230 30 160 38 98Z"/></clipPath>' +
      '<path class="s-gaff" d="M38 98C110 120 160 150 207 178L207 338C140 320 70 305 12 292C22 230 30 160 38 98Z"/>' +
      '<g class="s-gaff-dark" clip-path="url(#' + k + 'g)">' + stripes + '</g>' +
      '<path class="s-line" fill="none" d="M38 98C110 120 160 150 207 178L207 338C140 320 70 305 12 292C22 230 30 160 38 98Z"/>' +
      '<path class="s-spar" d="M30 92L212 180M28 186L250 246M4 292L258 352"/>' +
      '<path class="s-canvas" d="M98 30L305 98C322 150 322 205 302 245C220 228 140 205 58 184C82 135 92 80 98 30Z"/>' +
      '<path class="s-seam" d="M140 44C130 100 118 150 108 196M185 58C178 110 168 160 160 209M230 74C228 120 220 170 210 222M272 88C276 135 270 180 258 236"/>' +
      '<path class="s-spar" d="M90 25L314 101"/>' +
      '<rect class="s-black" x="203" y="262" width="14" height="10"/>' +
      '<ellipse class="s-white" cx="210" cy="36" rx="17" ry="7"/>' +
      '<line class="s-pole" x1="210" y1="32" x2="210" y2="0"/>' +
      '<path class="s-flag" d="M210 2C197 -2 185 6 170 2V30C185 34 197 26 210 30Z"/><circle class="s-white" cx="189" cy="16" r="5"/>' +
      /* foremast: crow's nest and the straw-hat sail */
      '<rect class="s-wood-2" x="440" y="118" width="12" height="310"/>' +
      '<path class="s-canvas" d="M342 92L546 212C562 272 560 330 540 362C470 374 392 395 322 420C312 330 320 190 342 92Z"/>' +
      '<path class="s-seam" d="M380 114C370 200 362 300 360 405M420 138C415 220 410 300 408 390M462 162C462 240 460 300 456 378M505 186C510 250 508 320 500 368"/>' +
      bone(427, 238, 505, 330, 13) + bone(505, 238, 427, 330, 13) +
      '<circle class="s-skull" cx="466" cy="274" r="31"/>' +
      '<rect class="s-skull" x="450" y="294" width="32" height="18" rx="6"/>' +
      '<ellipse class="s-black" cx="454" cy="276" rx="8" ry="10"/><ellipse class="s-black" cx="478" cy="276" rx="8" ry="10"/>' +
      '<ellipse class="s-straw" cx="466" cy="249" rx="48" ry="9"/>' +
      '<path class="s-straw" d="M440 248C438 216 494 216 492 248Z"/>' +
      '<path class="s-red" d="M440 238H492L492.4 247H439.6Z"/>' +
      '<path class="s-spar" d="M335 86L552 216"/>' +
      '<path class="s-white s-line" d="M412 125C425 150 465 150 478 125Z"/>' +
      '<rect class="s-white s-line" x="414" y="104" width="62" height="21"/>' +
      '<path class="s-glass" d="M421 108h9v12h-9zM436 108h9v12h-9zM451 108h9v12h-9zM465 108h7v12h-7z"/>' +
      dome(445, 104, 31, 18, k + 'd1') +
      '<line class="s-pole" x1="445" y1="86" x2="445" y2="40"/>' +
      '<path class="s-flag" d="M445 42C432 38 420 46 404 42V70C420 74 432 66 445 70Z"/><circle class="s-white" cx="424" cy="56" r="5"/>' +
      /* the stern tower on its pedestal, the galley house, a tree by the mainmast */
      '<path class="s-white s-line" d="M30 396H160C150 418 118 424 106 432C80 424 40 418 30 396Z"/>' +
      '<path class="s-stalk-ink" d="M102 428C96 450 104 466 126 474"/><path class="s-stalk" d="M102 428C96 450 104 466 126 474"/>' +
      '<rect class="s-white s-line" x="38" y="372" width="115" height="24"/>' +
      '<path class="s-glass" d="M48 377h12v14H48zM68 377h12v14H68zM88 377h12v14H88zM108 377h12v14h-12zM128 377h12v14h-12z"/>' +
      dome(95, 372, 58, 30, k + 'd2') +
      '<path class="s-black" d="M150 330h12v14h-12z"/><path class="s-line" fill="none" d="M156 344V372"/>' +
      '<circle class="s-leaf" cx="188" cy="386" r="15"/><circle class="s-fruit" cx="183" cy="380" r="3.5"/><circle class="s-fruit" cx="195" cy="390" r="3.5"/>' +
      '<rect class="s-house-red" x="138" y="408" width="162" height="44"/>' +
      '<path class="s-glass-sea" d="M158 446v-16a9 9 0 0 1 18 0v16zM190 446v-16a9 9 0 0 1 18 0v16zM222 446v-16a9 9 0 0 1 18 0v16zM254 446v-16a9 9 0 0 1 18 0v16z"/>' +
      '<path class="s-roof" d="M128 412Q215 378 304 404V414Q215 392 128 422Z"/>' +
      '<rect class="s-house" x="118" y="452" width="106" height="76"/>' +
      '<path class="s-glass-sea" d="M128 468h16v14h-16zM198 468h16v14h-16z"/><path class="s-door" d="M160 528v-30a11 11 0 0 1 22 0v30z"/>' +
      '<path class="s-line" fill="none" d="M118 460H224"/>' +
      /* the hull */
      '<path class="s-wood" d="' + hull + '"/>' +
      '<path class="s-plank" d="M160 610C250 640 460 640 548 600M190 640C270 664 440 664 520 638M130 560C140 575 150 590 160 600"/>' +
      '<path class="s-waist" d="M300 432C300 478 322 512 360 514C398 514 420 478 420 428Z"/><ellipse class="s-lawn" cx="360" cy="500" rx="46" ry="12"/>' +
      '<path class="s-band" d="M150 548C220 578 300 588 355 588C420 588 500 566 552 532"/>' +
      '<path class="s-frame-ink" d="' + uPanel + '"/><path class="s-panel" d="' + uPanel + '"/>' +
      '<path class="s-frame-ink" d="' + shield + '"/><path class="s-panel" d="' + shield + '"/>' +
      port(262, 500) + port(284, 538) + port(470, 466) + port(462, 504) + port(440, 540) + port(176, 566) +
      '<circle class="s-ring" cx="356" cy="576" r="54"/>' +
      '<path class="s-one" d="M342 552L362 540V612M338 614H386"/>' +
      '<path class="s-curl-ink" d="' + curl + '"/><path class="s-curl" d="' + curl + '"/>' +
      '<path class="s-drum" d="M80 468L122 472V562L80 566Z"/><path class="s-hoop" d="M94 469V565M110 470V563"/>' +
      '<ellipse class="s-drum-end" cx="80" cy="517" rx="17" ry="49"/><ellipse class="s-drum-ring" cx="80" cy="517" rx="10" ry="31"/><ellipse class="s-wood-2" cx="80" cy="517" rx="4" ry="11"/>' +
      '<rect class="s-drum" x="96" y="580" width="54" height="78" rx="10"/><path class="s-plank" d="M96 602H150M96 636H150"/>' +
      '<path class="s-hull-line" d="' + hull + '"/>' +
      /* the figurehead: Sunny-kun on his gold collar over crossed bones */
      bone(548, 372, 616, 610, 20) + bone(622, 380, 540, 606, 20) +
      '<ellipse class="s-collar" cx="566" cy="494" rx="36" ry="86"/><ellipse class="s-collar-in" cx="566" cy="494" rx="22" ry="66"/>' +
      '<g class="s-rivet">' + rivets + '</g>' +
      '<g class="s-mane" transform="translate(642 424)">' + petals + '<circle r="40"/></g>' +
      '<circle class="s-face" cx="648" cy="426" r="36"/>' +
      '<ellipse class="s-muzzle" cx="678" cy="440" rx="18" ry="15"/>' +
      '<ellipse class="s-black" cx="694" cy="432" rx="6" ry="5"/>' +
      '<circle class="s-black" cx="655" cy="412" r="6"/><circle class="s-white" cx="657" cy="410" r="2"/>' +
      '<path class="s-smile" d="M674 456Q684 461 694 453"/>';
  }

  /* ---------------- Treasure Tree Adam, standing out of the sea at Elbaph ----------------
     Box 150 x 110, sea level at y = 100: a flat crown like a thunderhead, a trunk that glows
     where the light hits it, a second forest on the shelf below, waterfalls off both rims. */
  function scallops(pts, rnd) {
    var d = 'M' + f(pts[0][0]) + ' ' + f(pts[0][1]);
    for (var i = 1; i <= pts.length; i++) {
      var a = pts[i - 1], b = pts[i % pts.length], dx = b[0] - a[0], dy = b[1] - a[1];
      var r = Math.sqrt(dx * dx + dy * dy) / 2 * (1.02 + rnd() * .25);
      d += 'A' + f(r) + ' ' + f(r) + ' 0 0 1 ' + f(b[0]) + ' ' + f(b[1]);
    }
    return d + 'Z';
  }
  function crown(cx, cy, rx, ry, under, nTop, nBot, rnd) {
    var pts = [], i, t;
    for (i = 0; i <= nTop; i++) {
      t = Math.PI + Math.PI * i / nTop;
      pts.push([cx + rx * Math.cos(t), cy - ry * Math.pow(Math.abs(Math.sin(t)), .55) + (rnd() - .5) * 2]);
    }
    for (i = 1; i < nBot; i++) {
      t = i / nBot;
      pts.push([cx + rx - 2 * rx * t, cy + under * Math.sin(Math.PI * t) + (rnd() - .5) * 1.5]);
    }
    return scallops(pts, rnd);
  }
  function islandMarkup() {
    var rnd = mulberry32(1591), i, out = '';
    for (i = 0; i < 27; i++) rnd();                               // the crowns' bumps start 27 draws in
    /* Elbaph as it looks from the sea. Below the shelf the trunk carries on down in shadow and
       flares into its roots, dark rock spires crowd round its foot, and falls drop from the shelf's
       rim to the sea. It is far off, so a mask fades it into the air, most of all toward the water.
       The rock has its own generator, so the tree keeps the shape it was drawn with. */
    var isl = mulberry32(1592), hz = 'isle' + (++uid);
    out += '<linearGradient id="' + hz + 'g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="100">' +
      '<stop offset=".25" class="i-hz-top"/><stop offset="1" class="i-hz-bot"/></linearGradient>' +
      '<mask id="' + hz + '" maskUnits="userSpaceOnUse" x="-5" y="-5" width="160" height="110">' +
      '<rect x="-5" y="-5" width="160" height="110" fill="url(#' + hz + 'g)"/></mask><g mask="url(#' + hz + ')">';
    function ridge(x0, x1, tall, low) {                           // a jagged row of spires standing on the water
      var d = 'M' + f(x0) + ' 100', x = x0, w, h;
      while (x < x1) {
        w = 4 + isl() * 4;
        h = low + tall * Math.max(0, 1 - Math.abs(x + w / 2 - 75) / 58) + isl() * 3;
        d += 'L' + f(x + w * (.35 + isl() * .3)) + ' ' + f(100 - h) + 'L' + f(x + w) + ' ' + f(100 - low * .45 - isl() * 1.5);
        x += w;
      }
      return d + 'L' + f(x) + ' 100Z';
    }
    out += '<path class="i-spire-far" d="' + ridge(14, 130, 13, 7.5) + '"/>';
    /* the trunk under the shelf, out of the sun, widening into roots where it meets the rock */
    out += '<path class="i-trunk-low" d="M58 66L60.4 82C60.6 88 57 92.4 49 95.6C45 97.2 41 98.6 36 100L114 100C109 98.6 105 97.2 101 95.6C93 92.4 89.4 88 89.6 82L92 66Z"/>';
    out += '<path class="i-glow-low" d="M70.4 72C71.6 79 71.2 87 69 95L79 95C77.4 87 77.6 79 79.4 72Z"/>';
    out += '<path class="i-bark" d="M63.6 76C64.4 84 62 90 55 94.6M86.4 76C85.6 84 88 90 95 94.6M75 78C74.2 85 75.6 90 74.6 96"/>';
    out += '<path class="i-spire" d="' + ridge(22, 126, 2, 5) + '"/>';
    out += '<ellipse class="i-mist" cx="75" cy="97" rx="62" ry="3"/>';
    /* the trunk between shelf and crown, lit gold down the middle, splitting into the crown's roots */
    out += '<path class="i-trunk" d="M52 32C61 38 64 46 64 54L63.6 64L86.4 64L86 54C86 46 89 38 98 32Z"/>';
    out += '<path class="i-glow" d="M67 40C70 46 70.6 52 70 58L69.6 64L80.4 64L80 58C79.4 52 80 46 83 40C78 38 72 38 67 40Z"/>';
    out += '<path class="i-bark" d="M66.4 45C68.6 51 68 57 67 63M83.6 45C81.4 51 82 57 83 63M75 41C76 49 74.6 55 75.4 63"/>';
    out += '<path class="i-root" d="M62 40C53 36 41 36 28 34.6M88 40C97 36 109 36 122 34.6M68 36C62 33 54 32 45 32.4M82 36C88 33 96 32 105 32.4M72 35C70 31.6 65 30 60 30M78 35C80 31.6 85 30 90 30"/>';
    out += '<g class="i-fall"><rect x="30" y="34" width="1.6" height="20"/><rect x="44.4" y="36" width="1.2" height="17"/><rect x="104.6" y="36" width="1.6" height="17"/><rect x="118" y="34" width="1.4" height="19"/></g>';
    /* the crown: a great flat dome, sunlit on top, dark and heavy underneath */
    out += '<path class="i-leaf" d="' + crown(75, 30, 57, 26, 3, 14, 13, rnd) + '"/>';
    out += '<path class="i-leaf-lit" d="' + crown(72, 23, 45, 17, 2, 12, 8, rnd) + '"/>';
    out += '<path class="i-leaf-sun" d="' + crown(66, 14, 26, 8, 1.5, 7, 5, rnd) + '"/>';
    out += '<path class="i-leaf-dark" d="M19 30.4C44 38 106 38 131 30.4L130 32.6C106 40.6 44 40.6 20 32.6Z"/>';
    /* the shelf: a flat forest wider than the crown over a dark underside of earth and roots */
    out += '<path class="i-plate" d="M7 62C30 71 120 71 143 62L140 67.4C118 79 32 79 10 67.4Z"/>';
    out += '<path class="i-leaf i-shelf" d="' + crown(75, 61, 72, 11, 5, 24, 14, rnd) + '"/>';
    out += '<path class="i-leaf-lit" d="' + crown(74, 57, 58, 5, 1.5, 18, 10, rnd) + '"/>';
    out += '<ellipse class="i-cloud" cx="62" cy="55" rx="5" ry="1.8"/><ellipse class="i-cloud" cx="88" cy="54.6" rx="5.6" ry="2"/>';
    /* falls off the shelf's rim, all the way down to the sea */
    out += '<g class="i-fall"><path d="M36 56L41 56L41.8 100L35.2 100Z"/><path d="M99 55L103 55L103.6 100L98.4 100Z"/><path d="M128.8 58L132 58L133 100L128.4 100Z"/><path d="M7.4 62L9.6 62L4.6 100L2 100Z"/></g>';
    out += '<path class="i-surf" d="M1 98.4Q9 96.8 19 98.4T39 98.4T59 98.4T79 98.4T99 98.4T119 98.4T139 98.4T149 98.4"/>';
    return out + '</g>';
  }

  /* ---------------- the islands on the way to Elbaph, one for each part of the page ----------------
     Plain islands, Elbaph's smaller kin drawn with its pens: a low hill of forest (a dark crown with
     a sunlit cap), a band of earth over a pale beach, dark rocks at the ends, mist and surf at the
     foot, and the same fade into the air. Box 60 x 26, sea level at y = 26. They grow a little as
     the route nears Elbaph, which is the only one with a face of its own. */
  var ISLE = { w: 60, sea: 34, k: 1.5 };   // drawn a little larger than Elbaph's units, so they still read at bar size
  var ISLE_SHAPES = [[12, 21, 0, -.15, 1], [13, 23, 1, .2, -1], [12.5, 24, 0, .05, 1], [14, 23, 1, -.2, 1], [13, 26, 0, .25, -1], [14.5, 26, 1, -.1, 1], [15, 29, 0, .15, -1]];   // half-width, height, palm, peak offset, side of the sea stack
  function spires(rnd, x0, x1, cx, half, tall, low, sea) {    // Elbaph's ridge, for any centre and width
    var d = 'M' + f(x0) + ' ' + sea, x = x0, w, h;
    while (x < x1) {
      w = 3.4 + rnd() * 3.4;
      h = low + tall * Math.max(0, 1 - Math.abs(x + w / 2 - cx) / half) + rnd() * 1.6;
      d += 'L' + f(x + w * (.35 + rnd() * .3)) + ' ' + f(sea - h) + 'L' + f(Math.min(x + w, x1 + 2)) + ' ' + f(sea - low * .45 - rnd());
      x += w;
    }
    return d + 'L' + f(Math.min(x, x1 + 2)) + ' ' + sea + 'Z';
  }
  function isleMarkup(rnd, shape) {
    var S = ISLE.sea, cx = 30, half = shape[0], T = shape[1], px = cx + shape[3] * half, side = shape[4], out = '', id = 'isle' + (++uid);
    out += '<path class="i-spire-far" d="' + spires(rnd, cx - half - 3, cx + half + 3, px, half + 2, T * .22, 3, S) + '"/>';
    /* a sea stack standing off one end */
    var sx = cx + side * (half + 3.5);
    out += '<path class="i-rock" d="M' + f(sx - 3) + ' ' + S + 'L' + f(sx - 2.4) + ' ' + f(S - T * .36) + 'Q' + f(sx - .4) + ' ' + f(S - T * .46) + ' ' + f(sx + 1.8) + ' ' + f(S - T * .38) + 'L' + f(sx + 2.8) + ' ' + S + 'Z"/>';
    out += '<path class="i-leaf" d="' + crown(sx - .3, S - T * .4, 2.8, 1.6, .6, 3, 2, rnd) + '"/>';
    /* the island: a steep rock, cliffs on both sides, its peak off centre */
    var rock = 'M' + f(cx - half) + ' ' + S + 'L' + f(cx - half * .86) + ' ' + f(S - T * .34) + 'C' + f(cx - half * .8) + ' ' + f(S - T * .62) + ' ' + f(px - half * .55) + ' ' + f(S - T * .78) + ' ' + f(px - half * .22) + ' ' + f(S - T * .95) +
      'Q' + f(px) + ' ' + f(S - T - 1.2) + ' ' + f(px + half * .24) + ' ' + f(S - T * .92) + 'C' + f(px + half * .52) + ' ' + f(S - T * .76) + ' ' + f(cx + half * .76) + ' ' + f(S - T * .56) + ' ' + f(cx + half * .84) + ' ' + f(S - T * .3) + 'L' + f(cx + half) + ' ' + S + 'Z';
    out += '<path class="i-rock" d="' + rock + '"/>';
    out += '<path class="i-rock-shade" d="M' + f(px + half * .2) + ' ' + f(S - T * .9) + 'C' + f(px + half * .5) + ' ' + f(S - T * .72) + ' ' + f(cx + half * .7) + ' ' + f(S - T * .52) + ' ' + f(cx + half * .78) + ' ' + f(S - T * .28) +
      'L' + f(cx + half * .9) + ' ' + S + 'L' + f(cx + half * .4) + ' ' + S + 'C' + f(cx + half * .5) + ' ' + f(S - T * .3) + ' ' + f(px + half * .4) + ' ' + f(S - T * .6) + ' ' + f(px + half * .2) + ' ' + f(S - T * .9) + 'Z"/>';
    out += '<path class="i-crack" d="M' + f(cx - half * .5) + ' ' + f(S - T * .55) + 'l' + f(half * .08) + ' ' + f(T * .22) + 'l' + f(-half * .06) + ' ' + f(T * .2) +
      'M' + f(px + half * .05) + ' ' + f(S - T * .6) + 'l' + f(-half * .06) + ' ' + f(T * .2) + 'l' + f(half * .08) + ' ' + f(T * .24) + '"/>';
    /* forest on the summit and on a ledge */
    out += '<path class="i-leaf" d="' + crown(px - half * .02, S - T * .8, half * .5, T * .2, T * .07, Math.round(half / 3) + 3, 4, rnd) + '"/>';
    out += '<path class="i-leaf-lit" d="' + crown(px - half * .12, S - T * .86, half * .3, T * .12, .5, 4, 3, rnd) + '"/>';
    out += '<path class="i-leaf" d="' + crown(cx - side * half * .62, S - T * .32, half * .3, T * .1, T * .04, 4, 3, rnd) + '"/>';
    if (shape[2]) {                                          // a palm leaning out over the water
      var tx = cx - side * half * .55, ty = S - T * .36, hx = tx - side * 2.6, hy = ty - T * .3;
      out += '<path class="i-palm" d="M' + f(tx) + ' ' + f(ty) + 'Q' + f(tx - side * .4) + ' ' + f((ty + hy) / 2) + ' ' + f(hx) + ' ' + f(hy) + '"/>';
      out += '<path class="i-frond" d="M' + f(hx) + ' ' + f(hy) + 'q-2.6 -1.4 -5 1M' + f(hx) + ' ' + f(hy) + 'q2.8 -1.6 5.2 .8M' + f(hx) + ' ' + f(hy) + 'q-1 -2.4 -3.6 -2.6M' + f(hx) + ' ' + f(hy) + 'q1.4 -2.4 3.8 -2.2"/>';
    }
    /* a beach at the foot, rocks in the surf */
    var bx = cx - side * half * .45;
    out += '<path class="i-beach" d="M' + f(bx - half * .7) + ' ' + S + 'Q' + f(bx) + ' ' + f(S - 4.4) + ' ' + f(bx + half * .7) + ' ' + S + 'Z"/>';
    out += '<path class="i-spire" d="' + spires(rnd, cx + side * half * .2 - 4, cx + side * half * .2 + 6, cx + side * half * .3, 5, 2.4, 2, S) + '"/>';
    out += '<ellipse class="i-mist" cx="' + cx + '" cy="' + (S - .8) + '" rx="' + f(half + 5) + '" ry="1.2"/>';
    var d = 'M' + f(cx - half - 7) + ' ' + (S - .7);
    for (var x = cx - half - 2; x <= cx + half + 7; x += 5) d += 'Q' + f(x - 2.5) + ' ' + (S - 1.8) + ' ' + f(x) + ' ' + (S - .7);
    out += '<path class="i-surf" d="' + d + '"/>';
    var l = Math.min(cx - half, sx - 3) - 1, r = Math.max(cx + half, sx + 3) + 1;
    return { art: horizon(id, ISLE.w, S, out, true), land: [l, r, S - T - 2] };
  }
  /* the other islands: each its own kind of place, so the route reads as a voyage and not a row of
     the same rock. Same box, same pens; each returns its drawing and its land (left, right, top). */
  function shore(cx, half) {                                   // mist and surf at the foot, as on Elbaph
    var d = 'M' + f(cx - half - 6) + ' 33.3';
    for (var x = cx - half - 1; x <= cx + half + 6; x += 5) d += 'Q' + f(x - 2.5) + ' 32.2 ' + f(x) + ' 33.3';
    return '<ellipse class="i-mist" cx="' + f(cx) + '" cy="33.2" rx="' + f(half + 5) + '" ry="1.2"/><path class="i-surf" d="' + d + '"/>';
  }
  function palm(x, y, lean, h) {
    var hx = x + lean, hy = y - h;
    return '<path class="i-palm" d="M' + f(x) + ' ' + f(y) + 'Q' + f(x + lean * .2) + ' ' + f(y - h * .55) + ' ' + f(hx) + ' ' + f(hy) + '"/>' +
      '<path class="i-frond" d="M' + f(hx) + ' ' + f(hy) + 'q-2.8 -1.5 -5.4 1.1M' + f(hx) + ' ' + f(hy) + 'q3 -1.7 5.6 .9M' + f(hx) + ' ' + f(hy) +
      'q-1.1 -2.6 -3.9 -2.8M' + f(hx) + ' ' + f(hy) + 'q1.5 -2.6 4.1 -2.3"/>';
  }
  function house(x, y, w) {                                    // a whitewashed house with a red roof
    return '<rect class="i-wall" x="' + f(x) + '" y="' + f(y - w * .8) + '" width="' + f(w) + '" height="' + f(w * .8) + '"/>' +
      '<path class="i-roof" d="M' + f(x - .6) + ' ' + f(y - w * .78) + 'L' + f(x + w / 2) + ' ' + f(y - w * 1.38) + 'L' + f(x + w + .6) + ' ' + f(y - w * .78) + 'Z"/>';
  }
  function pine(x, y, h) {
    return '<path class="i-pine" d="M' + f(x) + ' ' + f(y - h) + 'L' + f(x + h * .34) + ' ' + f(y) + 'H' + f(x - h * .34) + 'Z"/>';
  }
  var ISLE_THEMES = {
    atoll: function (rnd) {                                    // a low sand cay with palms
      var out = '<path class="i-spire" d="' + spires(rnd, 40, 50, 46, 5, 2, 2, 34) + '"/>';
      out += '<path class="i-beach" d="M8 34Q14 27.6 30 27.4Q46 27.6 52 34Z"/>';
      out += '<path class="i-leaf" d="' + crown(29, 29.6, 13, 3.6, .8, 7, 4, rnd) + '"/><path class="i-leaf-lit" d="' + crown(27.4, 28.4, 8, 1.8, .4, 5, 3, rnd) + '"/>';
      out += palm(23, 29, -3, 12) + palm(31, 28.4, 2.4, 16) + palm(37.4, 29.4, 4, 10);
      return { art: out + shore(30, 20), land: [8, 52, 10] };
    },
    village: function (rnd) {                                  // a green hill with a few houses and a beach
      var out = '<path class="i-spire-far" d="' + spires(rnd, 12, 48, 32, 18, 5, 3, 34) + '"/>';
      out += '<path class="i-trunk-low" d="M11 34C14 26 20 17 30 15.6C40 16.4 46 25 49 34Z"/>';
      out += '<path class="i-leaf" d="' + crown(30, 24, 17, 8.6, 1.6, 9, 6, rnd) + '"/><path class="i-leaf-lit" d="' + crown(27.6, 19.6, 10, 3.6, .8, 6, 4, rnd) + '"/>';
      out += house(19.6, 26.4, 3.6) + house(25.4, 22.8, 3.8) + house(31.8, 20.6, 3.4) + house(36.6, 25.4, 3.6);
      out += '<path class="i-beach" d="M9 34Q17 30.2 27 31Q38 30.4 51 34Z"/>';
      return { art: out + shore(30, 20), land: [9, 51, 12] };
    },
    arch: function (rnd) {                                     // a rock with the sea running through it
      var out = '<path class="i-spire-far" d="' + spires(rnd, 10, 50, 28, 18, 4, 3, 34) + '"/>';
      out += '<path class="i-rock" fill-rule="evenodd" d="M11 34L13.4 22C14.6 16.4 19 12.4 25 12C31 11.6 37 13 41.4 17.4C45 21 46.6 27 48.6 34Z' +
        'M27.4 34L27.8 28.6C28.4 24.4 31 22.2 34 22.6C37 23.2 38.6 26 38.8 29.8L39 34Z"/>';
      out += '<path class="i-rock-shade" d="M39 18C43 21.4 45.4 27 47 34L41.6 34C41 28 40 23.4 36.4 19.6Z"/>';
      out += '<path class="i-crack" d="M18.6 20l1.2 4l-.8 4M24 15.4l.6 3.6"/>';
      out += '<path class="i-leaf" d="' + crown(27, 13.6, 12, 3.6, 1.6, 7, 5, rnd) + '"/><path class="i-leaf-lit" d="' + crown(25, 12, 7, 1.6, .6, 5, 3, rnd) + '"/>';
      out += '<path class="i-leaf" d="' + crown(15, 25, 3.2, 1.6, .6, 3, 2, rnd) + '"/>';
      return { art: out + shore(30, 19), land: [10, 50, 9] };
    },
    volcano: function (rnd) {                                  // a cone with a thread of smoke
      var out = '<path class="i-spire-far" d="' + spires(rnd, 8, 52, 30, 22, 4, 3, 34) + '"/>';
      out += '<path class="i-rock" d="M7 34L19.6 16.6Q22 13 24.6 12.6L35.4 12.6Q38 13 40.4 16.6L53 34Z"/>';
      out += '<path class="i-rock-shade" d="M35.6 13.2Q38 13.6 40.4 16.6L53 34L44 34L37 18Z"/>';
      out += '<ellipse class="i-crater" cx="30" cy="12.8" rx="5.4" ry="1"/>';
      out += '<path class="i-crack" d="M24 16.4l-1.4 5l.8 4.4M33 16l1 4.4"/>';
      out += '<path class="i-smoke" d="M29 11.4C27 8.6 30.6 6.6 28.8 3.2C27.6 1 29.4 -1 31.4 -1.6"/><path class="i-smoke i-smoke-2" d="M31.4 11.2C33 9.2 32.4 7.4 34.6 6"/>';
      out += '<path class="i-leaf" d="' + crown(14.4, 31, 6, 2.6, .6, 5, 3, rnd) + '"/><path class="i-leaf" d="' + crown(45, 31.4, 6.4, 2.4, .6, 5, 3, rnd) + '"/>';
      return { art: out + shore(30, 22), land: [7, 53, 2] };
    },
    twin: function (rnd) {                                     // one island split in two, a fall in the gap
      var out = '<path class="i-spire-far" d="' + spires(rnd, 10, 50, 30, 18, 4, 3, 34) + '"/>';
      out += '<path class="i-rock" d="M11 34L13 22C14 15 17 10 21.4 9.4C25.4 9.6 27.2 13 28 18L28.6 34Z"/>';
      out += '<path class="i-rock" d="M31.4 34L32 21C32.6 16.4 35 13.6 38.6 13.6C43 14 46 19 47.4 25L49 34Z"/>';
      out += '<path class="i-rock-shade" d="M24.6 11C26.8 13 27.6 16 28 18L28.6 34L25.4 34Z"/><path class="i-rock-shade" d="M43 15.6C45.6 18 46.8 21.6 47.4 25L49 34L45 34Z"/>';
      out += '<path class="i-leaf" d="' + crown(20.6, 10.6, 6.6, 2.8, 1, 5, 3, rnd) + '"/><path class="i-leaf" d="' + crown(38.8, 14.8, 7, 2.6, 1, 5, 3, rnd) + '"/>';
      out += '<g class="i-fall"><path d="M29 16.4h2L31.6 34h-3.2Z"/></g>';
      return { art: out + shore(30, 19), land: [10, 50, 8] };
    },
    snow: function (rnd) {                                     // a winter island: a white peak, pines at its foot
      var out = '<path class="i-spire-far" d="' + spires(rnd, 9, 51, 30, 20, 5, 3, 34) + '"/>';
      out += '<path class="i-rock" d="M9 34L16 24L20 22L26.6 8.6Q28.6 5.6 30.6 7L34 11.4L36.4 10.6L43 22L51 34Z"/>';
      out += '<path class="i-rock-shade" d="M30.6 7L34 11.4L36.4 10.6L43 22L51 34L42 34L35 17Z"/>';
      out += '<path class="i-snow" d="M23.8 14.2L26.6 8.6Q28.6 5.6 30.6 7L34 11.4L36.4 10.6L39.4 15.8L36.8 14.4L34.6 16.2L31.8 13.4L29 15.8L26.6 13.6Z"/>';
      out += pine(14, 33.4, 6) + pine(18.4, 33.4, 7.6) + pine(22, 33.6, 5.6) + pine(40.4, 33.6, 6.4) + pine(44.6, 33.4, 7.4);
      return { art: out + shore(30, 21), land: [9, 51, 5] };
    }
  };
  var ISLE_KINDS = ['atoll', 'village', 'arch', 'volcano', 'twin', 'snow', 'crag'];

  function horizon(id, w, h, body, near) {                     // the fade into the air, as on Elbaph; the nearer islands fade less
    var c = near ? 'i-hz-near' : 'i-hz';
    return '<linearGradient id="' + id + 'g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="' + h + '">' +
      '<stop offset=".25" class="' + c + '-top"/><stop offset="1" class="' + c + '-bot"/></linearGradient>' +
      '<mask id="' + id + '" maskUnits="userSpaceOnUse" x="-5" y="-5" width="' + (w + 10) + '" height="' + (h + 10) + '">' +
      '<rect x="-5" y="-5" width="' + (w + 10) + '" height="' + (h + 10) + '" fill="url(#' + id + 'g)"/></mask>' +
      '<g mask="url(#' + id + ')">' + body + '</g>';
  }

  /* ---------------- sea fog ----------------
     A strip of fog painted once into a canvas: fractal noise, stretched along the water the way sea
     fog lies, thick and billowing where it sits on the sea and thinning to wisps above. It tiles
     from side to side, so it can drift. White, so the theme sets how strong it shows. */
  var fogCache = {};
  function fogTexture(seed) {
    if (fogCache[seed] != null) return fogCache[seed];
    var w = 480, h = 64, c = document.createElement('canvas'), g = c.getContext && c.getContext('2d');
    if (!g) return (fogCache[seed] = '');
    c.width = w; c.height = h;
    var img = g.createImageData(w, h), px = img.data, rnd = mulberry32(seed), oct = [], o, x, y, i;
    for (o = 0; o < 5; o++) {
      var nx = 5 << o, ny = 2 << o, v = [];
      for (i = 0; i < nx * (ny + 1); i++) v.push(rnd());
      oct.push({ nx: nx, ny: ny, v: v, a: Math.pow(.55, o) });
    }
    function sm(t) { return t * t * (3 - 2 * t); }
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      var n = 0, tot = 0;
      for (o = 0; o < oct.length; o++) {
        var q = oct[o], fx = x / w * q.nx, fy = y / h * q.ny, ix = Math.floor(fx), iy = Math.floor(fy), tx = sm(fx - ix), ty = sm(fy - iy);
        var x0 = ix % q.nx, x1 = (ix + 1) % q.nx, r0 = iy * q.nx, r1 = (iy + 1) * q.nx;   // wraps in x, so the strip tiles
        var a = q.v[r0 + x0] + (q.v[r0 + x1] - q.v[r0 + x0]) * tx, b = q.v[r1 + x0] + (q.v[r1 + x1] - q.v[r1 + x0]) * tx;
        n += (a + (b - a) * ty) * q.a; tot += q.a;
      }
      n /= tot;
      var down = y / (h - 1);                                // 0 at the top of the bar, 1 on the water
      var dens = clamp((n - .64 + down * .56) * 2.3, 0, 1) * sm(clamp(down / .3, 0, 1));
      var k = (y * w + x) * 4;
      px[k] = px[k + 1] = px[k + 2] = 255; px[k + 3] = Math.round(Math.pow(dens, 1.25) * 255);
    }
    g.putImageData(img, 0, 0);
    return (fogCache[seed] = c.toDataURL());
  }

  /* ---------------- the voyage: the Sunny sails the top bar's bottom edge ----------------
     The sea is the bar's bottom border: two long swells of different length and speed added
     together, so it never quite repeats, running the full width of the bar. At the top of the page
     the bar carries the section names; as the reader scrolls they give way to the route: the ship,
     one island for each part of the page and a low haze over the sea ahead. Everything on the route
     is set by the scroll position alone (eased over real time, never latched), so scrolling back
     undoes it exactly: the ship sails back, the haze rolls back in over the islands ahead. */
  var SWELL = [[.85, TAU / 97, 1.2, 0], [.4, TAU / 41, -1.6, 1.7]];   // height (px), wavenumber, speed, phase
  function swell(x, t) {
    return SWELL[0][0] * Math.sin(SWELL[0][1] * x - SWELL[0][2] * t + SWELL[0][3]) +
           SWELL[1][0] * Math.sin(SWELL[1][1] * x - SWELL[1][2] * t + SWELL[1][3]);
  }

  /* the parts of the page after the cover, in page order, with the names the cover's eight links
     give them; the last island is Elbaph itself */
  var ROUTE = [['intro', 'Introduction'], ['library', 'The Owl Library'], ['sets', 'The verses'], ['pressure', 'The first world · gave in to pressure'],
    ['split', 'The second world · torn in two: jailbreak and hard negative'], ['behaviours-chapter', 'How models fail'], ['prophecy', 'The third world · foretold by small models'], ['conclusion', 'Conclusion']];
  var TRIG = .3,    // a part is reached when its top passes 30% down the window
      HOLD = .2,    // she lies alongside its island for the first fifth of the part, then sails on
      NEAR = .8,    // an island comes out of the haze over the last 0.8 window heights before its part is reached
      SWAP = .16;   // the section names give way to the route over the first 0.16 window heights of scroll

  function voyage(topbar) {
    var brand = topbar.querySelector('.brand'), sw = topbar.querySelector('.theme-switch'), topnav = topbar.querySelector('.topnav');
    if (!brand || !sw) return;
    var k = 'voy' + (++uid), STEP = 6, IDLE = .3, GAP = 3, FEATHER = 64, U = window.HARLEY_UI, root = document.documentElement;
    root.classList.add('creatures-isles');
    var host = make('svg', { 'class': 'voyage', 'aria-hidden': 'true', focusable: 'false' });
    topbar.insertBefore(host, topbar.firstChild);
    var defs = make('defs', {}, host);
    var wakeClip = make('rect', { x: 0, y: 0, width: 0, height: 200 }, make('clipPath', { id: k + 'w' }, defs));
    var above = make('path', {}, make('clipPath', { id: k + 's' }, defs));   // everything above the sea: hulls sink into it, nothing hangs below the bar
    /* where the route is longer than the bar, it runs under the bar's ends and fades out there */
    var laneFade = make('linearGradient', { id: k + 'lf', gradientUnits: 'userSpaceOnUse', x1: 0, y1: 0, x2: 1, y2: 0 }, defs);
    var fadeStops = [0, 0, 1, 1].map(function (o, i) { return make('stop', { offset: o, 'stop-color': '#fff', 'stop-opacity': i === 1 || i === 2 ? 1 : 0 }, laneFade); });
    var laneMask = make('mask', { id: k + 'lm', maskUnits: 'userSpaceOnUse', x: 0, y: -20, width: 1, height: 240 }, defs);
    var laneRect = make('rect', { x: 0, y: -20, width: 1, height: 240, fill: 'url(#' + k + 'lf)' }, laneMask);
    /* the haze: one low bank over the sea ahead, in the bar's own colour, densest on the water,
       with a soft leading edge */
    var hazeEdge = make('linearGradient', { id: k + 'he', gradientUnits: 'userSpaceOnUse', x1: 0, y1: 0, x2: 1, y2: 0 }, defs);
    make('stop', { offset: 0, 'stop-color': '#fff', 'stop-opacity': 0 }, hazeEdge);
    make('stop', { offset: 1, 'stop-color': '#fff' }, hazeEdge);
    var hazeMask = make('mask', { id: k + 'hm', maskUnits: 'userSpaceOnUse', x: 0, y: -20, width: 1, height: 240 }, defs);
    var hazeMaskRect = make('rect', { x: 0, y: -20, width: 1, height: 240, fill: 'url(#' + k + 'he)' }, hazeMask);

    var sky = make('path', { 'class': 'v-sky' }, host);   // the bar's own ground, down to the waves and no further: the sea is its lower edge
    var waves = make('path', { 'class': 'v-waves' }, host);
    var fade = make('linearGradient', { id: k + 'f', gradientUnits: 'userSpaceOnUse', x1: 0, y1: 0, x2: 1, y2: 0 }, defs);
    make('stop', { offset: 0, 'class': 'v-wake-ink', 'stop-opacity': 0 }, fade);   // the wake trails off toward the left edge
    make('stop', { offset: .55, 'class': 'v-wake-ink', 'stop-opacity': .35 }, fade);
    make('stop', { offset: 1, 'class': 'v-wake-ink' }, fade);
    var wake = make('path', { 'class': 'v-wake', stroke: 'url(#' + k + 'f)', 'clip-path': 'url(#' + k + 'w)' }, host);
    var afloat = make('g', { 'clip-path': 'url(#' + k + 's)' }, host);
    var route = make('g', { 'class': 'v-route' }, afloat);
    var haze = make('g', { 'class': 'v-haze', mask: 'url(#' + k + 'hm)' }, afloat);
    var TILE = 480, fogs = [[7121, 'fog-back', 5, 0], [3301, 'fog-front', 11, 177]].map(function (l, i) {   // seed, layer, drift (px per second), offset
      var pat = make('pattern', { id: k + 'fp' + i, patternUnits: 'userSpaceOnUse', x: 0, y: 0, width: TILE, height: 200 }, defs);   // one tile, repeated: no seams
      var im = make('image', { href: fogTexture(l[0]), x: 0, y: 0, width: TILE, height: 60, preserveAspectRatio: 'none' }, pat);
      return { rect: make('rect', { 'class': l[1], fill: 'url(#' + k + 'fp' + i + ')', x: 0, y: 0, width: 1, height: 1 }, haze), pat: pat, im: im, speed: l[2], off: l[3] };
    }), drift = 0;
    var ship = make('g', { 'class': 'v-ship' }, afloat);
    var flip = make('g', { 'class': 'v-flip' }, ship);
    make('rect', { x: SHIP.mid - 400, y: 0, width: 800, height: SHIP.water, fill: 'none' }, flip);   // centres the flip on the hull, not on the foam
    make('g', {}, flip).innerHTML = shipMarkup();
    var foam = make('g', { 'class': 'v-foam' }, flip);
    foam.innerHTML = '<path d="M160 634q-30 -18 -60 0M110 638q-36 -24 -80 -6"/><path class="v-foam-2" d="M50 640q-36 -18 -72 0"/><path d="M540 636q24 -30 60 -24M580 640q18 -18 48 -18"/>';
    var marks = make('g', { 'class': 'v-marks' }, host);   // one short dash on the sea line for each part, like the steps of a progress bar

    /* each part has a real link: over its dash always, so any part can be reached from here, and
       over its island too once the island is out of the haze */
    var nav = document.createElement('nav');
    nav.className = 'isles'; nav.setAttribute('aria-label', 'Sections');
    topbar.insertBefore(nav, sw);
    var isles = ROUTE.map(function (r, j) {
      var big = j === ROUTE.length - 1, d;
      if (big) d = { art: islandMarkup(), land: [6, 146, 4] };
      else if (ISLE_KINDS[j] === 'crag') d = isleMarkup(mulberry32(2203 + j * 97), ISLE_SHAPES[j]);
      else { d = ISLE_THEMES[ISLE_KINDS[j]](mulberry32(2203 + j * 97)); d.art = horizon('isle' + (++uid), ISLE.w, ISLE.sea, d.art, true); }
      var g = make('g', { 'class': 'isle' + (big ? ' isle-end' : '') }, route);
      var art = make('g', { 'class': 'isle-art', opacity: 0 }, g);
      art.innerHTML = d.art;
      var dash = make('line', { 'class': 'v-mark' }, marks);
      var a = document.createElement('a');
      a.className = 'isle-link'; a.href = '#' + r[0]; a.setAttribute('aria-label', r[1]);
      nav.appendChild(a);
      function tip() {
        g.classList.add('hot'); dash.classList.add('hot');
        if (!U || !U.showTip) return;
        var b = a.getBoundingClientRect(), t = document.querySelector('.tooltip');
        var dot = r[1].indexOf(' · ');                       // a world's long name: the world in bold, its meaning under it
        U.showTip(dot < 0 ? '<b>' + r[1] + '</b>' : '<b>' + r[1].slice(0, dot) + '</b><br>' + r[1].slice(dot + 3), b.left + b.width / 2, b.bottom);
        if (t) t.style.top = f(Math.max(b.bottom, topbar.getBoundingClientRect().bottom) + 8) + 'px';   // under the bar, never over the route
      }
      function untip() { g.classList.remove('hot'); dash.classList.remove('hot'); if (U && U.hideTip) U.hideTip(); }
      a.addEventListener('mouseenter', tip); a.addEventListener('focus', tip);
      a.addEventListener('mouseleave', untip); a.addEventListener('blur', untip);
      return { el: document.getElementById(r[0]), g: g, art: art, dash: dash, a: a, h: big ? 100 : ISLE.sea, k: big ? 1 : ISLE.k, land: d.land,
        L: 0, top: Infinity, clear: 0, shown: -1, open: null, cur: null };
    });
    var N = isles.length;

    /* the route, in px from the start of the lane: stop 0 is the harbour, stop j + 1 lies just short
       of island j, so she comes alongside it with her bow to its shore; legs are of equal length.
       Where the bar is too short for every island, they are drawn smaller, and failing that the
       route runs longer than the bar and slides under it, keeping her and the island ahead in view. */
    var W = 0, Hp = 0, laneX = 0, lane = 0, waterY = 0, s = .45, si = .5, Ws = 0, D = 0, routeLen = 0, windowed = false, sailing = false, cam = 0, headers = false;
    var dirty = true, pend = 0, yAim = 0, yNow = 0, voy = 0, facing = 1, sea = 0, flow = IDLE, idleAt = 0, raf = 0, last = 0, drawn = 0, cur = -2, swap = -1, hazeU = 0, placed = '';

    function layout() {
      var tb = topbar.getBoundingClientRect(), b = brand.getBoundingClientRect(), i, j, need = 0;
      Hp = topbar.clientHeight;                              // the padding box; the border row sits just below it
      W = Math.round(tb.width);
      headers = !!topnav && getComputedStyle(topnav).display !== 'none';
      var pad = W < 560 ? 8 : 18;                            // on a phone the lane is short, so she keeps closer to the owl and the switch
      laneX = b.right - tb.left + pad;
      lane = Math.floor(sw.getBoundingClientRect().left - tb.left - pad - laneX);
      sailing = lane >= 72;
      ship.style.display = route.style.display = haze.style.display = marks.style.display = sailing ? '' : 'none';
      nav.hidden = !sailing;
      host.setAttribute('viewBox', '0 0 ' + W + ' ' + (Hp + 1));
      waterY = Hp - .4;
      placed = ''; swap = -1;
      [hazeMask, hazeMaskRect].forEach(function (n) { n.setAttribute('width', W + 20); });
      fogs.forEach(function (l, li) {                        // the fog fills the lane and runs on under the switch
        var top = li ? 2 : -1, ht = Math.round(waterY + 1 - top);
        l.rect.setAttribute('x', f(laneX)); l.rect.setAttribute('y', top); l.rect.setAttribute('width', f(W - laneX)); l.rect.setAttribute('height', ht);
        l.pat.setAttribute('y', top); l.pat.setAttribute('height', ht); l.im.setAttribute('height', ht);
      });
      if (sailing) {
        s = Hp * (lane < 150 ? .5 : .6) / SHIP.water; Ws = SHIP.w * s;
        var base = Hp * .88 / 100, sizes = W < 560 ? [.8, .7] : [1, .86, .74];
        for (i = 0; i < sizes.length; i++) {
          si = base * sizes[i]; need = 0;
          for (j = 0; j < N - 1; j++) need = Math.max(need, Ws + GAP + (isles[j].land[1] - isles[j].land[0]) * si * isles[j].k + GAP + 12);
          D = (lane - Ws - GAP - (150 - isles[N - 1].land[0]) * si) / N;
          if (D >= need) break;
        }
        windowed = D < need;
        if (windowed) D = need;
        for (j = 0; j < N; j++) isles[j].L = (j + 1) * D + Ws + GAP - isles[j].land[0] * si * isles[j].k;
        routeLen = isles[N - 1].L + 150 * si;
        if (windowed) {
          var e = Math.min(.3, 22 / lane);
          laneFade.setAttribute('x1', laneX); laneFade.setAttribute('x2', laneX + lane);
          fadeStops[1].setAttribute('offset', f(e * 100) / 100); fadeStops[2].setAttribute('offset', f((1 - e) * 100) / 100);
          [laneMask, laneRect].forEach(function (n) { n.setAttribute('x', laneX); n.setAttribute('width', lane); });
          route.setAttribute('mask', 'url(#' + k + 'lm)');
        } else route.removeAttribute('mask');
      }
      measure();
      settle();
    }
    function right(o) { return o.L + o.land[1] * si * o.k; }   // the far shore of an island, along the route

    /* where the reader is: the tops of the parts, in page coordinates, read on every scroll */
    function measure() {
      for (var j = 0; j < N; j++) isles[j].top = isles[j].el ? isles[j].el.getBoundingClientRect().top + scrollY : Infinity;
      var max = document.documentElement.scrollHeight - innerHeight;
      yAim = scrollY + innerHeight * TRIG;
      if (max > 0 && scrollY >= max - 2) yAim = Math.max(yAim, isles[N - 1].top);   // the foot of the page counts as the conclusion
    }
    /* everything the bar shows follows from one number, y (the reading line in page px): */
    function apply(y) {
      var ih = innerHeight, c = -1, j, o;
      for (j = 0; j < N; j++) if (isles[j].top <= y) c = j;
      var from = c < 0 ? ih * TRIG : isles[c].top, to = c + 1 < N ? isles[c + 1].top : from;
      var q = to > from ? clamp((y - from) / (to - from), 0, 1) : 0;
      voy = c + 1 + (c + 1 < N ? clamp((q - HOLD) / (1 - HOLD), 0, 1) : 0);
      for (j = 0; j < N; j++) isles[j].clear = clamp(1 - (isles[j].top - y) / (NEAR * ih), 0, 1);
      /* the haze's edge: just past the last island that is clear, rolling over the next as it comes out */
      for (j = 0; j < N && isles[j].clear >= 1; j++);
      var back = j === 0 ? Ws + 26 : right(isles[j - 1]) + 4;
      if (j === N) hazeU = routeLen + lane + FEATHER;
      else {                                                 // while she sails the leg the fog gives way slowly ahead of her, then rolls off the island as its part nears
        var shore0 = isles[j].L + isles[j].land[0] * si * isles[j].k - 4;
        var creep = back + .8 * Math.max(0, shore0 - back) * clamp(voy - j, 0, 1);
        hazeU = Math.max(creep, back + isles[j].clear * (right(isles[j]) + 4 - back));
      }
      for (j = 0; j < N; j++) {                              // an island ahead is in the haze; the one the reader is in is at full strength;
        o = isles[j];                                        // those behind are quieter, and the current one quietens as the next comes out
        var op = o.clear * (j === N - 1 ? 1 : 1 - .25 * isles[j + 1].clear);
        if (Math.abs(op - o.shown) > .004 || (op === 0) !== (o.shown === 0)) { o.art.setAttribute('opacity', op.toFixed(3)); o.shown = op; }
        var open = o.clear >= .5;
        if (open !== o.open) { o.open = open; o.g.classList.toggle('open', open); placed = ''; }
      }
      if (c !== cur) {
        cur = c;
        isles.forEach(function (o, j) {
          var on = j === c;
          if (on === o.cur) return;
          o.cur = on; o.dash.classList.toggle('current', on);
          if (on) o.a.setAttribute('aria-current', 'location'); else o.a.removeAttribute('aria-current');
        });
      }
      /* at the top of the page the bar keeps its section names; they give way to the route as the
         reader scrolls, and come back on the way up */
      var m = headers ? clamp((y - ih * TRIG) / (ih * SWAP), 0, 1) : 1;
      if (Math.abs(m - swap) > .002 || (m === 1) !== (swap === 1) || (m === 0) !== (swap === 0)) {
        swap = m;
        route.style.opacity = haze.style.opacity = marks.style.opacity = f(m * 1000) / 1000;
        nav.style.visibility = m > .5 ? '' : 'hidden';
        if (topnav) {
          topnav.style.opacity = headers ? f((1 - m) * 1000) / 1000 : '';
          topnav.style.transform = headers && m ? 'translateY(' + f(-6 * m) + 'px)' : '';
          topnav.style.visibility = headers && m > .5 ? 'hidden' : '';
        }
      }
    }
    function draw() {
      var x, y, px = -STEP, py = waterY + swell(px, sea), d = 'M' + f(px) + ' ' + f(py);
      for (x = 0; x <= W + STEP; x += STEP) {                // quadratic through the midpoints: smooth, no corners
        y = waterY + swell(x, sea);
        d += 'Q' + f(px) + ' ' + f(py) + ' ' + f((px + x) / 2) + ' ' + f((py + y) / 2);
        px = x; py = y;
      }
      waves.setAttribute('d', d); wake.setAttribute('d', d);
      d += 'L' + f(px) + ' -9L' + f(-STEP) + ' -9Z';
      above.setAttribute('d', d); sky.setAttribute('d', d);
      if (!sailing) { wakeTo(voy / N * W); return; }
      var u = voy * D;                                       // her stern, along the route
      cam = windowed ? clamp(u + Ws * .5 - lane * .36, 0, Math.max(0, routeLen - lane)) : 0;
      var x0 = laneX + u - cam, xc = x0 + SHIP.mid * s, half = SHIP.w * s * .3;
      var tilt = clamp(Math.atan2(swell(xc + half, sea) - swell(xc - half, sea), 2 * half) * 180 / Math.PI * 1.5, -3.5, 3.5);
      ship.setAttribute('transform', 'translate(' + f(x0) + ' ' + f(waterY - SHIP.water * s + .8 * swell(xc, sea)) + ') rotate(' + f(tilt) +
        ' ' + f(SHIP.mid * s) + ' ' + f(SHIP.water * s) + ') scale(' + s.toFixed(4) + ')');
      var hx = laneX + hazeU - cam;
      hazeEdge.setAttribute('x1', f(hx)); hazeEdge.setAttribute('x2', f(hx + FEATHER));
      fogs.forEach(function (l) { l.pat.setAttribute('x', f(-((drift * l.speed + l.off) % TILE))); });
      var key = f(cam) + '|' + W + '|' + Hp;
      if (key !== placed) { placed = key; isles.forEach(place); }
      isles.forEach(function (o) {                           // the dashes ride the swell
        var cx = laneX + o.L + (o.land[0] + o.land[1]) / 2 * si * o.k - cam, yy = f(waterY + swell(cx, sea) + .4);
        o.dash.setAttribute('x1', f(cx - 4.5)); o.dash.setAttribute('x2', f(cx + 4.5)); o.dash.setAttribute('y1', yy); o.dash.setAttribute('y2', yy);
      });
      wakeTo(x0 + 60 * s);
    }
    /* the drawing, and its link: a band the full height of the bar standing on the part's dash, so
       the name comes up as soon as the pointer crosses into it, wide enough to find and never into
       the next one's */
    function place(o) {
      var sc = si * o.k, x = laneX + o.L - cam, top = waterY - o.h * sc;
      o.g.setAttribute('transform', 'translate(' + f(x) + ' ' + f(top) + ') scale(' + sc.toFixed(4) + ')');
      var l = x + o.land[0] * sc, r = x + o.land[1] * sc, cx = (l + r) / 2;
      var wd = Math.min(D - 6, Math.max(32, D * .45, o.open ? r - l + 6 : 0));
      var out = windowed && (cx < laneX + 8 || cx > laneX + lane - 8);
      var a0 = Math.max(laneX - 6, cx - wd / 2), a1 = Math.min(laneX + lane + 6, cx + wd / 2);   // never over the owl or the switch
      o.a.style.left = f(a0) + 'px'; o.a.style.top = '0px';
      o.a.style.width = f(Math.max(0, a1 - a0)) + 'px'; o.a.style.height = f(waterY + 2) + 'px';
      o.a.style.visibility = out ? 'hidden' : '';
    }
    function wakeTo(x) {                                     // from the left edge to the stern, fading out behind her
      wakeClip.setAttribute('width', f(Math.max(0, x)));
      fade.setAttribute('x2', f(Math.max(1, x)));
    }
    function settle() { yNow = yAim; apply(yNow); draw(); }
    function frame(now) {
      var fresh = dirty;
      if (dirty) { dirty = false; measure(); }
      var real = Math.min(1, (now - last) / 1000), dt = Math.min(.1, real), d = yAim - yNow, moving = Math.abs(d) > 1.5;
      last = now;
      if (d) yNow = Math.abs(d) < .5 ? yAim : yNow + d * (1 - Math.exp(-real / .3));   // eased over real time, however slow the frames
      if (d || fresh) apply(yNow);
      if (moving) {
        var dir = d > 0 ? 1 : -1;
        if (dir !== facing) { facing = dir; flip.classList.toggle('astern', dir < 0); }
        idleAt = now + 700; ship.classList.add('under-way');
      } else if (idleAt && now > idleAt) {
        idleAt = 0; ship.classList.remove('under-way');
        if (voy < .05 && facing < 0) { facing = 1; flip.classList.remove('astern'); }   // back in port, she turns about
      }
      flow += ((idleAt ? 1 : IDLE) - flow) * (1 - Math.exp(-dt / .8));
      sea += dt * flow; drift += dt;                         // the fog drifts in place; where it lies is the scroll's business
      if (d || now - drawn > 32) { draw(); drawn = now; }   // at anchor the sea is fine at 30 fps
      raf = requestAnimationFrame(frame);
    }
    /* the tops are read in the frame after a scroll, once the page's own scroll handlers have laid
       the cover out, and again whenever the page changes height (the book, the figures) */
    function aim() {
      dirty = true;
      if (still) { if (!pend) pend = requestAnimationFrame(function () { pend = 0; dirty = false; measure(); settle(); }); return; }
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    }

    layout(); aim();
    addEventListener('scroll', aim, { passive: true });
    addEventListener('resize', function () { layout(); aim(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { layout(); aim(); });
    if ('ResizeObserver' in window) new ResizeObserver(aim).observe(document.querySelector('main') || document.body);
  }

  /* ---------------- the serpent from the Elbaph mural, swimming around the rings ----------------
     Drawn the way the mural draws its dragons: a flat body with a comb of spines behind the head,
     a blank round white eye, a white mouth of round teeth, a pale band of herringbone that
     starts at the snout, runs through the eye and keeps going all the way down, and small
     crosses in pairs either side of it down the thick of the body. The skull
     narrows into the neck, and from there it tapers in one long sweep: like Jormungandr it is
     long, the tail a thread half way round the rings. One lap takes 90 seconds. */
  var HEAD =
    '<path class="sp-horn" d="M2 -5C-1 -10 -5 -12.5 -10 -12.5M6 -6.2C4 -11.6 1 -14.6 -3.6 -15.6"/>' +
    '<path class="sp-skin" d="M-10 -4C-5 -4.1 0 -7.2 5 -7.9C9 -8.5 11 -8.1 14 -6.8C18.6 -5.4 22.2 -3.6 22.8 -1.4C23 -.4 22.4 0 21.4 .1L6 .9L6 1.6L20.4 4.2C21.4 5.4 20.6 7.2 18 7.6C11 8.4 5 8 1 6.8C-3 5.4 -6 4.1 -10 4Z"/>' +
    '<path class="sp-mouth" d="M6 .9L21.4 .1C21.6 1.6 21.2 3.2 20.4 4.2L6 1.6Z"/>' +
    '<g class="sp-teeth"><circle cx="10" cy="1.2" r=".9"/><circle cx="13.6" cy="1" r=".9"/><circle cx="17.2" cy=".8" r=".9"/>' +
      '<circle cx="11.6" cy="2.3" r=".85"/><circle cx="15.2" cy="3" r=".85"/><circle cx="18.6" cy="3.6" r=".85"/></g>' +
    '<circle class="sp-eye" cx="8" cy="-3.6" r="2.5"/>';
  var BAND = .3;   // the band's half-width, as a share of the body's
  function chevron(cx, cy, tx, ty, h) {      // a herringbone stitch across the band, pointing at the head
    return 'M' + f(cx - ty * h - tx * h * .9) + ' ' + f(cy + tx * h - ty * h * .9) + 'L' + f(cx + tx * h * .3) + ' ' + f(cy + ty * h * .3) +
           'L' + f(cx + ty * h - tx * h * .9) + ' ' + f(cy - tx * h - ty * h * .9);
  }
  function headBand() {                      // the band rises from the neck to the eye and runs out along the snout
    var up = [], lo = [], ch = '', x, y, h, dy;
    function cy(x) { var u = clamp((x + 9) / 16, 0, 1); return -3.6 * u * u * (3 - 2 * u) + (x > 7 ? .07 * (x - 7) : 0); }
    function hw(x) { return x < 13 ? 1.28 : 1.28 * (1 - Math.pow((x - 13) / 7.6, 2)); }
    for (x = -10.6; x <= 20.6; x += .8) { y = cy(x); h = Math.max(0, hw(x)); up.push(f(x) + ' ' + f(y - h)); lo.unshift(f(x) + ' ' + f(y + h)); }
    for (x = -7.6; x < 19; x += 3.4 * hw(x)) {
      if (x > 4.6 && x < 11.4) continue;     // not across the eye
      y = cy(x); dy = cy(x + .1) - y; h = 10 / Math.sqrt(1 + 100 * dy * dy);
      if (hw(x) > .5) ch += chevron(x, y, h / 10, h * dy, hw(x));
    }
    return '<path class="sp-band" d="M' + up.join('L') + 'L' + lo.join('L') + 'Z"/><path class="sp-chev" d="' + ch + '"/>';
  }

  function serpent(host, opts) {
    opts = opts || {};
    var CX = opts.cx || 240, CY = opts.cy || 240, R = opts.r || 245;
    var N = 140, SPAN = 3.1, LAP = 90, WAVE = 3.4, KW = 3.6, ARC = SPAN * R;
    var g = make('g', { 'class': 'mural-serpent', 'aria-hidden': 'true' }, host);
    var spines = make('path', { 'class': 'sp-spines' }, g);
    var body = make('path', { 'class': 'sp-skin' }, g);
    var band = make('path', { 'class': 'sp-band' }, g);
    var chev = make('path', { 'class': 'sp-chev' }, g);
    var stars = make('path', { 'class': 'sp-stars' }, g);
    var head = make('g', { 'class': 'sp-head' }, g);
    head.innerHTML = HEAD.replace('<circle class="sp-eye"', headBand() + '<circle class="sp-eye"');
    var P = [], T = [], Nn = [], W = [], i;
    for (i = 0; i <= N; i++) { P.push([0, 0]); T.push([0, 0]); Nn.push([0, 0]); W.push(0); }

    function width(s) { return 4.2 * (1 - s) * (1 - s) + .25; }   // half-width: as wide as the back of the skull, then one long taper
    function at(arr, s) { return arr[Math.round(s * N)]; }
    function smooth(pts) {
      var d = 'M' + f(pts[0][0]) + ' ' + f(pts[0][1]);
      for (var j = 1; j < pts.length - 1; j++) {
        d += 'Q' + f(pts[j][0]) + ' ' + f(pts[j][1]) + ' ' + f((pts[j][0] + pts[j + 1][0]) / 2) + ' ' + f((pts[j][1] + pts[j + 1][1]) / 2);
      }
      var z = pts[pts.length - 1];
      return d + 'L' + f(z[0]) + ' ' + f(z[1]);
    }

    function draw(t) {
      var th = (opts.angle != null ? opts.angle : -.9) + TAU * t / LAP + .04 * Math.sin(t * .37);
      for (i = 0; i <= N; i++) {
        var s = i / N, a = th - s * SPAN, r = R + (.8 + 2.6 * s) * Math.sin(KW * TAU * s - TAU * t / WAVE);
        P[i][0] = CX + r * Math.cos(a); P[i][1] = CY + r * Math.sin(a); W[i] = width(s);
      }
      for (i = 0; i <= N; i++) {
        var p = P[Math.max(0, i - 1)], q = P[Math.min(N, i + 1)], tx = p[0] - q[0], ty = p[1] - q[1], L = Math.sqrt(tx * tx + ty * ty) || 1;
        tx /= L; ty /= L; T[i][0] = tx; T[i][1] = ty;
        var nx = -ty, ny = tx;                                   // pick the normal that points away from the centre
        if (nx * (P[i][0] - CX) + ny * (P[i][1] - CY) < 0) { nx = -nx; ny = -ny; }
        Nn[i][0] = nx; Nn[i][1] = ny;
      }
      var left = [], right = [];
      for (i = 0; i <= N; i++) {
        left.push([P[i][0] + Nn[i][0] * W[i], P[i][1] + Nn[i][1] * W[i]]);
        right.unshift([P[i][0] - Nn[i][0] * W[i], P[i][1] - Nn[i][1] * W[i]]);
      }
      body.setAttribute('d', smooth(left.concat(right)) + 'Z');

      var sp = '', s2, c, n, tt, w, len;
      for (s2 = .03; s2 < .24; s2 += 7.4 / ARC) {               // the comb only runs down the neck and shoulders, shrinking as it goes
        c = at(P, s2); n = at(Nn, s2); tt = at(T, s2); w = at(W, s2); len = 1 + 3.4 * Math.pow(1 - s2 / .24, 1.1);
        sp += 'M' + f(c[0] + n[0] * (w - 1.5)) + ' ' + f(c[1] + n[1] * (w - 1.5)) +
              'L' + f(c[0] + n[0] * (w + len) - tt[0] * len * 1.25) + ' ' + f(c[1] + n[1] * (w + len) - tt[1] * len * 1.25);
      }
      spines.setAttribute('d', sp);

      var bl = [], br = [];                                    // the band runs nose to tail, narrowing with the body
      for (i = 0; i <= N; i++) {
        w = W[i] * BAND;
        bl.push([P[i][0] + Nn[i][0] * w, P[i][1] + Nn[i][1] * w]);
        br.unshift([P[i][0] - Nn[i][0] * w, P[i][1] - Nn[i][1] * w]);
      }
      band.setAttribute('d', smooth(bl.concat(br)) + 'Z');
      var ch = '';
      for (s2 = 12.2 / ARC; (w = width(s2) * BAND) > .5; s2 += 3.4 * w / ARC) {   // stitches until the band is too thin to hold them
        c = at(P, s2); tt = at(T, s2);
        ch += chevron(c[0], c[1], tt[0], tt[1], w);
      }
      chev.setAttribute('d', ch);
      var st = '', side, x0, y0, e;
      for (s2 = .03 + 1.5 * 7.4 / ARC; s2 < .42; s2 += 4 * 7.4 / ARC) {   // small crosses in pairs, one each side of the band, between the spines
        c = at(P, s2); n = at(Nn, s2); tt = at(T, s2); w = at(W, s2); e = Math.min(.55, w * .17);
        var ux = (tt[0] + n[0]) * e, uy = (tt[1] + n[1]) * e, vx = (tt[0] - n[0]) * e, vy = (tt[1] - n[1]) * e;   // square to the body, wherever it turns
        for (side = -1; side <= 1; side += 2) {
          x0 = c[0] + n[0] * w * .64 * side; y0 = c[1] + n[1] * w * .64 * side;
          st += 'M' + f(x0 - ux) + ' ' + f(y0 - uy) + 'L' + f(x0 + ux) + ' ' + f(y0 + uy) + 'M' + f(x0 - vx) + ' ' + f(y0 - vy) + 'L' + f(x0 + vx) + ' ' + f(y0 + vy);
        }
      }
      stars.setAttribute('d', st);

      var h0 = P[0], ang = Math.atan2(P[0][1] - P[2][1], P[0][0] - P[2][0]) * 180 / Math.PI;   // aimed along the neck, so the skull's band meets the body's
      head.setAttribute('transform', 'translate(' + f(h0[0]) + ' ' + f(h0[1]) + ') rotate(' + f(ang) + ') scale(1.02)');
    }

    var on = true, raf = 0, t0 = performance.now();
    function frame(now) { draw((now - t0) / 1000); raf = on ? requestAnimationFrame(frame) : 0; }
    draw(0);
    if (still) return g;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        on = es[0].isIntersecting;
        if (on && !raf) raf = requestAnimationFrame(frame);
      }).observe(host);
    }
    raf = requestAnimationFrame(frame);
    return g;
  }

  window.HarleyCreatures = { shipMarkup: shipMarkup, islandMarkup: islandMarkup, serpent: serpent, voyage: voyage };
  /* <script src="creatures.js" data-parts="voyage"> picks which to bring to life; both by default */
  var parts = ((document.currentScript && document.currentScript.getAttribute('data-parts')) || 'voyage serpent').split(/\s+/);
  var bar = document.querySelector('.topbar'), rings = document.getElementById('rings'), root = document.documentElement;
  if (still) root.classList.add('creatures-still');
  if (bar && parts.indexOf('voyage') >= 0) { root.classList.add('creatures-voyage'); voyage(bar); }
  if (calm) return;
  if (rings && parts.indexOf('serpent') >= 0) { root.classList.add('creatures-serpent'); serpent(rings); }
})();
