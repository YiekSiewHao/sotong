// Original pixel-art sprites for Sotong. Each map is rows of palette keys; "." = transparent.
window.Sprites = (() => {
  const PAL = {
    k: "#1b1030", w: "#fff4e0", r: "#e04a3a", R: "#9c2a2a", p: "#f59a8a", y: "#f7c548", Y: "#c4841f",
    o: "#ee7a32", O: "#a84a1c", b: "#3f78d6", B: "#24448a", c: "#8fdcf0", s: "#d3dae6", S: "#8590a6",
    g: "#3ea35f", G: "#1f6038", f: "#d99a6c", n: "#8a5a34", N: "#5a3820", l: "#fff1a8"
  };
  const MAPS = {
    sotong: [
      "......kkkk......",
      ".....krrrrk.....",
      "....krrpprrk....",
      "...krrppprrrk...",
      "..kkrrrprrrrkk..",
      ".krkrrrrrrrrkrk.",
      "..kkrrrrrrrrkk..",
      "...krwwrrwwrk...",
      "...krwkrrwkrk...",
      "...kprrrrrrpk...",
      "...krrRRRRrrk...",
      "..krkrkrrkrkrk..",
      "..krkrkrrkrkrk..",
      ".krk.krkkrk.krk.",
      ".kk..kk..kk..kk.",
    ],
    bilis: [
      "..kkkkkkkk..kk",
      ".kswsssssskkSk",
      "kskcccccccccSk",
      "kSSSSSSSSSSSk.",
      ".kSSSSSSSSkkSk",
      "..kkkkkkkk..kk",
    ],
    kembung: [
      "...kkkkkkkkkk.....",
      "..kbbBbbBbbBbbk.kk",
      ".kbwbbbbbbbbbbkkbk",
      "kbkbbbbbbbbbbbbkbk",
      "kyyyyyyyyyyyyyykbk",
      ".ksssssssssssskkbk",
      "..kssssssssssk..kk",
      "...kkkkkkkkkk.....",
    ],
    ketam: [
      ".kk..........kk.",
      "kook........kook",
      "kokok......kokok",
      ".kook......kook.",
      "..kok.k..k.kok..",
      "...kk.w..w.kk...",
      "....kkkkkkkk....",
      "..kooooooooook..",
      ".kooOooooooOook.",
      ".koooooooooooook",
      "..kOOOOOOOOOOk..",
      ".k.k.k.kk.k.k.k.",
      "k..k..k..k..k..k",
    ],
    udang: [
      "kk..............",
      "..kk............",
      "....kkkkkk......",
      "...kpwkpppk.....",
      "..kpppppppppk...",
      "..kppppppppppk..",
      "...kkpRpRpRppk..",
      "....k.k.k.kkppk.",
      "...........kpok.",
      "..........koooOk",
      "..........kkkkk.",
    ],
    pakcik: [
      "....kk....",
      "...kyyk...",
      "..kyYyyk..",
      ".kyyyyyyk.",
      "kkkkkkkkkk",
      "...kffk...",
      "...kffk...",
      "..kbbbbk..",
      ".kfbbbbfk.",
      "..kbbbbk..",
      "..kkkkkk..",
    ],
    // mamak teh tarik man (white kopiah + shirt); arms + tea stream are drawn in scene.js
    tehtarik: [
      "...kkkk...",
      "..kwwwwk..",
      "..knnnnk..",
      "..knknkk..",
      "..knnnnk..",
      "...knnk...",
      ".kkwwwwkk.",
      "kwwwwwwwwk",
      "kwwwwwwwwk",
      ".kwwwwwwk.",
      ".kBBBBBBk.",
      ".kBBBBBBk.",
      ".kBBkkBBk.",
      ".kkk..kkk.",
    ],
    // kopitiam uncle in white singlet, sitting, holding a kopi cup
    uncle: [
      "..kkkk....",
      ".kSSSSk...",
      ".kffffk...",
      ".kkfkkk...",
      ".kffffk...",
      "..kffk....",
      "kfkwwkfk..",
      "kfwwwwfkk.",
      "kfwwwwkyyk",
      ".kwwwwkyyk",
      ".kbbbbkkk.",
      ".kbbbbk...",
      ".kfk.kfk..",
      ".kk..kk...",
    ],
    // aunty with permed hair and a floral blouse
    aunty: [
      ".kkkkkk...",
      "kNkNkNNk..",
      "kNffffNk..",
      "kNfkfkNk..",
      ".kffffk...",
      "..kffk....",
      ".kpppppk..",
      "kfpwpwpfk.",
      "kfppppfk..",
      ".kpwpwpk..",
      ".kSSSSk...",
      ".kSSSSk...",
      ".kfk.kfk..",
      ".kk..kk...",
    ],
    // generic 80s-style red sedan
    car: [
      "........kkkkkkkkkk........",
      ".......kcckccccccRk.......",
      "......kcccckcccccrrk......",
      "..kkkkkrrrrrrrrrrrrrkkkk..",
      ".krrrrrrrrrrrrrrrrrrrrrrk.",
      "kylrrrrrRrrrrrrrRrrrrrrrok",
      "kRRRRRRRRRRRRRRRRRRRRRRRRk",
      ".kkkkSSkkkkkkkkkkkkSSkkkk.",
      "....kSSk..........kSSk....",
      ".....kk............kk.....",
    ],
    // red Chinese lantern
    lantern: [
      "..y..",
      ".kkk.",
      "krrrk",
      "rryrr",
      "krrrk",
      ".kkk.",
      "..y..",
    ],
    // green sea turtle (penyu), side view swimming right; two flipper frames
    penyu: [
      "........kkkkkk.........",
      "......kkNnNnNnkk.......",
      ".....kNnNnNnNnNnk...kk.",
      "....kNnNnNnNnNnNnk.kggk",
      "...kNnNnNnNnNnNnNnkgkgk",
      "..kkkkkkkkkkkkkkkkkgggk",
      "..kgyyyyyyyyyyyyyykkkk.",
      ".kggkkkkkkkkkkkkkggk...",
      "kggk...........kgggk...",
      "kkk.............kggk...",
      "................kkk....",
    ],
    penyu2: [
      "........kkkkkk.........",
      "......kkNnNnNnkk.......",
      ".....kNnNnNnNnNnk...kk.",
      "....kNnNnNnNnNnNnk.kggk",
      "...kNnNnNnNnNnNnNnkgkgk",
      ".kkkkkkkkkkkkkkkkkkgggk",
      "kggyyyyyyyyyyyyyyykkkk.",
      "kkkkkkkkkkkkkkkkggk....",
      "..............kggggk...",
      "...............kkkk....",
      ".......................",
    ],
  };
  // Golden squid: recolor + sparkles
  const recolor = (m, map) => m.map(r => r.replace(/./g, ch => map[ch] || ch));
  MAPS.emas = recolor(MAPS.sotong, { r: "y", R: "Y", p: "l" }).map((r, i) =>
    i === 1 ? "w" + r.slice(1, 15) + "." : i === 4 ? r.slice(0, 15) + "w" : i === 12 ? "w" + r.slice(1) : r);
  MAPS.emas.unshift(".......kk.......".replace(/k/g, "y"));

  // Boat (perahu) built from rows so width is easy to change
  function boat(w) {
    const row = (pad, l, fill, r) => ".".repeat(pad) + l + fill.repeat(Math.max(0, w - 2 * pad - l.length - r.length)) + r + ".".repeat(pad);
    return [
      "k" + ".".repeat(w - 2) + "k",
      "kk" + ".".repeat(w - 4) + "kk",
      ".kk" + ".".repeat(w - 6) + "kk.",
      row(1, "kyk", ".", "kyk"),
      row(2, "kyyk", "k", "kyyk"),
      row(3, "ky", "y", "yk"),
      row(3, "kr", "r", "rk"),
      row(4, "kw", "g", "wk"),
      row(5, "k", "G", "k"),
      row(6, "k", "k", "k"),
    ];
  }
  MAPS.boat = boat(44);

  const size = n => ({ w: Math.max(...MAPS[n].map(r => r.length)), h: MAPS[n].length });
  const cache = {};
  function canvas(n) {
    if (cache[n]) return cache[n];
    const { w, h } = size(n), c = document.createElement("canvas"); c.width = w; c.height = h;
    const x = c.getContext("2d");
    MAPS[n].forEach((row, j) => [...row].forEach((ch, i) => { if (PAL[ch]) { x.fillStyle = PAL[ch]; x.fillRect(i, j, 1, 1); } }));
    return (cache[n] = c);
  }
  function draw(ctx, n, x, y, s = 1, flip = false) {
    const c = canvas(n);
    ctx.save(); ctx.imageSmoothingEnabled = false;
    if (flip) { ctx.translate(Math.round(x) + c.width * s, Math.round(y)); ctx.scale(-1, 1); ctx.drawImage(c, 0, 0, c.width * s, c.height * s); }
    else ctx.drawImage(c, Math.round(x), Math.round(y), c.width * s, c.height * s);
    ctx.restore();
  }
  const urls = {};
  function url(n, s = 4) {
    const k = n + s; if (urls[k]) return urls[k];
    const src = canvas(n), c = document.createElement("canvas"); c.width = src.width * s; c.height = src.height * s;
    const x = c.getContext("2d"); x.imageSmoothingEnabled = false; x.drawImage(src, 0, 0, c.width, c.height);
    return (urls[k] = c.toDataURL());
  }
  return { PAL, MAPS, size, draw, url };
})();
