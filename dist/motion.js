'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const all = s => Array.from(document.querySelectorAll(s));
  const two = n => String(n).padStart(2, '0');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width: 760px)');
  const mod = (n, count) => (n % count + count) % count;
  const story = $('story'), proof = $('proof');
  const urls = all('.film-actions a').map(a => a.href);

  // Do not let native prefetch distances on file: URLs pull the whole portfolio into RAM.
  const deferred = all('img[data-src]');
  function bringIn(img) {
    if (!img.dataset.src) return;
    img.src = img.dataset.src;
    img.removeAttribute('data-src');
    img.loading = 'eager';
  }
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        bringIn(entry.target);
        observer.unobserve(entry.target);
      }
    }, {rootMargin: '144px 0px'});
    deferred.forEach(img => observer.observe(img));
  } else deferred.forEach(bringIn);

  // Keep horizontal swipes local to the still. Let vertical drags and pinch zoom pass through.
  function swipe(area, change, enabled = () => true) {
    let start;
    area.addEventListener('touchstart', e => {
      start = e.touches.length === 1 && enabled() ? e.touches[0] : null;
    }, {passive: true});
    area.addEventListener('touchcancel', () => { start = null });
    area.addEventListener('touchend', e => {
      if (!start || !enabled()) return;
      const dx = e.changedTouches[0].clientX - start.clientX;
      const dy = e.changedTouches[0].clientY - start.clientY;
      start = null;
      if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy)*1.5) change(dx < 0 ? 1 : -1);
    }, {passive: true});
  }

  const menu = $('nav'), toggle = document.querySelector('.nav-toggle');
  function setMenu(open) {
    menu.classList.toggle('open',open);
    toggle.setAttribute('aria-expanded',String(open));
    toggle.setAttribute('aria-label',open ? '关闭导航' : '展开导航');
    if (open) menu.firstElementChild.focus({preventScroll: true});
  }
  toggle.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
  document.addEventListener('click', e => {
    if (!toggle.contains(e.target) && menu.classList.contains('open')) setMenu(false);
  });
  document.querySelector('.bar').addEventListener('focusout', e => {
    if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setMenu(false);
  });
  narrow.addEventListener('change', () => setMenu(false));
  const links = all('#nav a');
  if ('IntersectionObserver' in window) {
    const spy = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const a = links.find(link => link.hash === '#' + entry.target.id);
        if (!entry.isIntersecting) a.removeAttribute('aria-current');
        else a.setAttribute('aria-current', 'location');
      }
    },{rootMargin:'-15% 0px -78% 0px'});
    links.forEach(a => spy.observe($(a.hash.slice(1))));
  }

  // The name runs on the compositor. Only update the photo when the page scrolls.
  const cover = $('home'), portrait = $('portrait'), trackToggle = $('track-toggle');
  const bar = document.querySelector('.bar');
  const title = document.querySelector('.hero-name');
  let maxShift = 0;
  function sizeCover() {
    maxShift = Math.min(140,cover.offsetHeight*.055);
    schedule();
  }
  let paused = false, visible = true, pending = 0;
  function playState() {
    cover.classList.toggle('still',paused || !visible || document.hidden || reduced.matches);
    trackToggle.setAttribute('aria-label',paused ? '继续姓名滚动' : '暂停姓名滚动');
    trackToggle.classList.toggle('paused',paused);
  }
  function position() {
    pending = 0;
    const y = Math.max(0,scrollY);
    bar.classList.toggle('over-photo',y < 24);
    if (visible && !reduced.matches) {
      const shift = Math.min(y*.16,maxShift);
      portrait.style.setProperty('--object-y',shift+'px');
      title.style.setProperty('--name-y',shift*.35+'px');
    }
  }
  function schedule() {
    if (!pending) pending = requestAnimationFrame(position);
  }
  trackToggle.onclick = () => { paused = !paused; playState() };
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      playState();
      schedule();
    }).observe(cover);
  }
  reduced.addEventListener('change',() => { playState(); schedule() });
  document.addEventListener('visibilitychange',playState);
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('pageshow',sizeCover);
  addEventListener('resize',sizeCover);
  sizeCover();
  playState();
  position();

  // Load the storyboard notes, thumbnail strip and selected frame only when a work is opened.
  let loading, film, currentShot, scene;
  function loadNotes() {
    if (!loading) loading = new Promise((resolve,reject) => {
      const script = document.createElement('script');
      script.src = 'frames.js';
      script.onload = resolve;
      script.onerror = () => { script.remove(); loading = null; reject(new Error('frames')) };
      document.head.append(script);
    });
    return loading;
  }
  const strip = $('strip');
  async function openCut(id,index=0) {
    try { await loadNotes() } catch { notify('分镜暂时无法载入，请重试'); return }
    if (story.open) return;
    film = id;
    scene = window.portfolioCuts[id];
    $('story-title').textContent = scene.title;
    $('story-meta').textContent = scene.meta;
    $('story-synopsis').textContent = scene.idea;
    $('watch').href = urls[id-1];
    strip.style.setProperty('--frames','url("assets/shots/strip-'+id+'.webp")');
    strip.replaceChildren(...scene.frames.map((shot,i) => {
      const button = document.createElement('button');
      button.setAttribute('aria-label',two(i+1)+' · '+shot[0]+' '+shot[1]);
      button.title = shot[0]+' '+shot[1];
      button.style.setProperty('--pos',100*i/(scene.frames.length-1)+'%');
      button.onclick = () => select(i);
      return button;
    }));
    story.showModal();
    document.querySelector('.story-info').scrollTop = 0;
    select(index, true);
  }
  function select(index,instant=false) {
    const n = scene.frames.length;
    currentShot = mod(index,n);
    const [time,title,line,note] = scene.frames[currentShot];
    const num = two(currentShot+1);
    $('frame').src = 'assets/shots/'+film+'-'+num+'.avif';
    $('frame').alt = title + '，视频截图';
    $('timecode').textContent = '≈ '+time;
    $('frame-num').textContent = '分镜 '+num+' / '+two(n);
    $('shot-title').textContent = title;
    $('line').textContent = '“'+line+'”';
    $('note').textContent = note;
    [...strip.children].forEach((el,i) => {
      el.setAttribute('aria-pressed',String(currentShot === i));
      el.tabIndex = currentShot === i ? 0 : -1;
    });
    const active = strip.children[currentShot];
    if (strip.contains(document.activeElement)) active.focus({preventScroll:true});
    const position = active.offsetLeft - strip.offsetLeft + (active.offsetWidth - strip.clientWidth)/2;
    strip.scrollTo({left:position,behavior:reduced.matches || instant ? 'instant' : 'smooth'});
  }
  all('[data-work]').forEach(button => {
    button.addEventListener('click', () => openCut(Number(button.dataset.work), Number(button.dataset.frame || 1)-1));
  });
  const moveShot = dir => select(currentShot+dir);
  $('step-prev').onclick = () => moveShot(-1);
  $('step-next').onclick = () => moveShot(1);
  swipe($('monitor'),moveShot);
  story.addEventListener('close', () => {
    $('frame').removeAttribute('src');
    strip.style.removeProperty('--frames');
    strip.replaceChildren();
  });

  const archive = {
    violet: [['violet','Violet · 内容提取工作台']],
    set: [['set-entry','拍摄现场 · 玄关鞋架布景'],['set-air','拍摄现场 · 空气净化器摆位']],
    research: [['topics','选题库 · 按创作时间整理'],['peers','同赛道账号对照表'],['benchmarks','家装热门作品 · 标题和选题分类']],
    scripts: [['script','去家务化设计 · 分镜脚本节选'],['brief','苏泊尔 C65 · 分镜脚本节选']],
    library: [['covers','Eagle · 封面参考'],['type','Eagle · 字体样式'],['sounds','Eagle · 转场音效'],['music','Eagle · 背景音乐']],
    audience: [['audience','抖音粉丝画像 · 地域、城市等级、性别与年龄']],
    profiles: [['douyin','大岚的家 · 抖音主页'],['redbook','大岚的家 · 小红书主页'],['kuaishou','大岚的家 · 快手主页']],
    posts: [['whole','去家务化设计就得跟懒人学'],['bedside','百元手搓中古风床头柜'],['pets','低精力养宠人，打扫别再硬扛'],['air','全效空气净化器深度体验'],['kitchen','厨房去家务化'],['guest','8㎡ 次卧改成多功能空间'],['clothing','住在「适懒化」的家'],['humidity','秋冬加湿净化一体机']]
  };
  // Each note uses the same local files as its full-size evidence viewer.
  const desk = $('workspace');
  const setButton = desk.querySelector('button');
  const preview = setButton.querySelector('.note-preview');
  const contactPhotos = [...setButton.querySelectorAll('img:not(.note-preview)')];
  const topics = {
    research: ['选题库 · 按创作时间整理','RESEARCH'],
    scripts: ['全屋去家务化 · 分镜脚本','STORYBOARD'],
    set: ['大岚的家 · 实景拍摄','ON SET'],
    library: ['Eagle · 封面参考','ASSETS']
  };
  const notes = all('#notes details');
  function syncNote() {
    const type = (notes.find(note => note.open) || notes[0]).dataset.note;
    if (type === setButton.dataset.proof) return;
    const [title,label] = topics[type];
    setButton.dataset.proof = type;
    setButton.setAttribute('aria-label','放大查看'+title);
    desk.querySelector('.cap span').textContent = title;
    desk.querySelector('.cap span+span').textContent = label+'  /  2026';
    for (const img of contactPhotos) {
      img.hidden = type !== 'set';
      if (!img.hidden) bringIn(img);
    }
    preview.hidden = type === 'set';
    if (!preview.hidden) {
      preview.removeAttribute('data-src');
      preview.src = 'assets/proofs/'+archive[type][0][0]+'.avif';
      preview.alt = title;
    } else preview.removeAttribute('src');
  }
  notes.forEach(note => note.addEventListener('toggle',syncNote));
  syncNote();

  let collection, slide;
  const table = $('proof-area'), image = $('proof-img');
  function zoom(on) {
    table.classList.toggle('large',on);
    $('zoom').setAttribute('aria-pressed',String(on));
    $('zoom').textContent = on ? '还原' : '放大';
    if (on) table.style.setProperty('--zoom-width',Math.max(image.naturalWidth,image.clientWidth*1.65)+'px');
    table.scrollTo(0,0);
  }
  function setSlide(pos) {
    const n = collection.length;
    slide = mod(pos,n);
    const [name,alt] = collection[slide];
    zoom(false);
    const folder = collection === archive.set || collection === archive.violet ? 'images' : 'proofs';
    image.src = 'assets/'+folder+'/'+name+'.avif';
    image.alt = alt;
    $('proof-description').textContent = alt;
    $('proof-num').textContent = two(slide+1)+' / '+two(n);
    $('proof-prev').hidden = $('proof-next').hidden = n===1;
    $('proof-description').style.marginInline = n===1 ? 'auto' : '';
  }
  function showProof(type,index=0) {
    collection = archive[type];
    proof.showModal();
    setSlide(index);
  }
  const moveProof = dir => setSlide(slide+dir);
  $('story-proof').onclick = () => showProof('posts',film-1);
  all('[data-proof]').forEach(button => {
    button.onclick = () => showProof(button.dataset.proof,Number(button.dataset.start || 0));
  });
  $('zoom').onclick = image.onclick = () => zoom(!table.classList.contains('large'));
  $('proof-prev').onclick = () => moveProof(-1);
  $('proof-next').onclick = () => moveProof(1);
  swipe(table,moveProof,() => !table.classList.contains('large'));
  proof.addEventListener('close', () => { image.removeAttribute('src'); zoom(false) });
  // A single user-initiated playback. No media element or video requests on page load.
  const cinema = $('cinema'), stage = $('film-stage');
  function releaseFilm() {
    const player = stage.querySelector('video');
    if (!player) return;
    player.onerror = null;
    player.pause();
    player.removeAttribute('src');
    player.load();
    player.remove();
  }
  all('[data-film]').forEach(link => {
    link.addEventListener('click', event => {
      if (!cinema.showModal || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      releaseFilm();
      const card = link.closest('article'), project = card.querySelector('a.visit');
      const visit = $('film-visit');
      visit.href = project.href;
      visit.replaceChildren(...Array.from(project.childNodes, n => n.cloneNode(true)));
      $('film-title').textContent = link.dataset.film;
      $('film-file').href = link.href;
      $('film-error').hidden = true;
      const player = document.createElement('video');
      const cover = link.querySelector('img');
      player.poster = cover.currentSrc || cover.getAttribute('src') || cover.dataset.src;
      player.controls = true;
      player.playsInline = true;
      player.preload = 'none';
      player.setAttribute('aria-label',link.dataset.film+'介绍片');
      player.setAttribute('aria-describedby',card.querySelector('p[hidden]').id);
      player.onerror = () => { $('film-error').hidden = false };
      stage.append(player);
      cinema.showModal();
      player.src = link.href;
      // Keep native controls available when the system declines immediate playback.
      player.play().catch(() => {});
    });
  });
  cinema.addEventListener('close', () => { if (!cinema.open) releaseFilm() });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stage.querySelector('video')?.pause();
  });
  addEventListener('pagehide', () => {
    if (cinema.open) cinema.close();
    releaseFilm();
  });

  all('[data-dismiss]').forEach(button => { button.onclick = () => button.closest('dialog').close() });
  for (const dialog of [story,proof,cinema]) {
    dialog.addEventListener('click', e => {
      if (e.target === dialog) dialog.close();
    });
  }
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.classList.contains('open')) {
      setMenu(false);
      toggle.focus({preventScroll:true});
    }
    if (e.altKey || e.metaKey || e.ctrlKey || !['ArrowLeft','ArrowRight'].includes(e.key)) return;
    const dir = e.key === 'ArrowLeft' ? -1 : 1;
    if (proof.open && table.classList.contains('large')) return;
    if (proof.open) moveProof(dir);
    else if (story.open) moveShot(dir);
    else return;
    e.preventDefault();
  });

  let timer;
  function notify(text) {
    $('toast').textContent = text;
    $('toast').classList.add('show');
    clearTimeout(timer);
    timer = setTimeout(() => $('toast').classList.remove('show'),2300);
  }
  all('[data-copy]').forEach(button => {
    button.onclick = async () => {
      const value = button.dataset.copy;
      try {
        await navigator.clipboard.writeText(value);
      } catch {
        const range = document.createRange();
        range.selectNodeContents(button.previousElementSibling);
        const selection = getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        let copied = false;
        try { copied = document.execCommand('copy') } catch {}
        if (!copied) return notify('已选中，请手动复制');
        selection.removeAllRanges();
      }
      notify(button.getAttribute('aria-label').slice(2)+'已复制');
    };
  });
})();
