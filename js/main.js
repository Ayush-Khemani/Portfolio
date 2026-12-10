(() => {
  const root = document.documentElement;
  const theme = document.getElementById('theme-toggle');
  if (theme) {
    const sync = () => { theme.textContent = root.dataset.theme === 'light' ? 'dark mode' : 'light mode'; };
    sync();
    theme.hidden = false;
    theme.addEventListener('click', () => {
      root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
      try { localStorage.setItem('portfolio-theme-v2', root.dataset.theme); } catch {}
      sync();
    });
  }

  const page = location.pathname.split('/').pop() || 'index.html';
  for (const link of document.querySelectorAll('.nav-item')) {
    if (link.getAttribute('href') === page) link.setAttribute('aria-current', 'page');
  }
  const year = document.getElementById('current-year');
  if (year) year.textContent = new Date().getFullYear();

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const motionButton = document.querySelector('.motion-toggle');
  let motionAllowed = false;
  let wantsMotion = true;
  try { wantsMotion = localStorage.getItem('portfolio-motion-v2') !== 'paused'; } catch {}
  const syncMotion = () => {
    motionAllowed = wantsMotion && !reduced.matches;
    root.dataset.motion = motionAllowed ? 'running' : 'paused';
    if (motionButton) {
      const phrase = motionAllowed ? 'Pause motion' : 'Resume motion';
      motionButton.lastElementChild.textContent = phrase;
      motionButton.setAttribute('aria-label', phrase);
      motionButton.hidden = reduced.matches;
    }
    document.dispatchEvent(new Event('portfolio-motion'));
  };
  motionButton?.addEventListener('click', () => {
    wantsMotion = !wantsMotion;
    try { localStorage.setItem('portfolio-motion-v2', wantsMotion ? 'running' : 'paused'); } catch {}
    syncMotion();
  });
  reduced.addEventListener('change', syncMotion);
  syncMotion();

  const rail = [...document.querySelectorAll('.section-rail a')];
  if (rail.length) {
    const anchors = rail.map(link => document.getElementById(link.hash.slice(1)));
    const mainLinks = [...document.querySelectorAll('.masthead a[href^="#"]')];
    let sectionIndex = -1;
    const selectSection = () => {
      let active = 0;
      const threshold = Math.min(innerHeight * .33, 260);
      anchors.forEach((section, i) => { if (section.getBoundingClientRect().top <= threshold) active = i; });
      const hasScrolled = scrollY > 50;
      if (hasScrolled && scrollY + innerHeight >= root.scrollHeight - 3) active = rail.length - 1;
      root.toggleAttribute('data-past-intro', hasScrolled && anchors[0].getBoundingClientRect().bottom < 92);
      if (active === sectionIndex) return;
      sectionIndex = active;
      rail[0].parentElement.style.setProperty('--rail-progress', active / Math.max(1, rail.length - 1));
      rail.forEach((link, i) => {
        link.classList.toggle('is-current', i === active);
        if (i === active) link.setAttribute('aria-current','location');
        else link.removeAttribute('aria-current');
      });
      mainLinks.forEach(link => {
        if (link.hash === rail[active].hash) link.setAttribute('aria-current','location');
        else link.removeAttribute('aria-current');
      });
    };
    let frame = 0;
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(() => { frame = 0; selectSection(); });
    };
    addEventListener('scroll', queue, { passive:true });
    addEventListener('resize', queue);
    document.addEventListener('toggle', queue, true);
    document.fonts?.ready.then(queue);
    selectSection();

    if ('IntersectionObserver' in window) {
      root.classList.add('studio-ready');
      const reveal = new IntersectionObserver(items => {
        items.forEach(item => {
          if (!item.isIntersecting) return;
          item.target.classList.add('is-visible');
          reveal.unobserve(item.target);
        });
      }, { rootMargin:'0px 0px 42px', threshold:.08 });
      for (const element of document.querySelectorAll('.can-rise, .project-card, .about-copy, .about-photo, .timeline-row.fade-rise')) {
        if (element.getBoundingClientRect().top > innerHeight + 20) {
          element.classList.add('can-rise');
          reveal.observe(element);
        }
      }
    }
  }

  const allWork = document.getElementById('all-work');
  const expandWork = () => { if (allWork) allWork.open = true; };
  document.querySelector('[data-expand-work]')?.addEventListener('click', expandWork);
  if (location.hash === '#all-work') expandWork();

  const drawer = document.querySelector('.story-drawer');
  const previewStates = new Map();
  let activeFlow = null;
  const initFlow = (element, preview) => {
    const steps = [...element.querySelectorAll('.flow-steps li')];
    const current = element.querySelector('.flow-count > span');
    const captions = element.querySelector('.flow-captions');
    const button = element.querySelector('[data-flow-toggle]');
    let index = 0;
    let playing = true;
    const controls = element.querySelector('.flow-controls');
    if (controls) controls.hidden = false;
    const sync = () => {
      element.dataset.step = index;
      current.textContent = index + 1;
      steps.forEach((step,i) => {
        if (i === index) step.setAttribute('aria-current','step');
        else step.removeAttribute('aria-current');
      });
    };
    const syncButton = () => {
      if (!button) return;
      button.hidden = !motionAllowed;
      button.dataset.playing = String(playing);
      button.setAttribute('aria-label', playing ? 'Pause walkthrough' : 'Play walkthrough');
    };
    const next = () => {index = (index + 1) % steps.length; sync();};
    const manual = (fn) => {
      playing = false;
      captions.setAttribute('aria-live','polite');
      fn();
      syncButton();
    };
    button?.addEventListener('click', () => {
      playing = !playing;
      captions.setAttribute('aria-live', playing ? 'off' : 'polite');
      syncButton();
    });
    element.querySelector('[data-flow-next]')?.addEventListener('click',() => manual(next));
    element.querySelector('[data-flow-reset]')?.addEventListener('click',() => manual(() => {index = 0; sync();}));
    element.addEventListener('portfolio-flow-motion',syncButton);
    sync();
    syncButton();
    return {element, next, running: () => playing && (preview || !element.closest('[hidden]'))};
  };
  if (drawer) {
    const body = drawer.querySelector('.drawer-body');
    let opener, finishTimer, oldHash, deepLink;
    const setTab = (widget) => {
      const list = widget.querySelector('.exhibit-tabs');
      const tabs = [...list.querySelectorAll('button')];
      list.hidden = false;
      list.setAttribute('role','tablist');
      const select = (i) => tabs.forEach((tab, k) => {
        const panel = widget.querySelector('[data-view-panel="' + tab.dataset.view + '"]');
        tab.tabIndex = i === k ? 0 : -1;
        tab.setAttribute('aria-selected', String(i === k));
        panel.hidden = i !== k;
      });
      tabs.forEach((tab,i) => {
        const panel = widget.querySelector('[data-view-panel="' + tab.dataset.view + '"]');
        tab.id = 'drawer-tab-' + i;
        panel.id = 'drawer-panel-' + i;
        tab.setAttribute('role','tab');
        tab.setAttribute('aria-controls',panel.id);
        panel.setAttribute('role','tabpanel');
        panel.setAttribute('aria-labelledby',tab.id);
        panel.tabIndex = 0;
        tab.addEventListener('click',() => select(i));
        tab.addEventListener('keydown', e => {
          const key = e.key;
          if (!['ArrowLeft','ArrowRight','Home','End'].includes(key)) return;
          e.preventDefault();
          const chosen = key === 'Home' ? 0 : key === 'End' ? tabs.length - 1 : (i + (key === 'ArrowLeft' ? -1 : 1) + tabs.length) % tabs.length;
          select(chosen); tabs[chosen].focus();
        });
      });
      select(0);
    };
    const open = (id, from, direct = false) => {
      const source = document.getElementById('project-' + id);
      if (!source || !('showModal' in drawer) || drawer.open) return false;
      opener = from;
      oldHash = location.hash;
      deepLink = direct;
      body.replaceChildren(...[...source.childNodes].map(node => node.cloneNode(true)));
      body.querySelectorAll('img[loading]').forEach(img => img.loading = 'eager');
      const heading = body.querySelector('h2');
      heading.id = 'active-story-title';
      drawer.setAttribute('aria-labelledby',heading.id);
      body.querySelectorAll('[data-exhibit]').forEach(setTab);
      const flow = body.querySelector('[data-flow]');
      activeFlow = flow ? initFlow(flow, false) : null;
      source.hidden = direct;
      root.toggleAttribute('data-story-open',true);
      drawer.showModal();
      drawer.scrollTop = 0;
      return true;
    };
    const reset = () => {
      clearTimeout(finishTimer);
      drawer.removeAttribute('data-leaving');
      root.removeAttribute('data-story-open');
      activeFlow = null;
      body.replaceChildren();
      if (deepLink) {
        const source = document.getElementById(oldHash.slice(1));
        if (source) source.hidden = false;
        history.replaceState(null,'', (source?.dataset.story || '').startsWith('entry-') ? '#experience-route' : '#work-route');
        document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior:'instant'});
      }
      opener?.focus({preventScroll:true});
    };
    const close = () => {
      if (!drawer.open || drawer.hasAttribute('data-leaving')) return;
      if (!motionAllowed) { drawer.close(); return; }
      drawer.setAttribute('data-leaving','');
      finishTimer = setTimeout(() => drawer.close(), 225);
    };
    drawer.addEventListener('close', reset);
    drawer.addEventListener('cancel', e => {e.preventDefault(); close();});
    drawer.querySelectorAll('[data-close-story]').forEach(button => button.addEventListener('click',close));
    let onBackdrop = false;
    drawer.addEventListener('pointerdown', e => {onBackdrop = e.target === drawer;});
    drawer.addEventListener('click', e => {if (onBackdrop && e.target === drawer) close(); onBackdrop = false;});
    document.addEventListener('click',e => {
      const link = e.target.closest?.('[data-detail]');
      if (!link || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      if (open(link.dataset.detail,link)) e.preventDefault();
    });
    const direct = () => {
      if (location.hash.startsWith('#project-')) {
        const id = location.hash.slice('#project-'.length);
        const firstLink = [...document.querySelectorAll('[data-detail]')].find(link => link.dataset.detail === id);
        if (firstLink?.closest('#all-work')) expandWork();
        open(id, firstLink, true);
      }
    };
    addEventListener('hashchange',direct);
    direct();

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(events => {
        events.forEach(event => {
          const state = previewStates.get(event.target);
          if (state) state.visible = event.isIntersecting;
        });
      },{threshold:.18});
      for (const el of document.querySelectorAll('.flow-preview')) {
        previewStates.set(el,{...initFlow(el,true),visible:false});
        observer.observe(el);
      }
    }
    if (previewStates.size || drawer) {
      let timer;
      const tick = () => {
        if (document.hidden || !motionAllowed) return;
        if (drawer.open) { if (activeFlow?.running()) activeFlow.next(); return; }
        for (const flow of previewStates.values()) if (flow.visible && flow.running()) flow.next();
      };
      const playback = () => {
        clearInterval(timer);
        if (motionAllowed && !document.hidden) timer = setInterval(tick, 2450);
        activeFlow?.element.dispatchEvent(new Event('portfolio-flow-motion'));
      };
      document.addEventListener('portfolio-motion',playback);
      document.addEventListener('visibilitychange',playback);
      playback();
    }
  }

  const source = document.getElementById('trace-source');
  if (!source) return;
  const rendered = document.getElementById('trace-render');
  const controls = document.querySelector('.trace-controls');
  const range = document.getElementById('trace-detail');
  const value = document.getElementById('trace-value');
  const replay = document.querySelector('.trace-replay');
  const tau = 2 * Math.PI;
  const total = source.getTotalLength();
  if (!total) return;
  const sampleCount = 384;
  const renderCount = 520;
  const max = Number(range.max);
  const samples = Array.from({length:sampleCount}, (_,i) => source.getPointAtLength(total*i/sampleCount));

  // The coefficients approximate the original closed line as x + iy.
  const coeffs = Array.from({length:2*max+1}, (_,index) => {
    const k = index-max;
    let real=0, imag=0;
    for (let i=0;i<samples.length;i++){
      const angle=-tau*k*i/sampleCount;
      const c=Math.cos(angle), s=Math.sin(angle);
      real += samples[i].x*c-samples[i].y*s;
      imag += samples[i].x*s+samples[i].y*c;
    }
    return [real/sampleCount,imag/sampleCount];
  });
  const pointLayers = Array.from({length:renderCount}, (_,i) => {
    const t=i/renderCount;
    const x=new Float64Array(max+1),y=new Float64Array(max+1);
    x[0]=coeffs[max][0]; y[0]=coeffs[max][1];
    for(let n=1;n<=max;n++){
      const c=Math.cos(tau*n*t),s=Math.sin(tau*n*t);
      const [r1,i1]=coeffs[max+n], [r2,i2]=coeffs[max-n];
      x[n]=x[n-1]+r1*c-i1*s+r2*c+i2*s;
      y[n]=y[n-1]+r1*s+i1*c-r2*s+i2*c;
    }
    return [x,y];
  });
  const mode = document.querySelector('.trace-mode');
  const formula = document.querySelector('.trace-formula');
  const expansion = document.querySelector('.trace-expansion');
  const view = source.ownerSVGElement;
  let ramp, timer, isVisible = true, manualMode = false;
  const quietTrace = () => {
    cancelAnimationFrame(ramp);
    clearTimeout(timer);
    timer = undefined;
  };
  const zoomTrace = () => {
    const n = Number(range.value);
    const phone = matchMedia('(max-width:720px)').matches;
    if (phone && n < 6) {
      const xs = pointLayers.map(p=>p[0][n]);
      const ys = pointLayers.map(p=>p[1][n]);
      const left = Math.min(...xs), top = Math.min(...ys);
      const w = Math.max(80,Math.max(...xs)-left);
      const h = Math.max(30,Math.max(...ys)-top);
      view.setAttribute('viewBox',[left-25,top-12,w+50,h+24].join(' '));
      view.setAttribute('preserveAspectRatio','xMinYMid meet');
    } else {
      view.setAttribute('viewBox','0 12 880 178');
      view.removeAttribute('preserveAspectRatio');
    }
  };
  const draw=() => {
    const n=Number(range.value);
    const d=pointLayers.map(([xs,ys],i) =>
      (i?'L':'M')+xs[n].toFixed(2)+' '+ys[n].toFixed(2)).join(' ')+'Z';
    rendered.setAttribute('d',d);
    value.value='N = '+n;
    range.setAttribute('aria-valuetext',n+' Fourier harmonics per side');
    if (formula?.querySelector('.formula-order')) formula.querySelector('.formula-order').textContent = n;
    if (expansion) {
      expansion.innerHTML = '= <i>c</i><sub>0</sub> + ( <i>c</i><sub>1</sub>e<sup>2πit</sup> + <i>c</i><sub>−1</sub>e<sup>−2πit</sup> )' + (n > 1 ? ' + ···' : '');
    }
    zoomTrace();
  };
  const setOrder = (order) => {
    if (Number(range.value) === order && rendered.hasAttribute('d')) return;
    range.value = order;
    draw();
  };
  const autoRamp = (first = false) => {
    if (!motionAllowed || manualMode || !isVisible || document.hidden) return;
    if (first) setOrder(1);
    const start = Number(range.value);
    if (start >= 48) return;
    timer = setTimeout(() => {
      timer = undefined;
      let beginning;
      const step = now => {
        beginning ??= now;
        const t = Math.min(1,(now - beginning) / 7250);
        setOrder(Math.min(48,Math.floor(start + (48 - start)*t*t)));
        if (t < 1) ramp = requestAnimationFrame(step);
      };
      ramp = requestAnimationFrame(step);
    }, first ? 1050 : 210);
  };
  const syncTrace = () => {
    quietTrace();
    const auto = isVisible && motionAllowed && !manualMode && !document.hidden;
    if (mode) mode.textContent = !motionAllowed ? 'Paused' : manualMode ? 'Manual' : 'Automatic';
    if (!motionAllowed && !manualMode && Number(range.value) <= 1) setOrder(48);
    if (auto) autoRamp();
  };
  if (!motionAllowed) range.value = 48;
  draw();
  source.setAttribute('hidden','');
  rendered.removeAttribute('hidden');
  controls.hidden=false;
  range.addEventListener('input',()=>{
    quietTrace();
    manualMode = true;
    if (mode) mode.textContent = 'Manual';
    draw();
  });
  replay.addEventListener('click',()=>{
    quietTrace();
    manualMode = false;
    if (mode) mode.textContent = motionAllowed ? 'Automatic' : 'Paused';
    if (motionAllowed) autoRamp(true); else setOrder(48);
  });
  document.addEventListener('portfolio-motion',syncTrace);
  document.addEventListener('visibilitychange',syncTrace);
  addEventListener('resize',zoomTrace);
  if ('IntersectionObserver' in window) {
    const traceObserver = new IntersectionObserver(([entry]) => {
      if (isVisible === entry.isIntersecting) return;
      isVisible = entry.isIntersecting;
      syncTrace();
    },{threshold:.12});
    traceObserver.observe(view);
  }
  if (motionAllowed) autoRamp(true);
  else if (mode) mode.textContent = 'Paused';
})();
