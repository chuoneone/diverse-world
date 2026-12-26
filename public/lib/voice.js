/* 預錄人聲（檔案由 tools/build_voice.py 產生）。Voice.play 會立刻回傳這句幾秒；沒有這句就回傳 0。 */
(function(){
  const base='voice/',raw={},buf={},live={};let list={},ctx=null,dest=null;
  const load=n=>raw[n]||(raw[n]=fetch(base+n+'.mp3').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer();}).catch(()=>{delete raw[n];return null;}));
  const decode=n=>buf[n]||(buf[n]=load(n).then(b=>b?new Promise((ok,no)=>ctx.decodeAudioData(b.slice(0),ok,no)):null).catch(()=>null).then(b=>{if(!b)delete buf[n];return b;}));
  const V=window.Voice={
    page(p){list=(window.VOICE_LIST||{})[p]||{};const go=()=>{[...new Set(Object.values(list).map(v=>v[0]))].reduce((q,n)=>q.then(()=>load(n)),Promise.resolve());load('crowd');};
      if(document.readyState==='complete')go();else addEventListener('load',go);},
    init(c,d){ctx=c;dest=d;},
    dur(role,text){const v=list[role+'|'+text];return v?v[2]-v[1]:0;},
    stop(ch){for(const k in live)if(!ch||k===ch){const s=live[k];delete live[k];s.dead=true;if(s.g){s.g.gain.setTargetAtTime(0,ctx.currentTime,.02);try{s.src.stop(ctx.currentTime+.12);}catch(e){}}}},
    play(role,text,{vol=1,ch='main',lp=0,hp=0,pan=0}={}){
      const v=list[role+'|'+text];if(!v||!ctx)return 0;const d=v[2]-v[1];V.stop(ch);const me=live[ch]={};
      decode(v[0]).then(b=>{if(!b||me.dead)return;const t=ctx.currentTime,s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=b;let o=s;
        for(const [f,type] of [[lp,'lowpass'],[hp,'highpass']])if(f){const q=ctx.createBiquadFilter();q.type=type;q.frequency.value=f;o.connect(q);o=q;}
        if(pan&&ctx.createStereoPanner){const p=ctx.createStereoPanner();p.pan.value=pan;o.connect(p);o=p;}
        o.connect(g);g.connect(dest);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol*1.15,t+.012);g.gain.setValueAtTime(vol*1.15,t+Math.max(.02,d-.015));g.gain.linearRampToValueAtTime(0,t+d);
        s.start(t,v[1],d+.02);me.src=s;me.g=g;s.onended=()=>{if(live[ch]===me)delete live[ch];};});
      const nx=Object.keys(list),i=nx.indexOf(role+'|'+text);for(let k=1;k<4&&nx[i+k];k++)decode(list[nx[i+k]][0]);
      return d;},
    /* 一群同學同時講話的背景聲，接到指定的音量控制 */
    crowd(out,gain,ready){decode('crowd').then(b=>{if(!b)return;const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=b;s.loop=true;s.loopStart=.05;s.loopEnd=b.duration-.05;g.gain.value=gain;s.connect(g);g.connect(out);s.start(0,Math.random()*b.duration*.8);ready&&ready();});}
  };
})();
