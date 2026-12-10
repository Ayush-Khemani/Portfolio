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

  const rail = [...document.querySelectorAll('.section-rail a')];
  if (rail.length) {
    const anchors = rail.map(link => document.getElementById(link.hash.slice(1)));
    const selectSection = () => {
      let active = 0;
      const threshold = window.innerHeight * .42;
      anchors.forEach((section, i) => { if (section.getBoundingClientRect().top <= threshold) active = i; });
      rail.forEach((link, i) => {
        link.classList.toggle('is-current', i === active);
        if (i === active) link.setAttribute('aria-current','location');
        else link.removeAttribute('aria-current');
      });
    };
    let scheduled = false;
    const queue = () => {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(() => { selectSection(); scheduled = false; });
    };
    addEventListener('scroll', queue, { passive:true });
    addEventListener('resize', queue);
    selectSection();
  }

  const source = document.getElementById('trace-source');
  if (!source) return;
  const rendered = document.getElementById('trace-render');
  const controls = document.querySelector('.trace-controls');
  const range = document.getElementById('trace-detail');
  const value = document.getElementById('trace-value');
  const replay = document.querySelector('.trace-replay');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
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
  let activeAnimation;
  const draw=() => {
    const n=Number(range.value);
    const d=pointLayers.map(([xs,ys],i) =>
      (i?'L':'M')+xs[n].toFixed(2)+' '+ys[n].toFixed(2)).join(' ')+'Z';
    rendered.setAttribute('d',d);
    value.value='N = '+n;
    range.setAttribute('aria-valuetext',n+' Fourier harmonics per side');
  };
  const cancelReplay=() => {
    if(activeAnimation){activeAnimation.cancel();activeAnimation=null;}
    rendered.removeAttribute('stroke-dasharray');
  };
  draw();
  source.setAttribute('hidden','');
  rendered.removeAttribute('hidden');
  controls.hidden=false;
  range.addEventListener('input',()=>{cancelReplay();draw();});
  replay.addEventListener('click',()=>{
    cancelReplay();
    if(reduced.matches) return;
    const distance=rendered.getTotalLength();
    if(!distance) return;
    rendered.setAttribute('stroke-dasharray',distance+' '+distance);
    activeAnimation=rendered.animate([{strokeDashoffset:distance},{strokeDashoffset:0}],{duration:1500,easing:'ease-in-out'});
    activeAnimation.onfinish=cancelReplay;
  });
  reduced.addEventListener('change',()=>{cancelReplay();replay.hidden=reduced.matches;});
  replay.hidden=reduced.matches;
})();
