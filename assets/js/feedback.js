// Sound is opt-in and synthesized locally; no audio downloads or autoplay.
(() => {
  const store=window.GameVerseStorage;let enabled=store?.getItem('gameverse-sound')==='true',audio;
  const button=document.querySelector('[data-sound]');
  function sync(){if(!button)return;button.textContent=enabled?'Sound on':'Sound off';button.setAttribute('aria-pressed',String(enabled));}
  button?.addEventListener('click',async()=>{
    enabled=!enabled;store?.setItem('gameverse-sound',enabled);sync();
    if(enabled){try{const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;audio ||= new Audio();await audio.resume();}catch{enabled=false;sync();store?.setItem('gameverse-sound',false)}}
  });
  let last=0;
  document.addEventListener('gameverse:feedback',event=>{
    if(!enabled||!audio||audio.state!=='running'||document.hidden)return;
    const now=audio.currentTime;if(now-last<.07)return;last=now;
    const frequency={score:660,wrong:180,end:240}[event.detail.kind]||420;
    const tone=audio.createOscillator(),gain=audio.createGain();tone.type='sine';tone.frequency.setValueAtTime(frequency,now);tone.frequency.exponentialRampToValueAtTime(frequency*(event.detail.kind==='score'?1.5:.7),now+.12);
    gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(.04,now+.012);gain.gain.exponentialRampToValueAtTime(.0001,now+.14);tone.connect(gain);gain.connect(audio.destination);tone.start(now);tone.stop(now+.16);tone.onended=()=>{tone.disconnect();gain.disconnect()};
  });sync();
})();
