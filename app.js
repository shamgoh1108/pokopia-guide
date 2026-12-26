(function () {
  var SPRITE = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/';
  var KEY = 'bao-pokopia';
  function $(id) { return document.getElementById(id); }
  function all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  // ---------- saved state ----------
  var state = { checks: {}, favs: {}, daily: { day: '', checks: {} }, want: {}, got: {}, have: {} };
  try {
    var raw = JSON.parse(localStorage.getItem(KEY));
    if (raw) {
      state.checks = raw.checks || {};
      state.favs = raw.favs || {};
      state.daily = raw.daily || state.daily;
      state.want = raw.want || {};
      state.got = raw.got || {};
      state.have = raw.have || {};
    }
  } catch (e) {}
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }

  // ---------- data ----------
  var DATA = window.POKOPIA || { items: [], dishes: [], habitats: [], pokemon: [], litter: {}, flavours: {} };
  var X = window.POKOPIA_X || { n: [], p: [], h: [], m: {}, d: {}, k: {}, f: {} };

  // ---------- language ----------
  // window.POKOPIA_ZH is only loaded in Chinese: u = page text by hash, s = short texts, d = item descriptions
  var L = window.POKOPIA_ZH, ZH = !!L, missing = window.__missing = [];
  function hash(s) {
    var a = 0xdeadbeef, b = 0x41c6ce57, i, c;
    for (i = 0; i < s.length; i++) { c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
    return ((a ^ b >>> 15) >>> 0).toString(36) + ((b ^ a >>> 13) >>> 0).toString(36);
  }
  function T(s) {
    var out = s;
    if (ZH) { if (L.s[s]) out = L.s[s]; else if (/[A-Za-z]/.test(s)) missing.push(s); }
    for (var i = 1; i < arguments.length; i++) out = out.split('{' + (i - 1) + '}').join(arguments[i]);
    return out;
  }
  var INLINE = { B: 1, STRONG: 1, EM: 1, I: 1, A: 1, SPAN: 1, SMALL: 1, BR: 1 };
  function translate(el) {
    var run = [];
    function flush() {
      var nodes = run; run = [];
      var text = nodes.map(function (n) { return n.textContent; }).join('').replace(/\s+/g, ' ').trim();
      if (!/[A-Za-z]/.test(text)) return;
      if (!nodes.some(function (n) { return n.nodeType === 3 && /\S/.test(n.nodeValue); })) {
        nodes.forEach(function (n) { if (n.nodeType === 1) translate(n); });
        return;
      }
      var zh = L.u[hash(text)];
      if (!zh) { missing.push(text); return; }
      var t = document.createElement('template');
      t.innerHTML = zh;
      nodes[0].parentNode.insertBefore(t.content, nodes[0]);
      nodes.forEach(function (n) { n.parentNode.removeChild(n); });
    }
    Array.prototype.slice.call(el.childNodes).forEach(function (n) {
      if (n.nodeType === 3 || (n.nodeType === 1 && INLINE[n.tagName])) { run.push(n); return; }
      flush();
      if (n.nodeType === 1 && n.tagName !== 'SCRIPT' && n.tagName !== 'STYLE') translate(n);
    });
    flush();
  }
  if (ZH) {
    document.title = T(document.title);
    all('[placeholder],[aria-label]').forEach(function (el) {
      ['placeholder', 'aria-label'].forEach(function (a) { var v = el.getAttribute(a); if (v && /[A-Za-z]{2}/.test(v)) el.setAttribute(a, T(v)); });
    });
    $('lang-btn').textContent = '';
    translate(document.body);
    $('lang-btn').textContent = 'EN';
  }
  $('lang-btn').setAttribute('aria-label', ZH ? 'Switch to English' : '切换到中文');
  $('lang-btn').addEventListener('click', function () {
    try { localStorage.setItem('bao-lang', ZH ? 'en' : 'zh'); } catch (e) {}
    rememberScroll();
    location.reload();
  });

  function norm(t) { return t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘]/g, "'").replace(/迷/g, '谜'); }
  function make(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }
  function button(cls, text) { var b = make('button', cls, text); b.type = 'button'; return b; }

  // ---------- names and pictures ----------
  var AT = {}, ITEM = {}, DISH = {}, MON = {}, MON_BY_NAME = {};
  DATA.items.forEach(function (it, i) { AT[it[0]] = i; ITEM[it[0]] = it; });
  DATA.dishes.forEach(function (d) { DISH[d[0]] = d; });
  function zhName(n) { return X.n[AT[n]] || ''; }
  function N(n) { return ZH && zhName(n) || (ITEM[n] || !ZH ? n : T(n)); }
  function otherName(n) { return ZH ? (zhName(n) ? n : '') : zhName(n); }
  function M(p) { return ZH && X.m[p[0]] || p[2]; }
  function K(k) { return ZH && X.k[k] || k; }
  function F(f) { return ZH && X.f[f] || f; }
  function habName(i) { return ZH && X.h[i] ? X.h[i][0] : DATA.habitats[i][0]; }
  function habParts(i) { return ZH && X.h[i] ? X.h[i][1] : DATA.habitats[i][1]; }
  DATA.pokemon.forEach(function (p) { MON[p[2]] = p; MON_BY_NAME[M(p)] = p; });
  function flavour(n) { return DATA.flavours[n.toLowerCase()]; }

  function pic(name) {   // a picture cut from a 10 x 10 sheet, or null
    var at = X.p[AT[name]];
    if (at === undefined || at < 0) return null;
    var e = make('span', 'pic'), k = at % 100;
    e.style.backgroundImage = 'url(pics/i' + Math.floor(at / 100) + '.webp)';
    e.style.backgroundPosition = (k % 10) * 100 / 9 + '% ' + Math.floor(k / 10) * 100 / 9 + '%';
    e.setAttribute('aria-hidden', 'true');
    return e;
  }
  function addPic(el, name) { var p = pic(name); if (p) el.insertBefore(p, el.firstChild); return el; }

  // ---------- long sections fold into headings you can tap ----------
  function foldInto(box, nodes) {
    var body = make('div', 'fold');
    nodes.forEach(function (n) { body.appendChild(n); });
    box.appendChild(body);
  }
  all('[data-fold] > .body').forEach(function (body) {
    all('.area:not(.team)', body).forEach(function (area) {
      var box = make('details', 'group'), sum = make('summary'), order = area.querySelector('.order');
      sum.appendChild(area.querySelector('h3'));
      if (order) { sum.appendChild(document.createTextNode(' ')); sum.appendChild(make('small', '', '· ' + order.textContent)); order.remove(); }
      box.appendChild(sum);
      foldInto(box, Array.prototype.slice.call(area.childNodes));
      area.parentNode.replaceChild(box, area);
    });
    var questions = body.parentNode.id === 'howto', kids = Array.prototype.slice.call(body.children), box = null, rest = [];
    function close() { if (box) foldInto(box, rest); box = null; rest = []; }
    kids.forEach(function (el) {
      if (el.tagName === 'H3') {
        close();
        box = make('details', 'group');
        if (el.id) { box.id = el.id; el.removeAttribute('id'); }
        body.insertBefore(box, el);
        box.appendChild(make('summary')).appendChild(el);
      } else if (questions && el.tagName === 'DETAILS') close();
      else if (box) rest.push(el);
    });
    close();
  });

  // ---------- Pokémon checklist ----------
  // Everything about a Pokémon comes from DATA.pokemon. These two lists only pick who goes on top.
  var STORY = {
    'Squirtle': 'Teaches Water Gun', 'Bulbasaur': 'Teaches Leafage', 'Charmander': 'Lights fires and ovens',
    'Scyther': 'Teaches Cut', 'Hitmonchan': 'Teaches Rock Smash', 'Drilbur': 'Teaches Rototiller', 'Timburr': 'Your first builder',
    'Slowpoke': 'Needed for the Withered Wasteland story', 'Magikarp': 'Teaches Jump',
    'Drifloon': 'Flies you to Dream Islands. Put the campfires on the west beach and light them',
    'Lapras': 'Teaches Surf', 'Zorua': 'Teaches Camouflage', 'Pawmi': 'Electricity for the Bleak Beach story',
    'Torchic': 'Runs the furnace in the Bleak Beach story', 'Piplup': 'Turns the waterwheel in the Bleak Beach story',
    'Trubbish': 'Turns rubbish into iron and paper', 'Scorbunny': 'Rocky Ridges story', 'Machoke': 'Teaches Strength',
    'Graveler': 'Teaches Rollout', 'Ludicolo': 'Party helper', 'Chef Dente': 'Unlocks cooking. Rescue Dente in Rocky Ridges first',
    'Froakie': 'Skylands story', 'Dragonite': 'Teaches Glide', 'Gyarados': 'Teaches Waterfall', 'Gulpin': 'Carries extra items when it follows you',
    'Magnemite': 'Teaches Magnet Rise late in the game'
  };
  var LEGEND = ['Kyogre', 'Raikou', 'Entei', 'Suicune', 'Volcanion', 'Articuno', 'Zapdos', 'Moltres', 'Lugia', 'Ho-Oh', 'Mewtwo', 'Mew', 'Phione', 'Manaphy', 'Cresselia'];
  function onlyIn(area) {
    return ZH ? T('only in ' + area) : ('only in ' + area.replace(' or a Cloud', ' or on a Cloud')).replace('only in a Cloud', 'only on a Cloud');
  }
  function wayText(w) {
    var bits = [habParts(w[0])];
    if (w[1]) bits.push(T(['', 'rare', 'very rare'][w[1]]));
    if (w[2]) bits.push(T(['', 'only at night', 'not at night'][w[2]]));
    if (w[3]) bits.push(T(['', 'only in rain', 'not in rain', 'only in sun'][w[3]]));
    if (w[4]) bits.push(onlyIn(w[4]));
    return bits.join(' · ');
  }
  function skillNames(p) {   // "Litter (Honey)" says what it drops
    return p[5].map(function (k) {
      if (k !== 'Litter') return K(k);
      var drops = Object.keys(DATA.litter).filter(function (n) { return DATA.litter[n].indexOf(p[2]) !== -1; });
      return drops.length ? K(k) + ' (' + drops.map(N).join(', ') + ')' : K(k);
    });
  }
  var BY_ID = {};

  function sprite(dex, alt) {
    var img = document.createElement('img');
    img.src = SPRITE + dex + '.png';
    img.alt = alt || '';
    img.loading = 'lazy';
    img.onerror = function () { img.style.visibility = 'hidden'; };
    return img;
  }

  function skillId(k) { return 'skill-' + k.replace(/ /g, '-'); }
  function skillTags(el, p, plain) {
    skillNames(p).forEach(function (name, i) {
      var tag = make(plain ? 'span' : 'a', 'skill', name);
      if (!plain) tag.href = '#' + skillId(p[5][i]);
      el.appendChild(tag);
    });
  }

  var ROWS = [];
  function buildGroup(title, list, open) {
    var box = make('details', 'group'), sum = make('summary', '', T(title) + ' '), count = make('small'), ul = make('ul', 'poke-list');
    box.open = !!open;
    sum.appendChild(count);
    box.appendChild(sum);
    box.appendChild(ul);
    list.forEach(function (p) {
      var id = 'p-' + p[0], role = STORY[p[2]] || '', ways = p[6].map(wayText), lines = [], other = ZH ? p[2] : X.m[p[0]];
      if (role) lines.push(T(role) + (ZH ? '。' : '.'));
      if (p[7]) lines.push(T(p[7]));
      BY_ID[id] = { dex: p[1], name: M(p), p: p, note: lines.concat(ways.join(T(' — or '))).join(' ') };
      var li = make('li'), label = make('label'), input = make('input'), txt = make('span', 'txt'), tags = make('span', 'skills');
      input.type = 'checkbox';
      input.dataset.id = id;
      input.dataset.group = 'poke';
      txt.appendChild(make('b', '', M(p)));
      if (other) txt.appendChild(make('span', 'other', ' ' + other));
      skillTags(tags, p);
      likes(p).forEach(function (f) { if (f) tags.appendChild(flavourLink(f, true)); });
      txt.appendChild(tags);
      lines.forEach(function (t) { txt.appendChild(make('small', '', t)); });
      ways.forEach(function (t, i) { txt.appendChild(make('small', 'way', (i ? T('or ') : '') + t)); });
      label.appendChild(input);
      label.appendChild(sprite(p[1]));
      label.appendChild(txt);
      var star = button('star');
      star.dataset.id = id;
      star.setAttribute('aria-label', T('Favourite {0}', M(p)));
      li.id = 'row-' + p[0];
      li.appendChild(label);
      li.appendChild(star);
      ul.appendChild(li);
      ROWS.push({ li: li, box: box, input: input, p: p, name: norm(p[2] + ' ' + (X.m[p[0]] || '')) });
    });
    $('poke-groups').appendChild(box);
    return { box: box, count: count };
  }
  function rest(g) { return DATA.pokemon.filter(function (p) { return p[3] === g && !STORY[p[2]] && LEGEND.indexOf(p[2]) === -1; }); }
  function pick(names) { return names.map(function (n) { return MON[n]; }).filter(Boolean); }
  var GROUPS = [
    buildGroup('Story and helpers', pick(Object.keys(STORY)), true),
    buildGroup('Legendaries', pick(LEGEND)),
    buildGroup('Everyone else', rest(0)),
    buildGroup('Bubbly Basin (Expansion Pass)', rest(1)),
    buildGroup('Dazzling Decorations (Expansion Pass)', rest(2)),
    buildGroup('Event Pokémon', rest(3))
  ];
  if (!DATA.pokemon.length) $('poke-groups').textContent = T('The Pokémon list could not load. Open the page once with internet, then it works offline too.');

  // ---------- farm maps ----------
  all('.plan-grid').forEach(function (g) {
    var rows = g.dataset.map.split('/');
    g.style.gridTemplateColumns = 'repeat(' + rows[0].length + ', 1fr)';
    g.style.maxWidth = rows[0].length * 20 + 12 + 'px';
    rows.join('').split('').forEach(function (c) { g.appendChild(make('i', c === '.' ? '' : 'c-' + c)); });
  });

  // pictures next to Pokémon names in the text
  all('.pk[data-dex]').forEach(function (el) {
    var p = MON_BY_NAME[el.textContent];
    if (p && !el.closest('label, summary, a, h3')) {   // tap it to see how to get it
      el.dataset.mon = p[0];
      el.tabIndex = 0;
      el.setAttribute('role', 'button');
      el.addEventListener('keydown', function (e) { if (e.key === 'Enter') el.click(); });
    }
    el.insertBefore(sprite(el.dataset.dex), el.firstChild);
  });

  // plain Pokémon names in the text become links to the checklist too
  (function () {
    var names = Object.keys(MON_BY_NAME).filter(function (n) { return MON_BY_NAME[n][2] !== 'Ditto'; }).sort(function (a, b) { return b.length - a.length; });
    if (!names.length) return;
    var list = names.map(function (n) { return n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|');
    var re = ZH ? new RegExp('()(' + list + ')(?!玩偶|梦岛|沙发|台灯)', 'g')
      : new RegExp('(^|[^A-Za-z\u00C0-\u024F-])(' + list + ")(?![A-Za-z\u00C0-\u024F-]| [Dd]oll| Island)", 'g');
    all('.card .body li, .card .body td, .card .body p').forEach(function (block) {
      var walk = document.createTreeWalker(block, NodeFilter.SHOW_TEXT), nodes = [], n;
      while ((n = walk.nextNode())) {
        if (n.parentElement.closest('li, td, p') === block && !n.parentElement.closest('label, a, button, summary, .pk, #poke-groups')) nodes.push(n);
      }
      nodes.forEach(function (t) {
        var text = t.nodeValue, at = 0, out = document.createDocumentFragment(), m;
        re.lastIndex = 0;
        while ((m = re.exec(text))) {
          var from = m.index + m[1].length;
          out.appendChild(document.createTextNode(text.slice(at, from)));
          var b = button('mon', m[2]);
          b.dataset.mon = MON_BY_NAME[m[2]][0];
          out.appendChild(b);
          at = re.lastIndex = from + m[2].length;
        }
        if (!at) return;
        out.appendChild(document.createTextNode(text.slice(at)));
        t.parentNode.replaceChild(out, t);
      });
    });
  })();

  // ---------- items ----------
  // what an item turns into: [from, to, how]
  var TURNS = [
    ['Small log', 'Lumber', '1 → 5, Chop Pokémon'],
    ['Squishy clay', 'Brick', '1 → 1, Burn Pokémon'],
    ['Wastepaper', 'Paper', '1 → 2, Recycle Pokémon'],
    ['Nonburnable garbage', 'Iron ore', 'Recycle Pokémon'],
    ['Copper ore', 'Copper ingot', '1 → 1, Smelting furnace + Burn Pokémon'],
    ['Iron ore', 'Iron ingot', '1 → 1, Smelting furnace + Burn Pokémon'],
    ['Gold ore', 'Gold ingot', '1 → 1, Smelting furnace + Burn Pokémon'],
    ['Pokémetal fragment', 'Pokémetal', 'Smelting furnace + Burn Pokémon'],
    ['Rare Pokémetal fragment', 'Rare Pokémetal', 'Smelting furnace + Burn Pokémon'],
    ['Volcanic ash', 'Glass', '1 → 1, Smelting furnace + Burn Pokémon'],
    ['Sandstone', 'Glass', '1 → 1, Smelting furnace + Burn Pokémon'],
    ['Beach sand', 'Glass', '1 → 1, Smelting furnace + Burn Pokémon'],
    ['Limestone', 'Concrete', 'Concrete mixer by water + Crush Pokémon'],
    ['Iron ingot', 'Tinkagear', '1 → 3, Tinkmaster'],
    ['Star Piece', 'Rare Pokémetal', 'Porygon-Z'],
    ['Leppa Berry', 'Red paint', 'Crush Pokémon'],
    ['Chesto Berry', 'Blue paint', 'Crush Pokémon'],
    ['Lum Berry', 'Green paint', 'Crush Pokémon'],
    ['Pecha Berry', 'Pink paint', 'Crush Pokémon'],
    ['Rawst Berry', 'Cyan paint', 'Crush Pokémon'],
    ['Aspear Berry', 'Yellow paint', 'Crush Pokémon'],
    ['Watermelon', 'Watermelon slice', 'Chop Pokémon'],
    ['Grubby pearl', 'Shiny pearl', 'Scrub Pokémon']
  ];

  var USED = {}, KEYS = [];
  DATA.items.forEach(function (it) {
    KEYS.push({ name: norm(it[0]), zh: norm(zhName(it[0])), text: norm(it[1] + ' ' + it[2]) });
    it[4].forEach(function (r) { (USED[r[0]] = USED[r[0]] || []).push(it[0]); });
  });
  DATA.dishes.forEach(function (d) {
    d[2].forEach(function (n) { (USED[n] = USED[n] || []).push(d[0]); });
  });

  function itemButton(name, label) {
    var b = button('ing');
    b.appendChild(make('span', '', label || N(name)));
    b.dataset.item = name;
    return addPic(b, name);
  }
  // in a dish, any bread, soup, salad or steak will do, not only the simple one
  function anyDish(n) { return n.indexOf('Simple ') === 0 ? T('Any ' + n.slice(7)) : N(n); }
  function dlcTag() { return make('span', 'dlc', 'DLC'); }
  function addPart(dl, title) {
    dl.appendChild(make('dt', '', title));
    return dl.appendChild(make('dd'));
  }
  function whereText(s) { return ZH ? s.split(' · ').map(function (x) { return T(x); }).join(' · ') : s; }

  // names you can tap to jump to the checklist
  function monLinks(list, note) {
    var span = make('span');
    list.forEach(function (p, i) {
      if (i) span.appendChild(document.createTextNode(ZH ? '、' : ', '));
      var b = button('mon', M(p));
      b.dataset.mon = p[0];
      span.appendChild(b);
      if (p[3]) span.appendChild(document.createTextNode(p[3] === 3 ? '†' : '*'));
      if (note && note(p)) span.appendChild(document.createTextNode(' (' + note(p) + ')'));
    });
    return span;
  }
  // a few easy Pokémon with this skill, then a link to all of them
  function helpers(skill) {
    var who = DATA.pokemon.filter(function (p) { return p[5].indexOf(skill) !== -1; });
    function rank(p) { return STORY[p[2]] ? 0 : p[3] === 0 && LEGEND.indexOf(p[2]) === -1 ? 1 : 2; }
    var span = monLinks(who.map(function (p, i) { return [rank(p), i, p]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).slice(0, 4).map(function (x) { return x[2]; }));
    if (who.length > 4) {
      span.appendChild(document.createTextNode(' '));
      var a = make('a', '', T('all {0}', who.length));
      a.href = '#skill=' + encodeURIComponent(skill);
      span.appendChild(a);
    }
    return span;
  }

  // ---------- flavours ----------
  // [what Mosslax does, the bonus for a food of level 1, 2 and 3]
  var FLAVOURS = {
    Spicy: ['More Pokémon show up', 'Pokémon show up in habitats a bit more often', 'Pokémon show up in habitats more often', 'Pokémon show up in habitats a lot more often'],
    Sweet: ['More buried treasure', '+3 buried treasures in each area', '+6 buried treasures in each area', '+9 buried treasures in each area'],
    Bitter: ['More ripples and Honey', '+1 sparkling ripple and whirlpool, +2 Honey', '+2 sparkling ripples and whirlpools, +3 Honey', '+3 sparkling ripples and whirlpools, +4 Honey'],
    Dry: ['More Lugia and Ho-Oh', 'Lugia and Ho-Oh show up a bit more often', 'Lugia and Ho-Oh show up more often', 'Lugia and Ho-Oh show up a lot more often'],
    Sour: ['A better shop', 'Better shop items, +1 discount', 'Better shop items, +2 discounts', 'Better shop items, +3 discounts'],
    Plain: ['Faster friendship', 'Friendship grows a bit faster', 'Friendship grows faster', 'Friendship grows a lot faster']
  };
  var FLAVOUR_HELP = { Sweet: ['#how-relics', 'How to dig up treasure'], Dry: ['#how-feathers', 'How to catch the feathers'], Spicy: ['#habitats', 'See every habitat'], Plain: ['#friends', 'More ways to make friends'] };
  var LEVELS = ['Not sure which level', '★ Small bonus', '★★ Medium bonus', '★★★ Big bonus'];
  var STRONG = ['Vibrant hamburger steak', 'Bitter hamburger steak', 'Crushed-berry salad', 'Flavorful soup', 'Crouton salad', 'Bread bowl', 'Healthy soup', 'Fluffy bread', 'Explosive hamburger steak', 'Coffee parfait smoothie', 'Refreshing soda smoothie'];
  var UNSURE = /^(pumpkin candy|syrupy apple|party cake)$/i;
  function foodLevel(name) { return STRONG.indexOf(name) !== -1 ? 3 : DISH[name] ? 2 : UNSURE.test(name) ? 0 : 1; }
  function flavourLink(f, like) {
    var el = make('a', 'skill flav', (like ? '❤ ' : '') + F(f));
    el.href = '#flavour-' + f;
    return el;
  }
  function likes(p) { return (X.l && X.l[p[0]] || '').split('').map(function (i) { return ['Sweet', 'Sour', 'Spicy', 'Bitter', 'Dry'][i]; }); }
  function addFlavour(dl, name, f) {
    addPart(dl, T('Flavour')).appendChild(flavourLink(f));
    var lv = foodLevel(name), dd = addPart(dl, T('For Mosslax'));
    dd.textContent = T(LEVELS[lv]) + (lv ? (ZH ? '：' : ': ') + T(FLAVOURS[f][lv]) : '');
  }

  var AFTER = {
    Salad: 'Leafage gets stronger: hold ZR to grow a bigger patch',
    Soup: 'Water Gun gets stronger: hold ZR to spray wider',
    Bread: 'Cut gets stronger: it cuts tougher things, from further away',
    Steak: 'Rock Smash gets stronger: it breaks hard rock',
    Smoothie: 'Surf gets stronger: swim underwater and break blocks'
  };
  var TOOL = { Salad: 'Cutting board', Soup: 'Cooking pot', Bread: 'Bread oven', Steak: 'Frying pan', Smoothie: 'Blender' };
  function addDishFacts(dl, d) {
    var x = X.d[d[0]] || [];
    var on = addPart(dl, T('Cook on'));
    on.textContent = N(TOOL[d[1]]) + (d[1] === 'Soup' || d[1] === 'Steak' ? ' ' + T('(on a stove or campfire)') : '');
    if (d[1] === 'Bread') {   // the oven has to be lit, whatever the bread
      on.appendChild(make('br'));
      on.appendChild(document.createTextNode('🔥 ' + T('To light it: {0}', K('Burn')) + ' '));
      on.appendChild(helpers('Burn'));
    }
    addPart(dl, T('After eating')).textContent = (x[2] ? T('Extra strong!') + ' ' : '') + T(AFTER[d[1]]);
    if (typeof x[0] === 'string') addPart(dl, T('Lasts')).textContent = T('{0} min {1} sec', x[0].split(':')[0], x[0].split(':')[1]);
    else addPart(dl, T('PP back')).textContent = x[0] || T('Not confirmed yet');
    if (x[1]) addPart(dl, T('Trade value')).textContent = T('{0} (or {1} if they like it)', x[1], x[1] * 1.5);
    addFlavour(dl, d[0], d[4]);
  }
  function dishParts(d) {
    var box = make('div', 'parts');
    d[2].forEach(function (n, i) {
      if (i) box.appendChild(document.createTextNode('+'));
      box.appendChild(itemButton(n, '1 × ' + anyDish(n)));
    });
    if (d[6]) box.appendChild(document.createTextNode('+ ' + d[6] + ' × ' + T('anything')));
    return box;
  }
  function helperLine(d) {
    var box = make('div', 'helper');
    box.appendChild(make('b', '', '🐾 ' + T('Helper: {0}', K(d[3])) + ' '));
    box.appendChild(helpers(d[3]));
    return box;
  }

  // words in "where to find it" that have their own explanation
  var HELP = [
    [/Gimmighoul/, '#how-collect', 'How to find Gimmighoul'],
    [/buried treasure|glowing terrain|from a Relic/i, '#how-relics', 'How to dig up treasure'],
    [/Ho-Oh when|Lugia when/, '#how-feathers', 'How to catch the feathers'],
    [/Dream Island|Doll island/i, '#islands', 'How to visit Dream Islands'],
    [/Palette Town|Cloud Island/, '#how-palette', 'How to get to Palette Town or a Cloud Island']
  ];
  function fillItem(box, it) {
    var name = it[0], dl = make('dl'), dd, dish = DISH[name], official = ZH && L.d[AT[name]];
    if (official) addPart(dl, T('In the game')).textContent = official;
    if (it[2]) addPart(dl, T('What it does')).textContent = T(it[2]);
    if (dish) {
      addPart(dl, T('Cook it with')).appendChild(dishParts(dish));
      if (dish[3]) addPart(dl, T('Helper needed')).appendChild(helperLine(dish));
      addDishFacts(dl, dish);
    } else if (flavour(name)) addFlavour(dl, name, flavour(name));
    if (it[4].length) {
      dd = addPart(dl, T('Craft it with'));
      it[4].forEach(function (r) { dd.appendChild(itemButton(r[0], (r[1] ? r[1] + ' × ' : '') + N(r[0]))); });
      if (it[7] > 1) addPart(dl, T('Makes')).textContent = T('{0} at a time', it[7]);
      if (it[8]) addPart(dl, T('Guides disagree')).textContent = T(it[8]);
      if (it[5]) addPart(dl, T('Get the recipe from')).textContent = T(it[5]);
    }
    if (it[3]) {
      dd = addPart(dl, T('Where to find it'));
      dd.textContent = whereText(it[3]);
      HELP.forEach(function (h) {
        if (!h[0].test(it[3])) return;
        var a = make('a', '', T(h[2]));
        a.href = h[1];
        dd.appendChild(make('br'));
        dd.appendChild(a);
      });
    }
    if (DATA.litter[name]) addPart(dl, T('Dropped by')).appendChild(monLinks(pick(DATA.litter[name])));
    TURNS.forEach(function (t) {
      if (t[0] === name) { dd = addPart(dl, T('Turns into')); dd.appendChild(itemButton(t[1])); dd.appendChild(document.createTextNode(' ' + T(t[2]))); }
      if (t[1] === name) { dd = addPart(dl, T('Made from')); dd.appendChild(itemButton(t[0])); dd.appendChild(document.createTextNode(' ' + T(t[2]))); }
    });
    var used = USED[name];
    if (used) {
      dd = addPart(dl, T('Used to make ({0})', used.length));
      var later = used.slice(24);
      used.slice(0, 24).forEach(function (n) { dd.appendChild(itemButton(n)); });
      if (later.length) {
        var more = button('small-btn', T('Show {0} more', later.length));
        more.addEventListener('click', function () {
          more.remove();
          later.forEach(function (n) { dd.appendChild(itemButton(n)); });
        });
        dd.appendChild(more);
      }
    }
    if (!dl.children.length) addPart(dl, T('Where to find it')).textContent = T('Not listed in the guides yet.');
    box.appendChild(dl);
  }

  function findItems(q) {
    q = norm(q.trim());
    if (!q) return [];
    var hits = [];
    KEYS.forEach(function (k, i) {
      var score = k.name === q || k.zh === q ? 0 : k.name.indexOf(q) === 0 || k.zh.indexOf(q) === 0 ? 1
        : k.name.indexOf(q) !== -1 || k.zh.indexOf(q) !== -1 ? 2 : k.text.indexOf(q) !== -1 ? 3 : -1;
      if (score >= 0) hits.push([score, i]);
    });
    hits.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    return hits;
  }
  function itemRow(it) {
    var row = make('details', 'item'), sum = make('summary'), body = make('div'), txt = make('span', 'txt'), sub = make('small', '', [otherName(it[0]), T(it[1])].filter(Boolean).join(' · '));
    var p = pic(it[0]) || make('span', 'pic');
    sum.appendChild(p);
    txt.appendChild(document.createTextNode(N(it[0])));
    if (it[6]) txt.appendChild(dlcTag());
    txt.appendChild(sub);
    sum.appendChild(txt);
    sum.appendChild(heartButton(it[0]));
    row.appendChild(sum);
    row.appendChild(body);
    row.fill = function () { if (!body.firstChild) fillItem(body, it); };
    row.addEventListener('toggle', row.fill);
    return row;
  }

  // ---------- find anything ----------
  var search = $('search'), itemOut = $('item-results'), otherOut = $('other-results'), BLOCKS = null;
  function blocks() {   // every tip on the page, so search can point at it
    if (BLOCKS) return BLOCKS;
    BLOCKS = [];
    all('.card').forEach(function (card) {
      if (/^(items|list|favs|collect|today|cooking|app)$/.test(card.id)) return;
      var title = card.querySelector('h2').textContent;
      all('.body li, .body p, .body tr, .group > summary', card).forEach(function (el) {
        if (el.parentElement.closest('li') && !el.matches('li') || el.querySelector('li')) return;
        var text = el.textContent.replace(/\s+/g, ' ').trim();
        if (text.length < 3) return;
        if (!el.id) el.id = 't' + BLOCKS.length;
        var fold = el.closest('.group'), head = fold && !el.matches('summary') && fold.querySelector('summary');
        BLOCKS.push({ id: el.id, text: text, key: norm(text + ' ' + (el.dataset.also || '')), title: title + (head ? ' › ' + (head.querySelector('h3') || head).textContent.replace(/ ·.*$/, '') : '') });
      });
    });
    return BLOCKS;
  }
  function snippet(text, q) {
    var i = norm(text).indexOf(q), out = document.createDocumentFragment();
    if (i < 0 || norm(text).length !== text.length) { out.appendChild(document.createTextNode(text.slice(0, 130) + (text.length > 130 ? '…' : ''))); return out; }
    var a = Math.max(0, i - 50), b = Math.min(text.length, i + q.length + 80);
    out.appendChild(document.createTextNode((a ? '…' : '') + text.slice(a, i)));
    out.appendChild(make('mark', '', text.slice(i, i + q.length)));
    out.appendChild(document.createTextNode(text.slice(i + q.length, b) + (b < text.length ? '…' : '')));
    return out;
  }
  function showFind(query) {
    itemOut.innerHTML = '';
    otherOut.innerHTML = '';
    var q = norm(query.trim());
    $('find-help').hidden = $('item-chips').hidden = !!q;
    if (!q) return;
    if (!DATA.items.length) { itemOut.appendChild(make('p', 'more', T('The item list could not load. Open the page once with internet, then it works offline too.'))); return; }
    var hits = findItems(query), exact = hits.length && hits[0][0] === 0, total = hits.length;
    if (exact && hits.length > 1) {   // the exact one first and open, the rest behind it
      var first = itemRow(DATA.items[hits[0][1]]);
      first.fill();
      first.open = true;
      itemOut.appendChild(first);
      hits = hits.slice(1);
    }
    // Pokémon
    var mons = ROWS.filter(function (r) { return r.name.indexOf(q) !== -1; });
    if (mons.length && !exact) {
      otherTitle(itemOut, T('Pokémon'), mons.length);
      mons.slice(0, 6).forEach(function (r) {
        var a = make('a', 'hit mon-hit'), t = make('span');
        a.href = '#row-' + r.p[0];
        a.appendChild(sprite(r.p[1]));
        t.appendChild(make('b', '', M(r.p)));
        skillTags(t, r.p, true);
        a.appendChild(t);
        itemOut.appendChild(a);
      });
    }
    if (hits.length) {
      otherTitle(itemOut, exact && total > 1 ? T('Other items') : T('Items'), hits.length);
      var max = exact ? 8 : 20, open = !exact && hits.length < 4 && !mons.length;
      var addSome = function (from) {
        hits.slice(from, from + max).forEach(function (h, i) {
          var row = itemRow(DATA.items[h[1]]);
          if (total === 1 || (open && !from && !i)) { row.fill(); row.open = true; }
          itemOut.appendChild(row);
        });
        if (hits.length <= from + max) return;
        var more = button('small-btn', T('Show {0} more', hits.length - from - max));
        more.addEventListener('click', function () { more.remove(); max = 40; addSome(from + (from ? 40 : exact ? 8 : 20)); });
        itemOut.appendChild(more);
      };
      addSome(0);
    }
    // tips
    var tips = blocks().filter(function (b) { return b.key.indexOf(q) !== -1; });
    if (tips.length) {
      otherTitle(otherOut, T('In the tips'), tips.length);
      var addTips = function (from, n) {
        tips.slice(from, from + n).forEach(function (b) {
          var a = make('a', 'hit');
          a.href = '#' + b.id;
          a.appendChild(make('small', '', b.title));
          a.appendChild(snippet(b.text, q));
          otherOut.appendChild(a);
        });
        if (tips.length > from + n) {
          var more = button('small-btn', T('Show {0} more', tips.length - from - n));
          more.addEventListener('click', function () { more.remove(); addTips(from + n, 30); });
          otherOut.appendChild(more);
        }
      };
      addTips(0, 8);
    }
    if (!total && !mons.length && !tips.length) itemOut.appendChild(make('p', 'more', T('Nothing found. Try a shorter word.')));
  }
  function otherTitle(box, text, n) { box.appendChild(make('h3', '', text + ' (' + n + ')')); }
  ['Wastepaper', 'Nonburnable garbage', 'Fluff', 'Twine', 'Lumber', 'Iron ingot', 'Pokémetal', 'Honey', 'Smooth Rock', 'Sprinkler', 'Ditto Flag', 'Community Box'].forEach(function (n) {
    if (ITEM[n]) $('item-chips').appendChild(itemButton(n));
  });

  // ---------- shopping list ----------
  // state.want: item -> how many Bao wants. state.got: material -> amount ticked off.
  function makes(it) { return it[7] || 1; }
  function heartButton(name) {
    var b = button('heart');
    b.dataset.want = name;
    paintHeart(b);
    return b;
  }
  function paintHeart(b) {
    var on = !!state.want[b.dataset.want];
    b.textContent = on ? '♥' : '♡';
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.setAttribute('aria-label', T(on ? 'Remove from shopping list: {0}' : 'Add to shopping list: {0}', N(b.dataset.want)));
  }
  function hint(name) {
    var t = TURNS.filter(function (x) { return x[1] === name; })[0];
    if (t) return T('From {0} ({1})', N(t[0]), T(t[2]));
    var it = ITEM[name];
    if (!it) return '';
    if (it[4].length) return T('Craft it: {0}', it[4].map(function (r) { return r[1] + ' × ' + N(r[0]); }).join(' + ')) + (makes(it) > 1 ? ' ' + T('makes {0}', makes(it)) : '');
    return whereText(it[3].split(' · ').slice(0, 2).join(' · '));
  }
  function stepButton(sign, label, fn) {
    var b = button('step', sign);
    b.setAttribute('aria-label', label);
    b.addEventListener('click', fn);
    return b;
  }
  function renderList() {
    var wants = Object.keys(state.want).map(function (n) { return ITEM[n]; }).filter(Boolean);
    var wantList = $('want-list'), needList = $('need-list');
    var need = {}, order = [];
    function add(name, n) { if (!need[name]) { need[name] = 0; order.push(name); } need[name] += n; }
    wantList.innerHTML = '';
    needList.innerHTML = '';
    wants.forEach(function (it) {
      var name = it[0], qty = state.want[name], batch = makes(it), dish = DISH[name];
      if (dish) {
        dish[2].forEach(function (n) { add(n, qty); });
        if (dish[6]) add('Anything you like', dish[6] * qty);
      } else if (it[4].length) {
        it[4].forEach(function (r) { add(r[0], Math.ceil(qty / batch) * (r[1] || 1)); });
      } else add(name, qty);

      function change(n) { return function () { if (n > 0) state.want[name] = n; else delete state.want[name]; save(); renderList(); }; }
      var li = make('li', 'want'), label = make('span', 'name');
      label.appendChild(itemButton(name));
      li.appendChild(label);
      var less = stepButton('−', T('Fewer {0}', N(name)), change(qty - batch));
      less.disabled = qty <= batch;
      li.appendChild(less);
      li.appendChild(make('span', 'qty', String(qty)));
      li.appendChild(stepButton('+', T('More {0}', N(name)), change(qty + batch)));
      li.appendChild(stepButton('✕', T('Remove {0}', N(name)), change(0)));
      if (batch > 1) li.appendChild(make('span', 'note', T('One craft makes {0}.', batch)));
      if (dish && dish[3]) li.appendChild(make('span', 'note', T('Helper: {0}', K(dish[3]))));
      if (it[5]) li.appendChild(make('span', 'note', T('Recipe: {0}', T(it[5]))));
      if (it[8]) li.appendChild(make('span', 'note', T('Guides disagree on this recipe, so check it in your game.')));
      wantList.appendChild(li);
    });

    var left = 0;
    order.forEach(function (name) {
      var li = make('li', 'need'), label = make('label'), box = make('input'), txt = make('span');
      box.type = 'checkbox';
      box.checked = (state.got[name] || 0) >= need[name];   // needing more later unticks it
      if (!box.checked) left++;
      box.addEventListener('change', function () {
        if (box.checked) state.got[name] = need[name]; else delete state.got[name];
        save();
        updateCount(box.checked ? -1 : 1);
      });
      txt.appendChild(make('strong', '', need[name] + ' × ' + anyDish(name)));
      var h = hint(name);
      if (h && !DISH[name]) txt.appendChild(make('small', '', h));
      label.appendChild(box);
      label.appendChild(txt);
      var p = pic(name);
      if (p) label.insertBefore(p, txt);
      li.appendChild(label);
      if (ITEM[name]) {
        var info = button('ing', T('Info'));
        info.dataset.item = name;
        info.setAttribute('aria-label', T('Info: {0}', N(name)));
        li.appendChild(info);
      }
      needList.appendChild(li);
    });
    // forget ticks for things no longer needed
    Object.keys(state.got).forEach(function (n) { if (!need[n]) delete state.got[n]; });

    function updateCount(d) {
      left += d;
      var total = order.length, c = $('tab-count');
      $('need-progress').innerHTML = T('{0} of {1} collected', '<b>' + (total - left) + '</b>', total) + (left ? '' : T('. Time to craft! 🎉'));
      c.textContent = left;
      c.hidden = !left;
      c.setAttribute('aria-label', T('{0} things left to collect', left));
    }
    updateCount(0);
    $('list-empty').hidden = !!wants.length;
    $('list-full').hidden = !wants.length;
    all('.heart').forEach(paintHeart);
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-want]');
    if (!b) return;
    e.preventDefault();   // do not open or close the item row
    var name = b.dataset.want;
    if (state.want[name]) delete state.want[name]; else state.want[name] = makes(ITEM[name]);
    save();
    renderList();
  });
  $('list-clear').addEventListener('click', function () {
    if (!confirm(T('Clear the whole shopping list?'))) return;
    state.want = {};
    state.got = {};
    save();
    renderList();
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-item]');
    if (b) location.hash = '#find=' + encodeURIComponent(b.dataset.item);
  });

  // ---------- dishes ----------
  var TYPES = [['Salad', '🥗 Salads'], ['Soup', '🍲 Soups'], ['Bread', '🍞 Breads'], ['Steak', '🍔 Hamburger steaks'], ['Smoothie', '🥤 Smoothies']];
  var dishType = '', dishBox = $('dish-list');
  function dishCard(d) {
    var box = make('div', 'dish'), top = make('div', 'dish-top'), txt = make('span', 'txt'), dl = make('dl');
    var p = pic(d[0]);
    if (p) top.appendChild(p);
    txt.appendChild(make('strong', '', N(d[0])));
    if (d[5]) txt.appendChild(dlcTag());
    if (otherName(d[0])) txt.appendChild(make('small', 'other', otherName(d[0])));
    top.appendChild(txt);
    if (ITEM[d[0]]) top.appendChild(heartButton(d[0]));
    box.appendChild(top);
    box.appendChild(dishParts(d));
    if (d[3]) box.appendChild(helperLine(d));
    addDishFacts(dl, d);
    box.appendChild(dl);
    return box;
  }
  var CARDS = [];
  TYPES.forEach(function (t) {
    var head = make('h3', '', T(t[1]));
    dishBox.appendChild(head);
    DATA.dishes.forEach(function (d) {
      if (d[1] !== t[0]) return;
      var el = dishCard(d);
      dishBox.appendChild(el);
      CARDS.push({ d: d, el: el, head: head });
    });
  });
  [['', 'All']].concat(TYPES).forEach(function (t) {
    var b = button('chip' + (t[0] ? '' : ' on'), T(t[1]));
    b.addEventListener('click', function () {
      dishType = t[0];
      all('#dish-types .chip').forEach(function (c) { c.classList.toggle('on', c === b); });
      filterDishes();
    });
    $('dish-types').appendChild(b);
  });
  ['Sweet', 'Sour', 'Spicy', 'Bitter', 'Dry', 'Plain'].forEach(function (f) { $('dish-flavour').appendChild(make('option', '', F(f))).value = f; });
  $('dish-flavour').addEventListener('change', filterDishes);
  $('dish-nohelp').addEventListener('change', filterDishes);
  // everything a dish asks for by name, except other dishes
  var PANTRY = [];
  DATA.dishes.forEach(function (d) { d[2].forEach(function (n) { if (!DISH[n] && PANTRY.indexOf(n) === -1) PANTRY.push(n); }); });
  PANTRY.forEach(function (n) {
    var b = itemButton(n);
    delete b.dataset.item;
    b.classList.toggle('on', !!state.have[n]);
    b.setAttribute('aria-pressed', !!state.have[n]);
    b.addEventListener('click', function () {
      if (state.have[n]) delete state.have[n]; else state.have[n] = 1;
      b.classList.toggle('on', !!state.have[n]);
      b.setAttribute('aria-pressed', !!state.have[n]);
      save();
      filterDishes();
    });
    $('pantry-chips').appendChild(b);
  });
  $('pantry-clear').addEventListener('click', function () {
    state.have = {};
    save();
    all('#pantry-chips .ing').forEach(function (b) { b.classList.remove('on'); b.setAttribute('aria-pressed', 'false'); });
    filterDishes();
  });
  function canCook(d) { return d[2].every(function (n) { return DISH[n] ? canCook(DISH[n]) : state.have[n]; }); }
  function filterDishes() {
    var f = $('dish-flavour').value, alone = $('dish-nohelp').checked, some = Object.keys(state.have).length > 0, shown = 0;
    all('h3', dishBox).forEach(function (h) { h.hidden = true; });
    CARDS.forEach(function (c) {
      var ok = (!dishType || c.d[1] === dishType) && (!f || c.d[4] === f) && (!alone || !c.d[3] && c.d[1] !== 'Bread') && (!some || canCook(c.d));
      c.el.hidden = !ok;
      if (ok) { shown++; c.head.hidden = false; }
    });
    $('dish-count').textContent = shown === CARDS.length ? '' : some ? T('{0} dishes you can cook with what you tapped.', shown) : T('{0} of {1} dishes', shown, CARDS.length);
  }
  filterDishes();

  // berries and ingredients: picture, both names, flavour, then where to find it
  all('.foods > li[data-i]').forEach(function (li) {
    var name = li.dataset.i, txt = make('div', 'txt'), nm = button('nm', N(name)), p = pic(name);
    nm.dataset.item = name;
    txt.appendChild(nm);
    if (otherName(name)) txt.appendChild(make('span', 'other', ' ' + otherName(name)));
    if (flavour(name)) txt.appendChild(flavourLink(flavour(name)));
    if (ITEM[name] && ITEM[name][6]) txt.appendChild(dlcTag());
    while (li.firstChild) txt.appendChild(li.firstChild);
    if (p) { p.dataset.item = name; li.appendChild(p); }
    li.appendChild(txt);
    li.dataset.also = name + ' ' + zhName(name);
  });

  // every flavour: what Mosslax gives, foods from strongest to weakest, and who likes it
  var FOODS = DATA.items.filter(function (it) { return flavour(it[0]); });
  Object.keys(FLAVOURS).forEach(function (f, n) {
    var box = make('details', 'group'), body = make('div', 'fold'), sum = make('summary', '', F(f) + ' '), help = FLAVOUR_HELP[f];
    box.id = 'flavour-' + f;
    sum.appendChild(make('small', '', '· ' + T(FLAVOURS[f][0])));
    box.appendChild(sum);
    [3, 2, 1, 0].forEach(function (lv) {
      var list = FOODS.filter(function (it) { return flavour(it[0]) === f && foodLevel(it[0]) === lv; });
      if (!list.length) return;
      function rank(it) { var d = DISH[it[0]]; return (it[6] ? 2 : 0) + (d && d[3] ? 1 : 0); }   // easiest to make first
      list.sort(function (a, b) { return rank(a) - rank(b); });
      body.appendChild(make('h3', '', T(LEVELS[lv])));
      if (lv) body.appendChild(make('p', 'gain', T(FLAVOURS[f][lv])));
      var chips = make('div', 'chips');
      list.forEach(function (it) {
        var d = DISH[it[0]], b = itemButton(it[0]);
        if (d && d[3]) b.appendChild(make('small', '', ' 🐾 ' + K(d[3])));
        if (it[6]) b.appendChild(dlcTag());
        chips.appendChild(b);
      });
      body.appendChild(chips);
    });
    if (help) {
      var a = make('a', '', T(help[1])), p = make('p');
      a.href = help[0];
      p.appendChild(a);
      body.appendChild(p);
    }
    var fans = DATA.pokemon.filter(function (p) { return likes(p).indexOf(f) !== -1; });
    if (fans.length) {
      var who = make('details', 'group'), inner = make('div', 'fold');
      who.appendChild(make('summary', '', '❤ ' + T('Pokémon that like it ({0})', fans.length)));
      inner.appendChild(monLinks(fans));
      who.appendChild(inner);
      body.appendChild(who);
    }
    box.appendChild(body);
    $('flavour-groups').appendChild(box);
  });
  // flavour words in the tips open the same page
  all('#howto .body strong, #tricks .body strong').forEach(function (el) {
    Object.keys(FLAVOURS).forEach(function (f) {
      if (el.textContent !== F(f) || el.closest('a')) return;
      var a = make('a', '', F(f));
      a.href = '#flavour-' + f;
      el.textContent = '';
      el.appendChild(a);
    });
  });

  // stacked rows: a name on top, then "label: text" lines. Easier to read on a phone than a wide table.
  function rowList(rows) {
    var ul = make('ul', 'rows');
    rows.forEach(function (r) {
      var li = make('li');
      li.appendChild(r[0]);
      if (r.also) li.dataset.also = r.also;
      if (r.id) li.id = r.id;
      r.slice(1).forEach(function (line) {
        if (!line[1]) return;
        var div = make('div', line[2] || '');
        if (line[0]) div.appendChild(make('b', '', line[0] + (ZH ? '：' : ': ')));
        div.appendChild(typeof line[1] === 'string' ? document.createTextNode(line[1]) : line[1]);
        li.appendChild(div);
      });
      ul.appendChild(li);
    });
    return ul;
  }

  // every material, grouped
  [
    ['Wood & plants', ['Small log', 'Lumber', 'Sturdy stick', 'Leaf', 'Vine rope', 'Glowing mushrooms', 'Honey']],
    ['Cloth & paper', ['Twine', 'Fluff', 'Wastepaper', 'Paper']],
    ['Stone & building', ['Stone', 'Squishy clay', 'Brick', 'Limestone', 'Concrete', 'Glass', 'Nonburnable garbage']],
    ['Metal & gems', ['Copper ore', 'Copper ingot', 'Iron ore', 'Iron ingot', 'Gold ore', 'Gold ingot', 'Pokémetal fragment', 'Pokémetal', 'Rare Pokémetal fragment', 'Rare Pokémetal', 'Crystal fragment', 'Tinkagear']],
    ['Beach', ['Seashell', 'Sea glass fragments']],
    ['Special', ['Stardust', 'Star Piece', 'Strange strings', 'Armor fragment', 'Cotton Spores']]
  ].forEach(function (g) {
    var rows = g[1].filter(function (n) { return ITEM[n]; }).map(function (n) {
      var it = ITEM[n], where = it[3] ? whereText(it[3]) : it[4].length ? T('Workbench') : '';
      if (DATA.litter[n]) where += (where ? ' · ' : '') + T('dropped by {0}', pick(DATA.litter[n].slice(0, 3)).map(M).join(', '));
      return [itemButton(n), ['', it[2] && T(it[2])], [T('Get it'), where, 'who']];
    });
    if (!rows.length) return;
    $('material-tables').appendChild(make('h3', '', T(g[0])));
    $('material-tables').appendChild(rowList(rows));
  });

  // every habitat and who it attracts
  ['Main game', 'Bubbly Basin (Expansion Pass)', 'Dazzling Decorations (Expansion Pass)', 'Events'].forEach(function (title, g) {
    var rows = [];
    DATA.habitats.forEach(function (h, i) {
      if (h[2] !== g) return;
      var who = DATA.pokemon.filter(function (p) { return p[6].some(function (w) { return w[0] === i; }); });
      var name = make('span'), zh = X.h[i] || [], needs = [];
      name.appendChild(make('strong', '', habName(i)));
      if (zh[0]) name.appendChild(make('span', 'other', ' ' + (ZH ? h[0] : zh[0])));
      if (zh[2] & 1) needs.push(T('⚡ needs power'));
      if (zh[2] & 2) needs.push(T('🔥 light the fire'));
      var row = [name, ['', habParts(i) + (needs.length ? ' (' + needs.join(', ') + ')' : '')], [T('Attracts'), monLinks(who, function (p) {
        var area = p[6].filter(function (w) { return w[0] === i; })[0][4];   // empty = anywhere
        return area && onlyIn(area.replace(' or a Cloud Island', ''));
      }), 'who']];
      row.also = h[0] + ' ' + (zh[0] || '');
      rows.push(row);
    });
    if (!rows.length) return;
    var box = make('details', 'group');
    box.appendChild(make('summary', '', T(title) + ' (' + rows.length + ')'));
    box.appendChild(rowList(rows));
    $('habitat-groups').appendChild(box);
  });

  // every skill and who has it
  var SKILL_INFO = [
    ['Build', 'Builds houses and buildings from kits.'],
    ['Bulldoze', 'Knocks down, rebuilds or moves buildings.'],
    ['Chop', 'Turns Small logs into Lumber, and slices watermelons.'],
    ['Crush', 'Runs the Concrete mixer and crushes berries into paint.'],
    ['Burn', 'Lights campfires and ovens, smelts ore, and bakes clay into Bricks.'],
    ['Recycle', 'Turns Nonburnable garbage into Iron ore, and Wastepaper into Paper.'],
    ['Litter', 'Drops free materials near its home. Happier Pokémon drop more. See what each one drops in Busy-bee setups.'],
    ['Gather', 'Picks up items lying around and puts them in a Community Box.'],
    ['Grow', 'Makes plants and crops grow a stage faster, once a day each.'],
    ['Water', 'Uses a full Water basin to water nearby fields and plants.'],
    ['Generate', 'Makes electricity for lights and machines.'],
    ['Trade', 'Swaps items with you at a powered Cash register on a table. Items it likes are worth 50% more.'],
    ['Search', 'Helps you find buried items.'],
    ['Fly', 'Flies you to a Pokémon you are looking for.'],
    ['Teleport', 'Instantly takes you to a Pokémon you are looking for.'],
    ['Hype', 'Dances when music plays and cheers everyone up. Needed for the Rocky Ridges party.'],
    ['Storage', 'Carries extra items for you.'],
    ['Explode', 'Can be fired from a cannon to blast everything around it.'],
    ['Collect', 'Swaps rare items for feathers and relics.'],
    ['Gather Honey', 'Gives you furniture for Honey.'],
    ['Rarify', 'Turns Star Pieces into Rare Pokémetal.'],
    ['Engineer', 'Leads huge building projects and makes Tinkagears.'],
    ['Party', 'Helps you cook for parties.'],
    ['Paint', 'Recolours your furniture and items.'],
    ['Appraise', 'Tells you what Lost Relics are.'],
    ['DJ', 'Plays your music CDs.'],
    ['Illuminate', 'Lights up the whole town.'],
    ['Eat', 'Gives a daily bonus for food.'],
    ['Dream Island', 'Flies you to Dream Islands.'],
    ['Yawn', 'Tells you how humid it is. Also part of the Withered Wasteland story.'],
    ['Transform', 'That\'s you! Powers up your moves.'],
    ['Scrub', 'Cleans Grubby pearls into Shiny pearls.'],
    ['Trendsetting', 'Shows accessories at the shop and rates your outfit photos.']
  ];
  // where the guide shows how to use it
  var SKILL_HELP = {
    Litter: 'setups', Gather: 'setups', Grow: 'crop-tips', Water: 'crop-tips', Trade: 'how-trade', Generate: 'how-power', Collect: 'how-collect',
    Build: 'homes', Bulldoze: 'how-center', Fly: 'homes', Teleport: 'homes', Search: 'how-relics', Storage: 'bring', 'Dream Island': 'islands',
    Burn: 'helpers', Chop: 'helpers', Crush: 'helpers', Recycle: 'helpers', Hype: 'helpers', Party: 'foodinfo'
  };
  function skillHelp(k) {
    if (!SKILL_HELP[k]) return '';
    var el = make('a', '', T('How to use it'));
    el.href = '#' + SKILL_HELP[k];
    return el;
  }
  $('skill-list').appendChild(rowList(SKILL_INFO.map(function (s) {
    var who = DATA.pokemon.filter(function (p) { return p[5].indexOf(s[0]) !== -1; }), name = make('span');
    name.appendChild(make('strong', '', K(s[0]) + ' (' + who.length + ')'));
    if (X.k[s[0]] && X.k[s[0]] !== s[0]) name.appendChild(make('span', 'other', ' ' + (ZH ? s[0] : X.k[s[0]])));
    var row = [name, ['', T(s[1])], ['', skillHelp(s[0])], [T('Who'), monLinks(who), 'who']];
    row.id = skillId(s[0]);
    row.also = s[0] + ' ' + (X.k[s[0]] || '');
    return row;
  })));

  // ---------- filters on the checklist ----------
  var pokeBox = $('poke-search'), pokeSkill = $('poke-skill'), pokeTodo = $('poke-todo');
  SKILL_INFO.map(function (s) { return s[0]; }).sort().forEach(function (k) { pokeSkill.appendChild(make('option', '', K(k))).value = k; });
  function filterPokes() {
    var q = norm(pokeBox.value.trim()), k = pokeSkill.value, on = q || k || pokeTodo.checked, any = false;
    ROWS.forEach(function (r) {
      var ok = (!q || r.name.indexOf(q) !== -1) && (!k || r.p[5].indexOf(k) !== -1) && (!pokeTodo.checked || !r.input.checked);
      r.li.classList.toggle('f-hide', !ok);
    });
    GROUPS.forEach(function (g, i) {
      var left = g.box.querySelectorAll('li:not(.f-hide)').length;
      g.box.classList.toggle('f-hide', !left);
      g.box.open = on ? !!(left && (q || k || i === 0)) : i === 0;
      if (left) any = true;
    });
    $('poke-none').classList.toggle('f-hide', any);
    var info = $('poke-skill-info'), help = k && skillHelp(k);
    info.textContent = k ? T(SKILL_INFO.filter(function (s) { return s[0] === k; })[0][1]) + ' ' : '';
    if (help) info.appendChild(help);
  }
  pokeBox.addEventListener('input', filterPokes);
  pokeSkill.addEventListener('change', filterPokes);
  pokeTodo.addEventListener('change', filterPokes);
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-mon]');
    if (b) location.hash = '#row-' + b.dataset.mon;
  });

  // ---------- daily reset at 5 AM ----------
  function dayKey() {
    var d = new Date(Date.now() - 5 * 3600 * 1000);
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }
  function checkDailyReset() {
    var k = dayKey();
    if (state.daily.day !== k) {
      state.daily = { day: k, checks: {} };
      save();
      all('[data-daily] input').forEach(function (b) { b.checked = false; });
    }
    var now = new Date();
    var next = new Date(now);
    next.setHours(5, 0, 0, 0);
    if (next <= now) next.setDate(next.getDate() + 1);
    var mins = Math.round((next - now) / 60000);
    var h = Math.floor(mins / 60), m = mins % 60;
    var done = all('[data-daily] input:checked').length;
    var total = all('[data-daily] input').length;
    $('reset-note').textContent =
      (done === total ? T('All done for today! 🎉') : T('{0} of {1} done.', done, total)) + ' ' +
      (h ? T('Resets in {0}h {1}m (5 AM).', h, m) : T('Resets in {0}m (5 AM).', m));
  }

  // ---------- event countdown (dates are the phone's own date) ----------
  // [name, first day, last day, what to do]
  var EVENTS = [
    ["Delibird's Gift Swap, Part 1", [2026, 12, 11], [2026, 12, 25], 'Swap White gift boxes from Dream Islands with Delibird.'],
    ["Delibird's Gift Swap, Part 2", [2026, 12, 26], [2027, 1, 9], 'Swap Red gift boxes for New Year items.']
  ];
  function showEvents() {
    var now = new Date(), today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    function days(d) { return Math.round((Date.UTC(d[0], d[1] - 1, d[2]) - today) / 86400000); }
    function plural(n) { return n === 1 ? T('1 day') : T('{0} days', n); }
    var out = $('event-now');
    out.innerHTML = '';
    EVENTS.forEach(function (ev) {
      var start = days(ev[1]), end = days(ev[2]);
      if (end < 0 || start > 3) return;
      var when = start > 0 ? T('starts in {0}', plural(start)) : end === 0 ? T('last day today!') : start === 0 ? T('starts today!') : T('{0} left', plural(end));
      var box = make('div', 'event-now');
      box.appendChild(make('b', '', '🎁 ' + T(ev[0]) + (ZH ? '：' : ': ') + when));
      var line = make('div', '', T(ev[3]) + ' ');
      var a = make('a', '', T('See the event'));
      a.href = '#events';
      line.appendChild(a);
      box.appendChild(line);
      out.appendChild(box);
    });
  }

  // ---------- checkboxes ----------
  function isDaily(box) { return !!box.closest('[data-daily]'); }

  function updateProgress() {
    function count(sel, text) {
      var boxes = all(sel);
      return T(text, '<b>' + boxes.filter(function (b) { return b.checked; }).length + '</b>', boxes.length);
    }
    $('story-progress').innerHTML = count('[data-group=story] input', '{0} of {1} story steps done');
    $('ending-progress').innerHTML = count('[data-group=ending] input', '{0} of {1} ending deliveries ready');
    $('poke-progress').innerHTML = count('input[data-group=poke]', '{0} of {1} Pokémon found');
    GROUPS.forEach(function (g) {
      g.count.textContent = '(' + T('{0} of {1}', g.box.querySelectorAll('input:checked').length, g.box.querySelectorAll('input').length) + ')';
    });
    checkDailyReset();
  }

  all('input[type=checkbox][data-id]').forEach(function (box) {
    var id = box.dataset.id;
    box.checked = isDaily(box) ? !!state.daily.checks[id] : !!state.checks[id];
    box.addEventListener('change', function () {
      if (isDaily(box)) {
        checkDailyReset();
        state.daily.checks[id] = box.checked;
      } else {
        state.checks[id] = box.checked;
      }
      save();
      updateProgress();
      renderFavs();
    });
  });

  // ---------- favourites ----------
  // skill words in the tips open the explanation too
  all('.body strong').forEach(function (el) {
    if (el.closest('a, summary, #skills')) return;
    SKILL_INFO.forEach(function (s) {
      if (s[0] === 'Paint' || el.textContent !== K(s[0])) return;   // "Paint" in the tips is the item
      var a = make('a', '', K(s[0]));
      a.href = '#' + skillId(s[0]);
      el.textContent = '';
      el.appendChild(a);
    });
  });

  function renderFavs() {
    var grid = $('fav-grid');
    grid.innerHTML = '';
    var ids = Object.keys(state.favs).filter(function (k) { return state.favs[k] && BY_ID[k]; });
    ids.forEach(function (id) {
      var p = BY_ID[id], card = make('div', 'fav'), sk = make('div', 'skills');
      card.appendChild(sprite(p.dex, p.name));
      card.appendChild(make('b', '', p.name));
      skillTags(sk, p.p);
      card.appendChild(sk);
      card.appendChild(make('small', '', p.note));
      if (state.checks[id]) card.appendChild(make('div', 'found', T('✓ Found')));
      grid.appendChild(card);
    });
    $('fav-empty').style.display = ids.length ? 'none' : '';
    all('.star').forEach(function (st) {
      var on = !!state.favs[st.dataset.id];
      st.classList.toggle('on', on);
      st.textContent = on ? '★' : '☆';
    });
  }
  all('.star').forEach(function (st) {
    st.addEventListener('click', function () {
      state.favs[st.dataset.id] = !state.favs[st.dataset.id];
      save();
      renderFavs();
    });
  });

  // ---------- one topic at a time ----------
  var TAB_NAMES = {
    cooking: 'Dishes', foods: 'Berries and ingredients', foodinfo: 'How it works', mosslax: 'Flavours',
    collect: 'Checklist', favs: 'Favourites', habitats: 'Habitats', skills: 'Skills', friends: 'Friendship',
    story: 'Steps', start: 'Getting started', moves: 'Moves', ending: 'The ending',
    howto: 'Questions', tricks: 'Tricks', setups: 'Busy-bee setups', farming: 'Farming', helpers: 'Helpers',
    homes: 'Houses and teleport', decor: 'Decorating', materials: 'Materials', coins: 'Life Coins',
    islands: 'Dream Islands', events: 'Events'
  };
  var ORDER = { food: ['cooking', 'foods', 'mosslax', 'foodinfo'], mon: ['collect', 'habitats', 'skills', 'friends', 'favs'], story: ['story', 'start', 'moves', 'ending'] };
  var PAGES = {}, current = '', depth = 0, scrollTimer = 0;
  all('[data-page]').forEach(function (s) { if (s.id) (PAGES[s.dataset.page] = PAGES[s.dataset.page] || []).push(s.id); });
  Object.keys(ORDER).forEach(function (p) { PAGES[p] = ORDER[p]; });
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

  function showSection(id) {
    var page = $(id).dataset.page, tabs = $('subtabs'), list = PAGES[page];
    all('[data-page]').forEach(function (s) { s.hidden = page === 'home' ? s.dataset.page !== 'home' : s.id !== id; });
    $('hero').hidden = page !== 'home';
    $('back-btn').hidden = page === 'home';
    tabs.innerHTML = '';
    tabs.hidden = page === 'home' || list.length < 2;
    if (!tabs.hidden) list.forEach(function (s) {
      var a = make('a', 'chip' + (s === id ? ' on' : ''), T(TAB_NAMES[s]));
      a.href = '#' + s;
      if (s === id) a.setAttribute('aria-current', 'page');
      tabs.appendChild(a);
      if (s === id) tabs.scrollLeft = Math.max(0, a.offsetLeft - 60);
    });
    all('#tabs a').forEach(function (a) { a.classList.toggle('on', $(a.getAttribute('href').slice(1)).dataset.page === page); });
    current = id;
  }
  function settle(scroll) { scroll(); requestAnimationFrame(scroll); }   // once more after the browser's own jump
  function flash(el) {
    el.classList.add('flash');
    setTimeout(function () { el.classList.remove('flash'); }, 2500);
  }
  function route() {
    var h = '', saved = history.state && history.state.bao ? history.state : null, target = null;
    try { h = decodeURIComponent(location.hash.slice(1)); } catch (e) {}
    if (h.indexOf('find=') === 0) {
      search.value = search.dataset.typing ? search.value : (ITEM[h.slice(5)] ? N(h.slice(5)) : h.slice(5));
      showSection('items');
      showFind(search.value);
    } else if (h.indexOf('skill=') === 0) {
      pokeBox.value = '';
      pokeSkill.value = h.slice(6);
      pokeTodo.checked = false;
      filterPokes();
      showSection('collect');
    } else {
      if (/^t\d+$/.test(h)) blocks();
      target = h && $(h);
      var sec = target && target.closest('[data-page]');
      if (!sec) { sec = $('home'); target = null; }
      if (sec.id === 'items') { search.value = ''; showFind(''); }
      if (/^row-/.test(h) && target.classList.contains('f-hide')) {
        pokeBox.value = '';
        pokeSkill.value = '';
        pokeTodo.checked = false;
        filterPokes();
      }
      showSection(sec.id);
      if (target === sec) target = null;
      for (var d = target; d; d = d.parentElement) if (d.tagName === 'DETAILS') d.open = true;
    }
    if (current !== 'items') search.value = '';
    delete search.dataset.typing;
    if (saved) {   // back, forward or a reload: go to where Bao was
      depth = saved.depth;
      settle(function () { window.scrollTo(0, saved.y || 0); });
    } else {
      history.replaceState({ bao: 1, depth: ++depth, y: 0 }, '');
      if (target) {
        settle(function () { target.scrollIntoView({ block: /^(row-|t\d)/.test(h) ? 'center' : 'start' }); });
        if (/^(row-|skill-|t\d)/.test(h)) flash(target);
      } else settle(function () { window.scrollTo(0, 0); });
    }
    $('top-btn').classList.toggle('show', window.scrollY > 600);
  }
  function rememberScroll() {
    clearTimeout(scrollTimer);
    scrollTimer = 0;
    if (history.state && history.state.bao) history.replaceState({ bao: 1, depth: history.state.depth, y: window.scrollY }, '');
  }
  window.addEventListener('hashchange', route);
  document.addEventListener('click', function (e) {   // runs before the link or button moves the page
    if (e.target.closest('a, button')) rememberScroll();
    var a = e.target.closest('a[href^="#"]');
    if (a && a.getAttribute('href') === location.hash) window.scrollTo({ top: 0, behavior: 'smooth' });
  }, true);
  window.addEventListener('pagehide', rememberScroll);
  $('back-btn').addEventListener('click', function () {
    if (depth > 1) history.back(); else location.hash = '#home';
  });

  search.addEventListener('input', function () {
    var q = search.value;
    if (current !== 'items') { search.dataset.typing = 1; location.hash = '#find=' + encodeURIComponent(q); return; }
    history.replaceState(history.state, '', '#find=' + encodeURIComponent(q));
    showFind(q);
    window.scrollTo(0, 0);
  });
  search.addEventListener('keydown', function (e) { if (e.key === 'Enter') search.blur(); });

  // ---------- back to top ----------
  var topBtn = $('top-btn');
  window.addEventListener('scroll', function () {
    topBtn.classList.toggle('show', window.scrollY > 600);
    if (!scrollTimer) scrollTimer = setTimeout(rememberScroll, 600);
  }, { passive: true });
  topBtn.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });

  // ---------- start ----------
  checkDailyReset();
  all('[data-daily] input').forEach(function (b) { b.checked = !!state.daily.checks[b.dataset.id]; });
  updateProgress();
  renderFavs();
  renderList();
  showEvents();
  var firstTodo = all('[data-group=story] input').filter(function (b) { return !b.checked; })[0];
  if (firstTodo && firstTodo.closest('.group')) firstTodo.closest('.group').open = true;   // the story part Bao is on
  if (history.state && !history.state.bao) history.replaceState(null, '');
  route();
  setInterval(function () { checkDailyReset(); showEvents(); }, 60000);

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }
})();
