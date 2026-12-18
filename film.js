/* Today film. The poster and last frame are cacheable. Media requests stay
   separate so a browser can issue byte-range requests on iOS. */
(() => {
  const movie = 'media/baptism-film.mp4';
  const ambience = 'media/baptism-sound.m4a';
  const poster = 'media/baptism-poster.webp';
  const still = 'media/baptism-final.webp';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const seenKey = 'healdeal.baptism.lastDay';
  let lastDay, dispose;
  window.disposeBaptism = () => { dispose?.(); dispose = null; };
  window.baptismFilmHtml = () => `
    <div class="film-stage" role="img" aria-label="John supports Jesus’s neck and arm as he lowers him backwards into the Jordan. A ripple spreads across the river. Jesus rises, the heavens open and a white dove hovers in the light above his head.">
      <div class="film-haze" aria-hidden="true"></div>
      <img class="film-still" src="${still}" alt="" fetchpriority="high">
    </div>
    <button type="button" class="film-skip" hidden>Skip</button>`;

  window.mountBaptism = (host, day, soundEnabled) => {
    window.disposeBaptism();
    const stage = host.querySelector('.film-stage');
    const image = stage.querySelector('.film-still');
    const haze = stage.querySelector('.film-haze');
    const skip = host.querySelector('.film-skip');
    const replay = host.querySelector('.bap-replay');
    const events = new AbortController();
    const listen = (el,name,fn) => el.addEventListener(name,fn,{signal:events.signal});
    let video, sound, timeout, playing = false, failed = false, fallback = false;
    const online = () => location.protocol === 'file:' || navigator.onLine;
    const canWatch = () => !failed && online() && !reduced.matches;

    function refresh() {
      replay.hidden = !canWatch() || playing;
      skip.hidden = !playing;
      host.classList.toggle('film-active', playing);
      host.classList.toggle('film-static', !canWatch());
    }
    function finish() {
      const focus = document.activeElement === skip;
      clearTimeout(timeout);
      playing = false;
      sound?.pause();
      video?.pause();
      host.classList.remove('film-caption');
      refresh();
      if (focus && !replay.hidden) replay.focus({preventScroll:true});
    }
    function onFailure() {
      failed = true;
      finish();
    }
    function stillFallback() {
      if (fallback || !window.baptismSceneSvg) return;
      fallback = true;
      image.hidden = true;
      haze.hidden = true;
      const reserve = document.createElement('div');
      reserve.className = 'film-reserve';
      reserve.innerHTML = window.baptismSceneSvg();
      stage.prepend(reserve);
    }
    listen(image,'error',stillFallback);
    if (image.complete && !image.naturalWidth) stillFallback();
    function sync() {
      if (!playing || !video) return;
      host.classList.toggle('film-caption', video.currentTime >= 23.25);
      if (sound && sound.readyState >= 1 && Math.abs(sound.currentTime-video.currentTime)>.18)
        sound.currentTime=video.currentTime;
    }
    function makeVideo() {
      video = document.createElement('video');
      video.muted = true;
      video.defaultMuted = true;
      video.playsInline = true;
      video.preload = 'metadata';
      video.poster = poster;
      video.setAttribute('aria-hidden','true');
      video.disablePictureInPicture = true;
      listen(video,'ended',finish);
      listen(video,'error',onFailure);
      listen(video,'timeupdate',sync);
      listen(video,'waiting',()=>{
        if (!playing) return;
        sound?.pause();
        clearTimeout(timeout);
        timeout=setTimeout(finish,10000);
      });
      listen(video,'playing',()=>{
        clearTimeout(timeout);
        if (!playing) return;
        lastDay=day;
        try { localStorage.setItem(seenKey,day); } catch {}
        sync();
        if (sound?.paused && !sound.ended) sound.play().catch(()=>{});
      });
      listen(video,'pause',()=>sound?.pause());
      video.src=movie;
      stage.append(video);
    }
    function start(tapped) {
      if (playing || !canWatch()) return;
      if (!video) makeVideo();
      playing = true;
      if (video.readyState) video.currentTime=0;
      refresh();
      if (tapped && soundEnabled) {
        sound ||= new Audio(ambience);
        sound.currentTime=0;
        sound.play().catch(()=>{});
      }
      clearTimeout(timeout);
      timeout=setTimeout(finish,10000);
      video.play().catch(err=>{
        if (err.name==='NotSupportedError') onFailure();
        else if (err.name!=='AbortError') finish();
      });
    }
    listen(host,'click',e=>{
      if(e.target.closest('.sky-gear'))return;
      if(e.target.closest('.film-skip'))return finish();
      if (!playing) {
        start(true);
        if (e.detail===0 && playing) skip.focus({preventScroll:true});
      }
    });
    listen(reduced,'change',finish);
    listen(window,'offline',finish);
    listen(window,'online',()=>{failed=false;refresh()});
    listen(document,'visibilitychange',()=>{if(document.hidden)finish()});
    dispose=()=>{
      events.abort();
      finish();
      for (const el of [video,sound]) if(el){ el.removeAttribute('src'); el.load(); el.remove(); }
    };
    try { lastDay=localStorage.getItem(seenKey) || lastDay; } catch {}
    refresh();
    if (day!==lastDay) start(false);
  };
})();
