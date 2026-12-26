/* 三關共用的任務條（畫面上方中央）和方向指標
   Quest.set(標題, 說明)　Quest.hide()　Quest.arrow(座標或 null, 名稱, camera) */
(function(){
  const css=document.createElement('style');css.textContent=`
#quest{position:fixed;z-index:8;left:50%;top:calc(12px + env(safe-area-inset-top,0px));transform:translateX(-50%);width:max-content;max-width:min(540px,calc(100vw - 700px));min-width:min(340px,calc(100vw - 32px));box-sizing:border-box;pointer-events:none;background:#ffd94d;color:#1d1a10;border-radius:14px;padding:10px 20px 11px;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.45);font-family:"Noto Sans TC","Microsoft JhengHei","PingFang TC",sans-serif}
#quest[hidden]{display:none}
#quest b{display:block;font-size:22px;font-weight:900;line-height:1.35;text-wrap:balance}
#quest span{display:block;font-size:15px;font-weight:500;line-height:1.55;margin-top:2px}
#quest span:empty{display:none}
#quest kbd{display:inline-block;font:700 14px/1.4 inherit;background:#1d1a10;color:#ffd94d;border:0;border-radius:5px;padding:1px 7px;margin:0 2px}
#quest.new{animation:qnew .9s ease-out}
@keyframes qnew{0%{transform:translateX(-50%) scale(1.12);background:#fff}40%{transform:translateX(-50%) scale(.99)}60%{background:#fff}100%{transform:translateX(-50%) scale(1);background:#ffd94d}}
#qarrow{position:fixed;z-index:7;left:0;top:0;pointer-events:none;font:900 16px/1.3 "Noto Sans TC","Microsoft JhengHei",sans-serif;color:#1d1a10;background:#ffd94d;border-radius:999px;padding:5px 14px;white-space:nowrap;box-shadow:0 6px 18px rgba(0,0,0,.45)}
#qarrow[hidden]{display:none}
@media (max-width:1100px){#quest{max-width:calc(100vw - 500px)}}
@media (max-width:860px){#quest{top:calc(var(--qtop,118px) + env(safe-area-inset-top,0px));max-width:calc(100vw - 24px);min-width:0;padding:7px 14px 8px}#quest b{font-size:18px}#quest span{font-size:13px}}
@media (max-height:480px){#quest{top:calc(8px + env(safe-area-inset-top,0px));max-width:calc(100vw - 420px);min-width:0;padding:5px 12px 6px}#quest b{font-size:16px}#quest span{font-size:12px;line-height:1.4}}
@media (prefers-reduced-motion:reduce){#quest.new{animation:none}}`;
  document.head.append(css);
  const el=document.createElement('div');el.id='quest';el.hidden=true;el.setAttribute('role','status');el.innerHTML='<b></b><span></span>';
  const ar=document.createElement('div');ar.id='qarrow';ar.hidden=true;document.body.append(ar,el);
  let T='',D='',v=null;
  window.Quest={
    set(t,d=''){if(t!==T){T=t;el.firstChild.innerHTML=t;el.classList.remove('new');void el.offsetWidth;el.classList.add('new');}if(d!==D){D=d;el.lastChild.innerHTML=d;}el.hidden=!t;},
    hide(){el.hidden=true;ar.hidden=true;},
    arrow(p,name,cam){
      if(!p){ar.hidden=true;return;}
      v=v||new THREE.Vector3();v.set(p.x,p.y,p.z);const m=Math.round(v.distanceTo(cam.position));cam.updateMatrixWorld();v.project(cam);
      const back=v.z>1;let x=back?-v.x:v.x,y=back?-.2:v.y;const off=back||Math.abs(x)>.82;
      let s='▼ ';if(off){const r=x>0;x=r?.8:-.8;y=0;s=r?'▶ ':'◀ ';}
      y=Math.max(-.5,Math.min(.55,y+(off?0:.09)));
      ar.textContent=s+name+(m>2?'　'+m+' 公尺':'');ar.hidden=false;
      const hw=ar.offsetWidth/2+8,px=Math.max(hw,Math.min(innerWidth-hw,(x+1)/2*innerWidth));
      ar.style.transform=`translate(${px.toFixed(1)}px,${((1-y)/2*innerHeight).toFixed(1)}px) translate(-50%,-50%)`;
    }
  };
})();
