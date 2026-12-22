const KEY = 'kr2tutor';
  let S = { cur: null, step: {}, best: {}, done: {}, ok: {} };
  try { S = Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  const app = document.getElementById('app');
  const math = el => { if (window.renderMathInElement) renderMathInElement(el, { delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }], throwOnError: false }); };
  const mod = id => COURSE.find(m => m.id === id);
  const figHTML = (spec, cap) => spec ? '<figure class="fig"><svg class="fsvg" role="img" aria-label="Рисунок"></svg>' + (cap ? '<figcaption>' + cap + '</figcaption>' : '') + '</figure>' : '';
  const drawFigs = (root, specs) => { const svgs = root.querySelectorAll('svg.fsvg'); specs.filter(Boolean).forEach((s, i) => svgs[i] && FIG.draw(svgs[i], s)); };

  function renderMap() {
    S.cur = null; save();
    const total = COURSE.reduce((a, m) => a + m.cards.length, 0);
    const seen = COURSE.reduce((a, m) => a + Math.min(m.cards.length, (S.best[m.id] || 0) + (S.done[m.id] ? 1 : 0)), 0);
    const next = COURSE.find(m => !S.done[m.id]);
    app.innerHTML = `
      <header class="hero">
        <h1>Готовимся к КР по рядам</h1>
        <p class="lead">Пошаговый курс до 6 баллов. Проходи модули сверху вниз. На каждом экране одна мысль и вопрос на проверку.</p>
        <div class="bar big"><i style="width:${Math.round(seen / total * 100)}%"></i></div>
        <p class="tag">Пройдено ${Math.round(seen / total * 100)}% курса${next ? ' · дальше: <b>' + next.title + '</b>' : ' · всё пройдено!'}</p>
        ${next ? `<button class="go" data-open="${next.id}">${S.best[next.id] ? 'Продолжить' : 'Начать'}: ${next.title} →</button>` : ''}
      </header>
      <ol class="mods">${COURSE.map((m, i) => {
        const b = Math.min(m.cards.length, (S.best[m.id] || 0) + (S.done[m.id] ? 1 : 0)), pc = Math.round(b / m.cards.length * 100);
        return `<li class="${S.done[m.id] ? 'done' : ''}"><button data-open="${m.id}">
          <span class="num">${S.done[m.id] ? '✓' : i}</span>
          <span class="mt"><b>${m.title}</b><small>${m.short} · ${m.time}${m.pts ? ' · ' + m.pts : ''}</small>
          <span class="bar"><i style="width:${pc}%"></i></span></span></button></li>`;
      }).join('')}</ol>
      <p class="tag reset"><button class="link" id="reset">Сбросить прогресс</button></p>`;
    math(app);
    app.querySelectorAll('[data-open]').forEach(b => b.addEventListener('click', () => open(b.dataset.open)));
    document.getElementById('reset').addEventListener('click', e => {
      const b = e.currentTarget;
      if (b.dataset.sure) { S = { cur: null, step: {}, best: {}, done: {}, ok: {} }; save(); renderMap(); }
      else { b.dataset.sure = '1'; b.textContent = 'Точно сбросить? Нажми ещё раз'; }
    });
    window.scrollTo(0, 0);
  }

  function open(id) { S.cur = id; if (S.done[id] && (S.step[id] || 0) >= mod(id).cards.length - 1) S.step[id] = 0; S.step[id] = S.step[id] || 0; save(); renderCard(); }

  function renderCard() {
    const m = mod(S.cur), i = S.step[m.id] || 0, c = m.cards[i], N = m.cards.length;
    const key = m.id + ':' + i;
    const unlocked = c.k === 't' || S.ok[key];
    let inner = `<h2>${c.h}</h2>${c.b ? '<div class="body">' + c.b + '</div>' : ''}`;
    const specs = [];
    if (c.k === 't') { inner += figHTML(c.fig, c.cap); specs.push(c.fig); }
    if (c.k === 'q') {
      inner += figHTML(c.fig, c.cap); specs.push(c.fig);
      inner += `<div class="q"><p class="qq">${c.q}</p><div class="opts">${c.o.map((o, j) => `<button class="opt" data-j="${j}">${o[0]}</button>`).join('')}</div><div class="fb" aria-live="polite"></div></div>`;
    }
    if (c.k === 'p') {
      inner += figHTML(c.tfig, ''); specs.push(c.tfig);
      inner += `<div class="paper">✍️ Реши на листке. Когда закончишь, открывай решение по шагам и сверяй с тем, что у тебя.</div>
        <ol class="sol"></ol><div class="solend" hidden><div class="ans">${c.ans.replace(/^Ответ:\s*/, '')}</div>${figHTML(c.fig, c.cap)}
        <p class="self">Сошлось с твоим решением?</p><div class="opts row"><button class="opt" data-s="1">Да, сошлось</button><button class="opt" data-s="0">Нет, ошибся</button></div><div class="fb"></div></div>
        <button class="go" id="reveal">Показать первый шаг решения</button>`;
      specs.push(c.fig);
    }
    app.innerHTML = `
      <div class="top"><button class="link" id="home">← Все модули</button><span class="tag">${m.title}</span></div>
      <div class="bar"><i style="width:${Math.round((i + 1) / N * 100)}%"></i></div>
      <p class="tag">Шаг ${i + 1} из ${N}</p>
      <article class="card k-${c.k}">${inner}</article>
      <nav class="nav"><button class="sec" id="prev" ${i === 0 ? 'disabled' : ''}>← Назад</button>
      <button class="go" id="next" ${unlocked ? '' : 'disabled'}>${i === N - 1 ? 'Закончить модуль ✓' : 'Дальше →'}</button></nav>
      <p class="tag hint" id="lock">${unlocked ? '' : (c.k === 'q' ? 'Ответь на вопрос, чтобы идти дальше.' : 'Открой решение до конца, чтобы идти дальше.')}</p>`;
    const card = app.querySelector('.card');
    math(app);
    drawFigs(card, specs);
    const unlock = () => { S.ok[key] = 1; save(); document.getElementById('next').disabled = false; document.getElementById('lock').textContent = ''; };

    if (c.k === 'q') {
      let tries = 0; const fb = card.querySelector('.fb');
      card.querySelectorAll('.opt').forEach(b => b.addEventListener('click', () => {
        const o = c.o[+b.dataset.j];
        if (b.classList.contains('bad') || card.querySelector('.opt.good')) return;
        if (o[1]) {
          b.classList.add('good'); fb.className = 'fb good'; fb.innerHTML = '<b>Правильно!</b> ' + o[2]; unlock();
        } else {
          tries++; b.classList.add('bad'); fb.className = 'fb bad'; fb.innerHTML = '<b>Не совсем.</b> ' + o[2];
          if (tries >= 2) { const j = c.o.findIndex(x => x[1]); card.querySelector(`.opt[data-j="${j}"]`).classList.add('good'); fb.innerHTML += '<br><b>Правильный ответ подсвечен зелёным.</b> Запомни его и иди дальше.'; unlock(); }
          else fb.innerHTML += '<br>Попробуй ещё раз.';
        }
        math(fb);
      }));
      if (S.ok[key]) { const j = c.o.findIndex(x => x[1]); card.querySelector(`.opt[data-j="${j}"]`).classList.add('good'); }
    }

    if (c.k === 'p') {
      const sol = card.querySelector('.sol'), end = card.querySelector('.solend'), rb = card.querySelector('#reveal');
      let shown = 0;
      const step = () => {
        if (shown < c.steps.length) { const li = document.createElement('li'); li.innerHTML = c.steps[shown]; sol.appendChild(li); math(li); shown++; rb.textContent = shown < c.steps.length ? 'Следующий шаг' : 'Показать ответ'; }
        else { end.hidden = false; rb.remove(); unlock(); }
      };
      rb.addEventListener('click', step);
      if (S.ok[key]) { while (shown < c.steps.length) step(); step(); }
      card.querySelectorAll('[data-s]').forEach(b => b.addEventListener('click', () => {
        const fb = end.querySelector('.fb');
        card.querySelectorAll('[data-s]').forEach(x => x.classList.remove('good', 'bad'));
        if (b.dataset.s === '1') { b.classList.add('good'); fb.className = 'fb good'; fb.innerHTML = '<b>Отлично!</b> Значит, этот тип задач у тебя получается.'; }
        else { b.classList.add('bad'); fb.className = 'fb bad'; fb.innerHTML = '<b>Это нормально.</b> Найди первый шаг решения, где у тебя получилось по-другому. Нажми «Назад» и перечитай экран про этот шаг. Потом реши задачу ещё раз, не глядя в решение.'; }
      }));
    }

    document.getElementById('home').addEventListener('click', renderMap);
    document.getElementById('prev').addEventListener('click', () => { if (i > 0) { S.step[m.id] = i - 1; save(); renderCard(); } });
    document.getElementById('next').addEventListener('click', () => {
      if (i < N - 1) { S.step[m.id] = i + 1; S.best[m.id] = Math.max(S.best[m.id] || 0, i + 1); save(); renderCard(); }
      else { S.done[m.id] = true; S.best[m.id] = N - 1; S.step[m.id] = 0; save(); renderMap(); }
    });
    window.scrollTo(0, 0);
  }

  document.addEventListener('keydown', e => {
    if (!S.cur || e.target.closest('input,textarea')) return;
    if (e.key === 'ArrowRight') { const n = document.getElementById('next'); if (n && !n.disabled) n.click(); }
    if (e.key === 'ArrowLeft') { const p = document.getElementById('prev'); if (p && !p.disabled) p.click(); }
  });

  const start = () => { if (S.cur && mod(S.cur)) renderCard(); else renderMap(); };
  if (window.renderMathInElement) start(); else window.addEventListener('load', start);
}
