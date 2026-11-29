/* HARLEY: the pictures on the chapter openers.

   Five of the six are sections of one wall painting, in sepia ink and brown marker washes on a wall that glows
   amber: the three worlds (I, II, III), the knotted serpent (how models fail) and the great tree with its ship
   (the conclusion). They are painted in tools/mural/ (the hand of the release video) and shipped as images,
   assets/img/mural/NAME.webp and NAME-s.webp: each holds its own section only, with a margin of bare wall to its
   left, at two sizes for srcset. Here they are hung: the section stands at the right of the opener and comes up
   out of the dark beside the chapter's words (mural.css), and it pans a little as the opener crosses the window
   (--par, set by story.js). The tree's picture holds still, because Biblo sleeps on its ground (biblo.js draws
   him into the slot, rect.m-biblo, that is laid here over the picture's ground line).

   The sixth, the owl's library, is laid out here in SVG: Biblo seated large behind his desk before a tall case of
   books. The case and the desk are painted in the same hand (tools/mural/library.js) and shipped as images;
   mural.js measures where the chapter's words are set and places them clear of them (to the right of the words
   on a wide screen, above them on a phone), with the slot biblo.js draws him into. Its layers drift against
   each other on --par. */
(function () {
  'use strict';
  function f(x) { return (Math.round(x * 10) / 10).toString(); }
  var IMG = 'assets/img/mural/';

  /* ---------- the owl's library ----------
     B is the clear part of the page: x0..x1, y0..y1, its centre cx, cy and size w, h; W, H the whole opener;
     u the unit of line; tall true on a phone. Returns its layers, far to near: { d: drift in px, o: opacity, html }. */
  // a painted picture laid into a box that clips it (x, y, w, h), the picture itself at (ix, iy) iw x ih
  function picture(src, x, y, w, h, ix, iy, iw, ih) {
    return '<svg x="' + f(x) + '" y="' + f(y) + '" width="' + f(Math.max(0, w)) + '" height="' + f(Math.max(0, h)) + '" overflow="hidden">' +
      '<image href="' + IMG + src + '" x="' + f(ix - x) + '" y="' + f(iy - y) + '" width="' + f(iw) + '" height="' + f(ih) + '" preserveAspectRatio="none"/></svg>';
  }
  /* The verses: Biblo, the owl who keeps the library, seated large behind his desk with the Harley open on it,
     before one tall case of books. He is drawn live by biblo.js into the slot left for him (rect.m-biblo), behind
     the desk's edge, his body hidden below it. */
  function library(B) {
    var u = B.u, cw = Math.min(B.w * (B.tall ? 0.62 : 0.8), 400 * u), x = B.cx - cw / 2;
    var top = B.tall ? B.y0 : -80, foot = B.tall ? B.y1 : B.H + 80;
    // the case (painted 400 x 1600, its frame at the picture's sides), as wide as cw, centred on the space it fills
    var ch = cw * 4, kase = picture('bookcase.webp', x - 2, top, cw + 4, foot - top, x, (top + foot) / 2 - ch / 2, cw, ch);
    // his box is 1200 x 1370 owl units, the desk's edge 1350 units down it; as big as the clear part of the page allows
    var w = Math.min(B.w * (B.tall ? 0.9 : 1.1), (B.tall ? B.h : Math.min(B.H - 96 * u, B.H * 0.8) - B.y0 - 34 * u) * 1200 / 1370), h = w * 1370 / 1200;
    var deskY = B.tall ? B.y1 - h * 20 / 1370 : Math.min(B.H - 96 * u, Math.max(B.y0 + h * 0.985, B.H * 0.8)), y = deskY - h * 1350 / 1370, ox = B.cx - w / 2;
    var slot = '<rect class="m-biblo" data-pose="seated" x="' + f(ox) + '" y="' + f(y) + '" width="' + f(w) + '" height="' + f(h) + '" fill="none"/>';
    // the desk (painted 1700 x 420, its top edge 8 down and its left end 8 in): a dark slab with a pale edge,
    // running off the right of the page
    var dx0 = B.tall ? B.x0 : Math.max(B.x0 + 4 * u, B.cx - w * 0.58), dyB = B.tall ? B.y1 + 4 : B.H + 20;
    var desk = picture('desk.webp', dx0 - 8 * u, deskY - 8 * u, B.W + 20 - dx0 + 8 * u, dyB - deskY + 8 * u, dx0 - 8 * u, deskY - 8 * u, 1700 * u, 420 * u);
    return [{ d: 22, o: 0.42, html: kase }, { d: -12, o: 1, html: desk + slot }];
  }

  /* ---------- the five sections of the wall ---------- */
  // the pictures are 1320 x 1350 (and 2376 x 2430): wall x 1080..2400, the section's own study frame from x 1380, y 10
  var WALLS = { sun: 'world-1', rift: 'world-2', dawn: 'world-3', beasts: 'serpent', tree: 'tree' };
  // a picture repainted under the same name gets a version here, so browsers that kept the old one fetch it again
  var VER = { beasts: 6 };
  var SEC = { x0: -300, w: 1320, y0: -10, h: 1350 };
  // where Biblo sleeps on the tree's picture, in its study frame (tools/mural/tree.js, TREE_OWL): beside the roots,
  // on the ground line
  var TREE_OWL = { x0: 802, x1: 972, ground: 1118 };
  function hang(node, name) {
    if (node._hung) return;
    node._hung = true;
    node.classList.add('wall');
    var top = name === 'beasts' || name === 'tree';            // on a phone these two stand above the words, whole
    if (top) node.classList.add('top');
    if (name === 'tree') node.classList.add('still');
    var src = IMG + WALLS[name], v = VER[name] ? '?v=' + VER[name] : '';
    node.innerHTML = '<div class="m-wall"><div class="m-sec"><img src="' + src + '-s.webp' + v + '" srcset="' + src + '-s.webp' + v + ' 1320w, ' + src + '.webp' + v + ' 2376w" sizes="' +
      (top ? '(max-width: 700px) 100vw, ' : '') + '(min-aspect-ratio: 25/14) 56vw, 100vh" alt="" width="1320" height="1350" decoding="async"></div></div>';
  }
  // the tree: Biblo's slot on the picture's ground line, measured off the picture where it hangs now
  function seat(node) {
    var img = node.querySelector('.m-wall img');
    if (!img) return;
    var nr = node.getBoundingClientRect(), r = img.getBoundingClientRect();
    if (!r.width || !r.height) return;
    var sx = r.width / SEC.w, sy = r.height / SEC.h, X = function (x) { return r.left - nr.left + (x - SEC.x0) * sx; }, Y = function (y) { return r.top - nr.top + (y - SEC.y0) * sy; };
    var ow = (TREE_OWL.x1 - TREE_OWL.x0) * sx, oh = ow * 1670 / 1700, x = X(TREE_OWL.x0), y = Y(TREE_OWL.ground) - oh * 0.977;
    var key = [f(x), f(y), f(ow)].join(':');
    if (node._seat === key) return;
    node._seat = key;
    // a new svg each time, not new contents: biblo.js watches the node's own children
    var old = node.querySelector('svg.m-seat'), svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'm-seat'); svg.setAttribute('focusable', 'false');
    svg.innerHTML = '<g class="m-layer" style="--d:0"><rect class="m-biblo" data-pose="asleep" x="' + f(x) + '" y="' + f(y) + '" width="' + f(ow) + '" height="' + f(oh) + '" fill="none"/></g>';
    if (old) node.replaceChild(svg, old); else node.appendChild(svg);
  }

  /* ---------- putting a scene on its page ---------- */
  function paint(node) {
    var W = node.clientWidth, H = node.clientHeight, name = node.getAttribute('data-scene');
    if (WALLS[name]) { hang(node, name); if (name === 'tree' && W && H) seat(node); return; }
    if (name !== 'library' || !W || !H) return;
    // where the words are: the scene is drawn clear of them, to their right on a wide page and above them on a tall one
    var op = node.parentNode, inner = op.querySelector('.opener-inner'), nr = node.getBoundingClientRect(), ir = inner ? inner.getBoundingClientRect() : null;
    var tall = W < 700 || W / H < 0.9, B = { W: W, H: H, tall: tall, u: tall ? W / 520 : Math.max(0.85, Math.min(1.25, H / 900)) };
    if (tall) {
      var free = Math.max(190, Math.min(H * 0.62, (ir ? ir.top - nr.top : H * 0.42)));
      B.x0 = op.querySelector('.opener-num') ? Math.min(W * 0.3, 118) : 22; B.x1 = W - 22; B.y0 = 46; B.y1 = free - 18;
    } else {
      B.x0 = Math.min(W * 0.66, (ir ? ir.right - nr.left : W * 0.6) + W * 0.035); B.x1 = W - W * 0.04; B.y0 = 64; B.y1 = H - 56;
    }
    B.w = B.x1 - B.x0; B.h = B.y1 - B.y0; B.cx = (B.x0 + B.x1) / 2; B.cy = (B.y0 + B.y1) / 2;
    var key = [W, Math.round(H / 60), Math.round(B.x0 / 12), Math.round(B.y1 / 12)].join(':');     // a phone's address bar comes and goes; do not redraw for it
    if (node._key === key) return;
    node._key = key;
    var html = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" focusable="false">';
    library(B).forEach(function (l) { html += '<g class="m-layer" style="--d:' + l.d + ';opacity:' + l.o + '">' + l.html + '</g>'; });
    node.innerHTML = html + '</svg>';
    node.classList.toggle('tall', tall);
  }
  var murals = Array.prototype.slice.call(document.querySelectorAll('.mural[data-scene]'));
  function all() { murals.forEach(paint); }
  var timer = 0;
  window.addEventListener('resize', function () { clearTimeout(timer); timer = setTimeout(all, 160); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { setTimeout(all, 60); });
  window.addEventListener('load', all);
  all();
})();
