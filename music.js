/* BASS / music player: plain JavaScript, no dependencies */
(() => {
  'use strict';
  const base = new URL('.', document.currentScript?.src || document.baseURI);
  const root = document.getElementById('ssMusic');
  const tab = document.getElementById('ssMusicTab');
  if (!root || !tab || root.dataset.ready) return;
  root.dataset.ready = '1';
  const icons = {
    disc: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2"/><path d="M7 9a6 6 0 0 1 4-3m6 9a6 6 0 0 1-4 3"/>',
    play: '<path d="m9 5 11 7-11 7z"/>',
    pause: '<path d="M9 5v14M15 5v14"/>',
    prev: '<path d="M5 5v14m14-14L7 12l12 7z"/>',
    next: '<path d="M19 5v14M5 5l12 7-12 7z"/>',
    shuffle: '<path d="M3 6h2c5 0 9 12 14 12h2m-4-4 4 4-4 4M3 18h2c2 0 4-2 6-5m3-4c2-2 3-3 5-3h2m-4-4 4 4-4 4"/>',
    repeat: '<path d="m17 2 4 4-4 4M3 11V8a2 2 0 0 1 2-2h16M7 22l-4-4 4-4m14-1v3a2 2 0 0 1-2 2H3"/>',
    volume: '<path d="M3 9h4l5-4v14l-5-4H3zm13-1a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
    note: '<path d="M9 18V5l12-3v13M9 7l12-3"/><ellipse cx="6" cy="18" rx="3" ry="2"/><ellipse cx="18" cy="15" rx="3" ry="2"/>'
  };
  const svg = name => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[name]+'</svg>';
  const button = (id, label, icon, pressed=false) => '<button type="button" id="'+id+'" aria-label="'+label+'"'+(pressed?' aria-pressed="false"':'')+'>'+svg(icon)+'</button>';
  root.innerHTML = '<div class="ssm-shell"><div class="ssm-now"><div class="ssm-art">'+svg('disc')+'<img alt="" hidden></div><div class="ssm-meta"><div class="ssm-title">音樂播放器</div><div class="ssm-artist"></div><input class="ssm-seek" type="range" min="0" max="1000" value="0" aria-label="播放進度" disabled><div class="ssm-times"><span>0:00</span><span>0:00</span></div></div></div><div class="ssm-controls">'+button('ssm-shuffle','隨機播放','shuffle',true)+button('ssm-prev','上一首','prev')+button('ssm-play','播放','play')+button('ssm-next','下一首','next')+button('ssm-repeat','循環播放','repeat',true)+'</div><div class="ssm-volume">'+svg('volume')+'<input type="range" min="0" max="1" step="0.01" value="0.65" aria-label="音量"><span>65%</span></div><div class="ssm-list" aria-label="音樂清單"></div><div class="ssm-status" role="status" aria-live="polite">讀取音樂清單中…</div><button type="button" class="ssm-retry" hidden>重新讀取清單</button></div>';
  const $ = s => root.querySelector(s);
  const audio = document.createElement('audio');
  audio.preload = 'metadata'; audio.volume = .65; audio.hidden = true;
  audio.dataset.ssMusic = '1';
  root.append(audio);
  const play = $('#ssm-play'), prev = $('#ssm-prev'), next = $('#ssm-next');
  const shuffleButton = $('#ssm-shuffle'), repeatButton = $('#ssm-repeat');
  const seek = $('.ssm-seek'), volume = $('.ssm-volume input');
  const list = $('.ssm-list'), status = $('.ssm-status'), retry = $('.ssm-retry'), art = $('.ssm-art img');
  let tracks = [], index = -1, shuffle = false, repeat = false, request = 0, playToken = 0;
  let lastVolume = .65;
  const fmt = n => Number.isFinite(n) && n >= 0 ? Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0') : '0:00';
  const setStatus = s => { status.textContent = s; };
  const safeURL = value => {
    if (typeof value !== 'string' || !value.trim()) return '';
    try { const u = new URL(value.trim(), base); return u.protocol === 'https:' ? u.href : ''; } catch { return ''; }
  };

  // Independent playlist: do not inspect, alter or pause any other audio.
  let starting = false, autoPending = false;
  function autoRetry(e) {
    if (!e.isTrusted || !autoPending || index < 0 || starting) return;
    if (e.target?.closest?.('#ssm-play,#ssm-prev,#ssm-next,.ssm-track')) return;
    if (e.type==='keydown' && !['Enter',' ','Spacebar'].includes(e.key)) return;
    autoPending=false;
    start(true);
  }
  // Allow the first user interaction in the page or an accessible game frame.
  const gestureDocs = new WeakSet(), gestureFrames = new WeakSet();
  function bindGestures(d) {
    if (!d?.documentElement || gestureDocs.has(d)) return;
    gestureDocs.add(d);
    d.addEventListener('click',autoRetry,true);
    d.addEventListener('keydown',autoRetry,true);
    function watch(f) {
      if (gestureFrames.has(f)) return;
      gestureFrames.add(f);
      const attach=()=>{try{bindGestures(f.contentDocument);}catch{}};
      f.addEventListener('load',attach);attach();
    }
    function scan(n) {
      if (n?.tagName==='IFRAME') watch(n);
      n?.querySelectorAll?.('iframe').forEach(watch);
    }
    scan(d);
    new d.defaultView.MutationObserver(rs=>{
      for(const r of rs)for(const n of r.addedNodes)scan(n);
    }).observe(d.documentElement,{childList:true,subtree:true});
  }
  bindGestures(document);
  function sync() {
    const playing = !audio.paused && !audio.ended;
    play.innerHTML = svg(playing?'pause':'play');
    play.setAttribute('aria-label',playing?'暫停':'播放');
    tab.toggleAttribute('data-music-playing',playing);
    list.querySelectorAll('button').forEach((b,i) => {
      b.classList.toggle('ssm-current',i===index);
      if (i===index) b.setAttribute('aria-current','true'); else b.removeAttribute('aria-current');
    });
    const valid = index >= 0;
    play.disabled = prev.disabled = next.disabled = !valid;
    seek.disabled = !valid || !Number.isFinite(audio.duration) || audio.duration <= 0;
    seek.value = seek.disabled ? 0 : Math.round(audio.currentTime/audio.duration*1000);
    seek.style.setProperty('--ssm-fill',Number(seek.value)/10+'%');
    $('.ssm-times').firstElementChild.textContent = fmt(audio.currentTime);
    $('.ssm-times').lastElementChild.textContent = fmt(audio.duration);
  }
  function drawList() {
    list.replaceChildren();
    tracks.forEach((t,i) => {
      const b = document.createElement('button'); b.type='button'; b.className='ssm-track';
      const num=document.createElement('span'); num.className='ssm-num'; num.textContent=String(i+1).padStart(2,'0');
      const name=document.createElement('span'); name.className='ssm-track-name'; name.textContent=t.title;
      const artist=document.createElement('span'); artist.className='ssm-track-artist'; artist.textContent=t.artist;
      const mark=document.createElement('span'); mark.className='ssm-track-mark'; mark.innerHTML=svg('play');
      b.append(num,name,artist,mark); b.addEventListener('click',()=>select(i,true)); list.append(b);
    });
  }
  function select(i, autoplay=false) {
    if (!tracks[i]) return;
    ++playToken; starting=false; audio.pause(); index=i;
    const t=tracks[i]; audio.src=t.url;
    $('.ssm-title').textContent=t.title; $('.ssm-artist').textContent=t.artist;
    art.hidden=true; art.removeAttribute('src');
    /* Covers are intentionally hidden in this layout. */
    setStatus(''); sync();
    if(autoplay) start();
  }
  art.addEventListener('load',()=>{art.hidden=false;});
  art.addEventListener('error',()=>{art.hidden=true;});
  async function start(automatic=false) {
    if(index<0) return;
    autoPending=false;
    const token=++playToken;
    starting=true; setStatus('');
    try {
      await audio.play();
      if(token===playToken) starting=false;
    } catch (e) {
      if(token===playToken) {
        starting=false; audio.pause();
        autoPending=automatic && e?.name==='NotAllowedError';
        setStatus(e?.name==='NotAllowedError'?(autoPending?'點擊頁面後將自動播放。':'請再次點擊播放。'):'無法播放此歌曲，請確認音樂網址。');
      }
    }
    sync();
  }
  function stop() { autoPending=false; ++playToken; starting=false; audio.pause(); sync(); }
  function move(direction) {
    if(index<0) return;
    let i=(index+direction+tracks.length)%tracks.length;
    if(shuffle && tracks.length>1) i=(index+1+Math.floor(Math.random()*(tracks.length-1)))%tracks.length;
    select(i,true);
  }
  play.addEventListener('click',()=>audio.paused?start():stop());
  prev.addEventListener('click',()=>move(-1)); next.addEventListener('click',()=>move(1));
  shuffleButton.addEventListener('click',()=>{shuffle=!shuffle;shuffleButton.setAttribute('aria-pressed',String(shuffle));});
  repeatButton.addEventListener('click',()=>{repeat=!repeat;repeatButton.setAttribute('aria-pressed',String(repeat));});
  seek.addEventListener('input',()=>{if(Number.isFinite(audio.duration)&&audio.duration>0)audio.currentTime=Number(seek.value)/1000*audio.duration;});
  volume.addEventListener('input',()=>{lastVolume=Number(volume.value);audio.volume=lastVolume;audio.muted=lastVolume===0;$('.ssm-volume span').textContent=Math.round(lastVolume*100)+'%';});
  for(const event of ['play','playing','pause','timeupdate','loadedmetadata','durationchange','ended'])audio.addEventListener(event,sync);
  audio.addEventListener('ended',()=>{
    if(repeat) { audio.currentTime=0; start(); }
    else move(1);
  });
  audio.addEventListener('error',()=>{if(index>=0){starting=false; setStatus('無法載入此歌曲，請確認音樂網址。');sync();}});
  async function load() {
    const token=++request;
    retry.hidden=true; setStatus('讀取音樂清單中…');
    try {
      const url=new URL('music.txt',base); url.searchParams.set('v',Date.now());
      const res=await fetch(url,{cache:'no-store'});
      if(!res.ok) throw Error('HTTP '+res.status);
      const data=JSON.parse((await res.text()).replace(/^\uFEFF/,''));
      if(!Array.isArray(data)) throw Error('清單格式不正確');
      if(token!==request) return;
      tracks=data.filter(x=>x && typeof x==='object').map((t,i)=>({
        title:String(t.title||'歌曲 '+(i+1)),artist:String(t.artist||''),cover:safeURL(t.cover),url:safeURL(t.url)
      })).filter(t=>t.url);
      drawList();
      if(tracks.length) { select(0,false); start(true); }
      else { stop();index=-1;audio.removeAttribute('src');audio.load();setStatus('尚未設定可播放的音樂。請在 GitHub music.txt 填入音樂網址。');retry.hidden=false;sync(); }
    } catch(e) {
      if(token!==request) return;
      setStatus('無法讀取音樂清單，請確認 GitHub Pages 與 music.txt 格式。');
      retry.hidden=false;sync();
    }
  }
  retry.addEventListener('click',load);
  sync();load();
})();


