const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const frame = $('#frame'), QUIZ = window.QUIZ, N = QUIZ.qs.length;
let i = 0, score = 0, streak = 0, answered = false;

/* ad refresh simulation */
const counts = {};
function refresh(slot) {
  counts[slot] = (counts[slot] || 0) + 1;
  $$('[data-slot="' + slot + '"]').forEach(el => {
    let rc = el.querySelector('.rc');
    if (!rc) { rc = document.createElement('span'); rc.className = 'rc'; el.appendChild(rc); }
    rc.textContent = 'refreshed ×' + counts[slot];
    el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
  });
  countSlots();
}
const uniq = (v, k, a) => a.indexOf(v) === k;
const slotsOf = mode => $$('[data-mode="' + mode + '"]').map(e => e.dataset.slot).filter(uniq);
setInterval(() => slotsOf('timer').forEach(refresh), 30000);
function countSlots() {
  const visible = $$('.ad').filter(e => e.offsetParent !== null).length;
  $('#slotcount').textContent = 'Ad slots on this page: ' + visible;
}

function adBox(slot, label, cls) {
  return `<div class="ad ${cls || 's300x250'}" data-slot="${slot}" data-mode="static"><b>${label}</b>refreshes when it enters view</div>`;
}

/* intro article, with an ad between paragraphs 2 and 3 */
(function () {
  const t = QUIZ.intro;
  $('#intro').innerHTML = `<div class="kicker">Read while you play · 2 min read</div><h2>${t.h}</h2>` +
    t.p.map((p, k) => `<p>${p}</p>` + (k === 1 ? adBox('intro-ad', 'In-article · 300×250') : '')).join('');
})();

/* related list */
const relHtml = QUIZ.related.map(r => `<div class="c" tabindex="0"><small>10 questions</small><b>${r[0]}</b><small>${r[1]}</small></div>`).join('');
$('#related-list').innerHTML = relHtml;

function render() {
  const c = $('#qcard');
  if (i >= N) {
    c.innerHTML = `<div class="result"><div class="hint">Quiz complete</div><div class="score">${score}/${N}</div>
      <p style="margin:8px 0 14px">${score >= N * .7 ? 'Strong result. You know this one.' : score >= N * .4 ? 'Good start. The stories below fill in the gaps.' : 'Plenty to learn here, and the stories below are a good place to start.'}</p>
      <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><button class="btn" id="share">Copy my score</button><button class="btn ghost" id="again">Play again</button></div>
      <p class="hint" id="shmsg" style="margin-top:10px"></p>
      <div style="text-align:left;margin-top:14px"><b>Up next in this topic</b><div class="chain">${relHtml}</div></div></div>`;
    $('#share').onclick = async () => {
      const m = `I scored ${score}/${N} on the ${QUIZ.title} quiz on Hindsight.`;
      try { await navigator.clipboard.writeText(m); $('#shmsg').textContent = 'Copied: ' + m; } catch (e) { $('#shmsg').textContent = 'Share text: ' + m; }
    };
    $('#again').onclick = () => { i = 0; score = 0; streak = 0; $('#feed').innerHTML = ''; $('#feedwrap').hidden = true; render(); goTop(); updatePts(); countSlots(); };
    return;
  }
  const q = QUIZ.qs[i];
  c.innerHTML = `<div class="qmeta"><span>Question ${i + 1} of ${N}</span><span class="dots">${QUIZ.qs.map((_, k) => `<i class="${k < i ? 'done' : k === i ? 'cur' : ''}"></i>`).join('')}</span></div>
  <div class="qtitle">${QUIZ.title}</div><h1 class="q">${q.q}</h1>
  <div class="opts">${q.o.map((o, k) => `<button class="opt" data-k="${k}">${o}</button>`).join('')}</div><div id="after"></div>`;
  $$('.opt').forEach(b => b.onclick = () => pick(+b.dataset.k));
  answered = false;
}

function pick(k) {
  if (answered) return; answered = true;
  const q = QUIZ.qs[i], ok = k === q.a, n = i + 1, last = n === N;
  $$('.opt').forEach(b => { b.disabled = true; const m = +b.dataset.k; if (m === q.a) b.classList.add('right'); else if (m === k) b.classList.add('wrong'); });
  if (ok) { score++; streak++; } else streak = 0;
  updatePts();
  $('#after').innerHTML = `<div class="expl" id="expl"><h3>${ok ? 'Correct.' : 'Not quite.'} ${q.h}</h3><p>${q.s}</p><a class="more" href="#story-${n}" id="morelink">Read the full story below</a></div>
   <div class="nextrow"><span class="hint">Full story unlocked below</span><button class="btn" id="next">${last ? 'See my result' : 'Next question'}</button></div>`;
  addStory(q, n);
  refresh('incontent1');
  $('#expl').scrollIntoView({ behavior: 'smooth', block: 'center' });
  $('#next').onclick = () => { i++; render(); slotsOf('q').forEach(refresh); goTop(); };
  $('#morelink').onclick = e => { e.preventDefault(); $('#story-' + n).scrollIntoView({ behavior: 'smooth', block: 'start' }); };
}

function addStory(q, n) {
  $('#feedwrap').hidden = false;
  const f = $('#feed'), d = document.createElement('article');
  d.className = 'story'; d.id = 'story-' + n;
  const words = q.p.join(' ').split(/\s+/).length, mins = Math.max(1, Math.round(words / 200));
  /* paragraphs 1-2 + ad show at once; paragraphs 3+ open with "Continue reading" (a click adds a second ad and refreshes it) */
  d.innerHTML = `<div class="kicker">Question ${n} · ${mins} min read</div><h3>${q.h}</h3>` +
    q.p.slice(0, 2).map(p => `<p>${p}</p>`).join('') + adBox('story' + n + '-a', 'In-article · 300×250') +
    `<div class="more-wrap"><button class="btn ghost" id="rm-${n}">Continue reading</button></div>
     <div class="rest" id="rest-${n}" hidden>${q.p.slice(2).map(p => `<p>${p}</p>`).join('')}${adBox('story' + n + '-b', 'In-article 2 · 300×250')}</div>`;
  f.appendChild(d);
  refresh('story' + n + '-a');
  $('#rm-' + n).onclick = e => {
    e.target.parentElement.hidden = true; $('#rest-' + n).hidden = false;
    refresh('story' + n + '-b');
  };
  if (n % 2 === 0) {
    const a = document.createElement('div');
    a.className = 'ad resp'; a.dataset.slot = 'between' + n; a.dataset.mode = 'static';
    a.innerHTML = '<b>Between stories · 728×90 desktop / 300×250 mobile</b>after every second story';
    f.appendChild(a); refresh('between' + n);
  }
  $('#feedcount').textContent = n + ' of ' + N + ' stories unlocked';
}
function goTop() { $('#qcard').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
function updatePts() { $('#pts').textContent = score * 10 + ' pts · streak ' + streak; }

function setView(m) {
  frame.classList.toggle('mobile', m);
  $('#bm').setAttribute('aria-pressed', m); $('#bd').setAttribute('aria-pressed', !m);
  setTimeout(countSlots, 50);
}
$('#bd').onclick = () => setView(false); $('#bm').onclick = () => setView(true);
$('#showads').onchange = e => document.body.classList.toggle('hide-ads', !e.target.checked);
setView(innerWidth < 700);
render();
['top-m', 'lb', 'rhs1', 'intro-ad'].forEach(refresh);
