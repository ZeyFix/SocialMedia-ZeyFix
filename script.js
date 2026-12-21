/* ===== TES 3 SONS : mets tes fichiers à côté de index.html et change les noms ici ===== */
/* Détection automatique des .mp3 du dépôt GitHub (les noms exacts n'ont alors plus d'importance). Mets false pour n'utiliser que la liste ci-dessous. */
var AUTO_DETECT = true;
var VOLUME = 0.25;       // volume des .mp3 (0 à 1), avant : 0.6
var VOLUME_SYNTH = 0.2;  // volume des ambiances de secours, avant : 0.5
var PISTES = [
  { src: 'La Fève - NO HOOK.mp3', titre: 'NO HOOK' },
  { src: 'Tiakola - Coeur de Pirate.mp3', titre: 'Coeur de Pirate' },
  { src: 'Tiakola - Mélo Décalé.mp3', titre: 'Mélo Décalé' }
];
(function(){
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(pointer: fine)').matches;
  var b = document.body, title = document.querySelector('.title'), cur = document.getElementById('cur'), lab = cur.querySelector('span');
  document.getElementById('yr').textContent = new Date().getFullYear();

  /* Projecteur, texte et curseur : on ne calcule que quand quelque chose bouge */
  var t1 = 0, tcEl = document.getElementById('tc'), sayp = document.getElementById('sayp'), flare = document.querySelector('.flare');
  sayp.innerHTML = sayp.textContent.split(' ').map(function(w){ return '<span class="w">' + w + '</span>'; }).join(' ');
  var words = [].slice.call(sayp.querySelectorAll('.w')), shown = 0, raf = 0, sraf = 0, tx = 0, ty = 0, lx = 0, ly = 0;

  function draw(){
    title.style.setProperty('--mx', lx + 'px');
    title.style.setProperty('--my', ly + 'px');
    flare.style.transform = 'translate(' + lx + 'px,' + ly + 'px) translate(-50%,-50%)';
  }
  function glide(){
    lx += (tx - lx) * .14; ly += (ty - ly) * .14;
    draw();
    raf = Math.abs(tx - lx) + Math.abs(ty - ly) > 1 ? requestAnimationFrame(glide) : 0;
  }
  function center(){ lx = tx = title.offsetWidth / 2; ly = ty = title.offsetHeight / 2; draw(); }
  center(); addEventListener('resize', center);
  if(document.fonts) document.fonts.ready.then(center);

  addEventListener('pointermove', function(e){
    if(e.pointerType !== 'mouse') return;
    if(fine) cur.style.transform = 'translate3d(' + e.clientX + 'px,' + e.clientY + 'px,0)';
    if(reduce || scrollY > innerHeight) return;
    var r = title.getBoundingClientRect();
    tx = e.clientX - r.left; ty = e.clientY - r.top;
    if(!raf) raf = requestAnimationFrame(glide);
  }, {passive:true});

  function onScroll(){
    sraf = 0;
    if(fine && !reduce && scrollY < innerHeight) title.style.translate = '0 ' + (scrollY * .16) + 'px';
    var q = sayp.getBoundingClientRect(), pg = Math.min(1, Math.max(0, (innerHeight * .82 - q.top) / (q.height + innerHeight * .3))), k = Math.round(pg * words.length);
    if(k !== shown){ shown = k; words.forEach(function(w, i){ w.classList.toggle('on', i < k); }); }
  }
  addEventListener('scroll', function(){ if(!sraf) sraf = requestAnimationFrame(onScroll); }, {passive:true});
  onScroll();

  function z(n){ return (n < 10 ? '0' : '') + n; }
  setInterval(function(){
    if(!t1 || document.hidden || scrollY > innerHeight) return;
    var fr = ((performance.now() - t1) / 1000 * 24) | 0;
    tcEl.textContent = z(fr / 86400 | 0) + ':' + z(fr / 1440 % 60 | 0) + ':' + z(fr / 24 % 60 | 0) + ':' + z(fr % 24);
  }, 125);

  /* Curseur : une pastille qui s'ouvre sur les liens */
  document.querySelectorAll('[data-c]').forEach(function(el){
    el.addEventListener('mouseenter', function(){ lab.textContent = el.dataset.c; cur.classList.add('big'); });
    el.addEventListener('mouseleave', function(){ cur.classList.remove('big'); });
  });

  /* Copier le pseudo Discord */
  var toast = document.getElementById('toast'), tt;
  document.getElementById('discord').addEventListener('click', function(){
    function done(){ toast.classList.add('show'); clearTimeout(tt); tt = setTimeout(function(){ toast.classList.remove('show'); }, 1800); }
    if(navigator.clipboard){ navigator.clipboard.writeText('zeyfix').then(done, done); } else { done(); }
  });

  /* Apparition des noms */
  if('IntersectionObserver' in window){
    var io = new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } }); }, {threshold:.35});
    document.querySelectorAll('.row').forEach(function(r, i){ r.style.setProperty('--i', i); io.observe(r); });
  } else { document.querySelectorAll('.row').forEach(function(r){ r.classList.add('in'); }); }

  /* ===== Bande son : 3 pistes (fichiers, sinon ambiances générées) ===== */
  var AC, master, IR, on = false, started = false, ti = -1, trk = null, sb = document.getElementById('snd'), sl = document.getElementById('sl'), tl = document.getElementById('trk');
  var MOODS = [
    {ch:[[73.4,110,174.6,220],[58.3,116.5,174.6,293.7],[87.3,130.8,174.6,220],[65.4,98,130.8,164.8]],cut:700,hit:8000,type:'sawtooth'},
    {ch:[[110,164.8,220,277.2],[87.3,130.8,174.6,220],[65.4,130.8,196,261.6],[98,146.8,196,246.9]],cut:1500,hit:0,type:'triangle'},
    {ch:[[82.4,123.5,164.8,196],[73.4,110,146.8,185],[65.4,98,130.8,155.6],[61.7,92.5,123.5,146.8]],cut:450,hit:5000,type:'sawtooth'}
  ];
  function initAC(){
    AC = new (window.AudioContext || window.webkitAudioContext)(); AC.resume();
    master = AC.createGain(); master.gain.value = 0; master.connect(AC.destination);
    var n = AC.sampleRate * 4; IR = AC.createBuffer(2, n, AC.sampleRate);
    for(var c = 0; c < 2; c++){ var d = IR.getChannelData(c); for(var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.5); }
  }
  function synth(v){
    var m = MOODS[v % MOODS.length], nodes = [], ivs = [], ci = 0, out = AC.createGain(), cv = AC.createConvolver(), wet = AC.createGain(), dry = AC.createGain(),
        lp = AC.createBiquadFilter(), lfo = AC.createOscillator(), lg = AC.createGain(), sub = AC.createOscillator(), sg = AC.createGain();
    out.gain.value = 0; out.connect(master); cv.buffer = IR; wet.gain.value = .55; dry.gain.value = .6; cv.connect(wet); wet.connect(out); dry.connect(out);
    function bus(x){ x.connect(dry); x.connect(cv); }
    lp.type = 'lowpass'; lp.frequency.value = m.cut; lp.Q.value = 2; bus(lp);
    lfo.frequency.value = .06; lg.gain.value = m.cut * .5; lfo.connect(lg); lg.connect(lp.frequency); lfo.start(); nodes.push(lfo);
    var os = m.ch[0].map(function(f, i){ var o = AC.createOscillator(), g = AC.createGain(); o.type = i % 2 ? 'triangle' : m.type; o.frequency.value = f; o.detune.value = (i - 1.5) * 6; g.gain.value = .09; o.connect(g); g.connect(lp); o.start(); nodes.push(o); return o; });
    sub.frequency.value = m.ch[0][0] / 2; sg.gain.value = .22; sub.connect(sg); sg.connect(out); sub.start(); nodes.push(sub);
    ivs.push(setInterval(function(){ ci = (ci + 1) % m.ch.length; var t = AC.currentTime; os.forEach(function(o, i){ o.frequency.setTargetAtTime(m.ch[ci][i], t, 2.5); }); sub.frequency.setTargetAtTime(m.ch[ci][0] / 2, t, 2.5); }, 12000));
    function hit(){
      if(!on) return;
      var o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime;
      o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(30, t + 1.2);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.5, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + 2.4);
      o.connect(g); bus(g); o.start(t); o.stop(t + 2.5);
    }
    if(m.hit){ ivs.push(setInterval(hit, m.hit)); setTimeout(hit, 1800); }
    out.gain.setTargetAtTime(1, AC.currentTime, 1.5);
    return { stop: function(){ ivs.forEach(clearInterval); out.gain.setTargetAtTime(0, AC.currentTime, .4); setTimeout(function(){ nodes.forEach(function(o){ try{ o.stop(); }catch(e){} }); out.disconnect(); }, 2000); } };
  }
  function fade(a, to, cb){
    clearInterval(a._t);
    var pas = VOLUME / 30; // garde la même durée de fondu quel que soit le volume
    a._t = setInterval(function(){
      var d = to - a.volume;
      if(Math.abs(d) <= pas){ a.volume = to; clearInterval(a._t); if(cb) cb(); return; }
      a.volume = Math.min(1, Math.max(0, a.volume + (d > 0 ? pas : -pas)));
    }, 60);
  }
  function mark(){ [].forEach.call(tl.children, function(x, i){ x.classList.toggle('act', i === ti); }); }
  function play(i){
    i = (i + PISTES.length) % PISTES.length;
    if(i === ti && trk) return;
    ti = i; mark();
    if(trk) trk.stop();
    var tk = { mode: null, dead: false }, a = new Audio(encodeURI(PISTES[i].src)); a.volume = 0; tk.el = a; trk = tk;
    tk.stop = function(){ tk.dead = true; if(tk.syn) tk.syn.stop(); else fade(a, 0, function(){ a.pause(); }); };
    function fb(){ if(tk.dead || tk.mode) return; tk.mode = 'synth'; tk.syn = synth(i); console.warn('Fichier audio introuvable :', a.src); if(tl.children[i]) tl.children[i].textContent = PISTES[i].titre + ' (introuvable)'; }
    function doFail(){
      if(tk.dead || tk.mode) return;
      var alt = PISTES[i].src.normalize('NFD');
      if(!tk.nfd && alt !== PISTES[i].src){ tk.nfd = true; a.src = encodeURI(alt); var q = a.play(); if(q && q.then) q.then(function(){ if(!tk.mode && !tk.dead){ tk.mode = 'file'; fade(a, VOLUME); } }, function(){}); return; }
      fb();
    }
    function fail(){ clearTimeout(tk.ft); tk.ft = setTimeout(doFail, 60); }
    a.addEventListener('error', fail);
    a.addEventListener('ended', function(){ play(i + 1); });
    var pr = a.play();
    if(pr && pr.then){ pr.then(function(){ if(!tk.mode && !tk.dead){ tk.mode = 'file'; fade(a, VOLUME); } }, function(e){ if(!e || e.name !== 'NotAllowedError') fail(); }); } else { fail(); }
  }
  function apply(){
    if(!trk) return;
    if(trk.mode === 'file'){ if(on){ trk.el.play().catch(function(){}); fade(trk.el, VOLUME); } else { var e = trk.el; fade(e, 0, function(){ e.pause(); }); } }
    AC.resume(); master.gain.setTargetAtTime(on ? VOLUME_SYNTH : 0, AC.currentTime, on ? 2 : .4);
  }
  function setOn(v){
    on = v; b.classList.toggle('playing', v); sb.setAttribute('aria-pressed', v); sl.textContent = v ? 'Son' : 'Muet';
    if(v && !started){ started = true; initAC(); master.gain.setTargetAtTime(VOLUME_SYNTH, AC.currentTime, 2); play(ti < 0 ? 0 : ti); } else apply();
  }
  function pick(i){ if(!started){ ti = i; setOn(true); } else { if(!on) setOn(true); play(i); } }
  function buildTracks(){
  tl.innerHTML = '';
  PISTES.forEach(function(t, i){
    var bt = document.createElement('button'); bt.type = 'button'; bt.textContent = t.titre; bt.title = t.titre;
    bt.addEventListener('click', function(){ pick(i); });
    bt.addEventListener('mouseenter', function(){ lab.textContent = 'Lire'; cur_big(true); });
    bt.addEventListener('mouseleave', function(){ cur_big(false); });
    tl.appendChild(bt);
  });
  mark();
  }
  buildTracks();
  function cur_big(v){ document.getElementById('cur').classList.toggle('big', v); }
  sb.addEventListener('click', function(){ setOn(!on); });
  addEventListener('keydown', function(e){ var n = parseInt(e.key, 10); if(n >= 1 && n <= PISTES.length) pick(n - 1); });

  /* Détection automatique des .mp3 du dépôt */
  (function(){
    if(!AUTO_DETECT || !/\.github\.io$/.test(location.hostname) || !window.fetch) return;
    var owner = location.hostname.split('.')[0], seg = location.pathname.split('/')[1] || '', repo = seg && seg.indexOf('.') < 0 ? seg : owner + '.github.io';
    fetch('https://api.github.com/repos/' + owner + '/' + repo + '/contents/').then(function(r){ return r.ok ? r.json() : []; }).then(function(list){
      var f = list.filter(function(x){ return x.type === 'file' && /\.mp3$/i.test(x.name); }).map(function(x){ return x.name; }).sort();
      if(!f.length) return;
      if(f.length === PISTES.length && f.every(function(n, k){ return n === PISTES[k].src; })) return;
      PISTES = f.map(function(n){ return { src: n, titre: n.replace(/\.mp3$/i, '') }; });
      buildTracks();
      if(started){ if(trk){ trk.stop(); trk = null; } var k = Math.min(Math.max(ti, 0), PISTES.length - 1); ti = -1; if(on) play(k); }
    }).catch(function(){});
  })();

  /* Ambiance colorée selon le réseau survolé */
  var leak = document.querySelector('.leak'), HUES = {
    Twitch:['rgba(145,70,255,.24)','rgba(70,40,200,.15)'], TikTok:['rgba(255,40,90,.2)','rgba(0,225,225,.14)'],
    Discord:['rgba(88,101,242,.26)','rgba(60,70,200,.16)'], X:['rgba(235,235,235,.14)','rgba(120,120,120,.1)'], Roblox:['rgba(230,60,50,.2)','rgba(255,150,60,.12)']
  };
  document.querySelectorAll('.row').forEach(function(r){
    var h = HUES[r.querySelector('em').textContent];
    r.addEventListener('mouseenter', function(){ if(h){ leak.style.setProperty('--a', h[0]); leak.style.setProperty('--b', h[1]); } });
    r.addEventListener('mouseleave', function(){ leak.style.removeProperty('--a'); leak.style.removeProperty('--b'); });
  });

  /* Écran d'entrée */
  var gate = document.getElementById('gate');
  function enter(withSound){
    gate.classList.add('go'); b.classList.add('ready'); t1 = performance.now(); sl.textContent = withSound ? 'Son' : 'Muet';
    if(withSound) setOn(true);
    setTimeout(function(){ gate.remove(); }, 2000);
  }
  document.getElementById('in').addEventListener('click', function(){ enter(true); });
  document.getElementById('out').addEventListener('click', function(){ enter(false); });

  /* Compteur de vues : une vue par visite (onglet), via un compteur public gratuit */
  (function(){
    var num = document.getElementById('vn'), box = document.getElementById('views');
    var K = 'zeyfix-site-vues-7k2q', B = 'https://countapi.mileshilliard.com/api/v1/', seen = false;
    try{ seen = sessionStorage.getItem('zf_vue') === '1'; }catch(e){}
    function call(op){ return fetch(B + op + '/' + K).then(function(r){ return r.status === 404 ? null : r.json(); }); }
    call(seen ? 'get' : 'hit').then(function(d){ return d || call('hit'); }).then(function(d){
      var v = d && parseInt(d.value, 10); if(!v && v !== 0) return;
      try{ sessionStorage.setItem('zf_vue', '1'); }catch(e){}
      box.classList.add('ok');
      if(reduce){ num.textContent = v.toLocaleString('fr-FR'); return; }
      var t0 = performance.now();
      (function step(n){ var p = Math.min(1, (n - t0) / 1800); num.textContent = Math.round(v * (1 - Math.pow(1 - p, 3))).toLocaleString('fr-FR'); if(p < 1) requestAnimationFrame(step); })(t0);
    }).catch(function(){});
  })();
})();
