import {routes,endTime,states,colors,paint,outcome} from './replay';
const epochs=[60,60,39];
const labels=['R01 · Baseline','R02 · New','R03 · Interrupted'];
const pad=(i:number)=>String(i+1).padStart(2,'0');
// Synthetic train and validation histories, deterministic across sessions.
function value(run:number,metric:number,epoch:number,validation:boolean){
  const noise=Math.sin(epoch*3.62+run)+.6*Math.sin(epoch*1.15+run);
  const instability=run===2?Math.pow(Math.max(0,epoch-22)/17,2.6):0;
  const v=Math.exp(-epoch/(run===0?16:12))+.08*noise*Math.exp(-epoch/22)
    +(validation?.09+.015*Math.sin(epoch*1.91):0)+(run===0?.15:.07)+instability*(validation?1.6:1.36);
  return metric?Math.min(99,v*43+3):v;
}
const tile=(a:string,b:string,c='')=>`<div class="tile">${a}<strong style="color:${c||'inherit'}">${b}</strong></div>`;
const action=(text:string,id:string,style='')=>`<button class="${style}" data-action="${id}">${text}</button>`;
class Lab extends HTMLElement{
  panel!:HTMLDialogElement;
  root!:HTMLElement;
  view=3; run=1; epoch=60; metric=0; scene=4; limit=10; t=4; raf=0; speed=1; filter=false;
  el<T extends HTMLElement=HTMLElement>(s:string){return this.querySelector<T>(s)!}
  connectedCallback(){
    this.panel=this.el('dialog');this.root=this.el('.workspace');
    this.panel.onclose=()=>this.pause();
    this.onclick=e=>{
      const target=(e.target as Element).closest<HTMLElement>('button');
      if(!target)return;
      if(target.classList.contains('close'))this.panel.close();
      if(target.dataset.place!=null)this.open(+target.dataset.place);
    };
  }
  disconnectedCallback(){this.pause()}
  pause(){cancelAnimationFrame(this.raf);this.raf=0}
  open(i:number){
    this.pause();this.view=i;
    const site=this.el('.world .site[data-place="'+i+'"]');
    this.el('#lab-title').textContent=site.getAttribute('aria-label');
    this.querySelectorAll<HTMLElement>('nav button').forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
    const [x,y,w,h]=site.dataset.view!.split(' ').map(Number);
    const zoom=this.el('.zoom'),img=this.el('.zoom img');
    zoom.style.aspectRatio=String(1672*w/(941*h));img.style.width=10000/w+'%';img.style.left=-100*x/w+'%';img.style.top=-100*y/h+'%';
    this.root.onclick=null;
    if(i===3)this.training();
    else if(i===4)this.replay();
    else if(i===5||i===2)this.evaluation();
    else this.support();
    if(!this.panel.open){this.panel.showModal();this.el('.close').focus({preventScroll:true})}
    this.panel.scrollTop=0;
  }
  actions(handle:(s:string)=>void){
    this.root.onclick=e=>{
      const b=(e.target as Element).closest<HTMLElement>('[data-action]');
      if(b)handle(b.dataset.action!);
    };
  }
  training(){
    this.root.innerHTML=`
      <div class="row"><div class="title">Learning curves</div><select aria-label="Training run">${labels.map((s,j)=>`<option value="${j}" ${this.run===j?'selected':''}>${s}</option>`).join('')}</select></div>
      <div class="stats"></div>
      <div class="row"><div class="group">${['Loss','Error rate'].map((s,j)=>`<button data-action="${j}" aria-pressed="${j===this.metric}">${s}</button>`).join('')}</div><div class="num"><b style="color:#11766d">● Train</b> &nbsp; <b style="color:#b24b1e">◆ Validation</b></div></div>
      <div class="chart"><svg viewBox="0 0 600 230" role="img" aria-label="Synthetic training and validation curves by epoch"></svg></div>
      <div class="control"><label for="epoch">Epoch</label><input type="range" id="epoch" min="1" max="${epochs[this.run]}" value="${this.epoch}"><output></output></div>
      <div class="note">${this.run===2?'The loss starts climbing after epoch 22. The GPU alarm stopped this run at epoch 39. It has no evaluation results.':this.run===1?'The new planner reduces validation loss. Does that help it complete more routes? Compare the same eight scenes.':'This checkpoint provides the baseline for all eight routes. Watch for three collisions.'}</div>
      <div class="row"><span class="sub">Synthetic history · 60 epochs scheduled</span>${this.run===2?action('View stable run','stable','primary'):action('Compare outcomes →','eval','primary')}</div>`;
    this.el<HTMLSelectElement>('select').onchange=e=>{this.run=+(e.target as HTMLSelectElement).value;this.epoch=epochs[this.run];this.training()};
    this.actions(s=>{if(s==='eval')return this.open(5);if(s==='stable'){this.run=1;this.epoch=60}else this.metric=+s;this.training()});
    const range=this.el<HTMLInputElement>('#epoch');
    const svg=this.querySelector('svg')!;
    const draw=()=>{
      this.epoch=+range.value;
      const scale=(this.run===2?2:1.5)*(this.metric?50:1),x=(e:number)=>49+(e-1)*532/59,y=(v:number)=>196-v*176/scale;
      const fmt=(v:number)=>this.metric?v.toFixed(1)+'%':v.toFixed(3);
      let output='';
      for(let j=0;j<=4;j++){
        const yy=y(scale*j/4);
        output+=`<path d="M49 ${yy} H581" stroke="#e7e1d7"/><text x="41" y="${yy+5}" text-anchor="end">${+(scale*j/4).toFixed(2)}</text>`;
      }
      for(const j of [1,10,20,30,40,50,60])output+=`<text x="${x(j)}" y="219" text-anchor="middle">${j}</text>`;
      output+=`<path d="M${x(this.epoch)} 17V196" stroke="#937d62" stroke-dasharray="4 4"/>`;
      const values:number[]=[];
      ['#11766d','#b24b1e'].forEach((color,k)=>{
        const arr=Array.from({length:epochs[this.run]},(_,j)=>value(this.run,this.metric,j+1,!!k));
        const v=arr[this.epoch-1];values.push(v);
        output+=`<polyline points="${arr.map((a,j)=>x(j+1)+','+y(a)).join(' ')}" fill="none" stroke="${color}" stroke-width="3" stroke-linejoin="round" ${k?'stroke-dasharray="8 3"':''}/><circle cx="${x(this.epoch)}" cy="${y(v)}" r="5" fill="${color}" stroke="white" stroke-width="2"/>`;
      });
      svg.innerHTML=`<g fill="#604f40" font-size="15">${output}</g>`;
      this.el('.stats').innerHTML=tile('Train '+(this.metric?'error':'loss'),fmt(values[0]),'#11766d')+tile('Validation',fmt(values[1]),'#b24b1e')+tile('Epoch',String(this.epoch));
      this.el('output').textContent=this.epoch+' / '+epochs[this.run];
    };
    range.oninput=draw;
    svg.onpointermove=svg.onpointerdown=e=>{
      const r=svg.getBoundingClientRect();range.value=String(Math.round(1+((e.clientX-r.left)/r.width*600-49)*59/532));draw();
    };draw();
  }
  replay(){
    const i=this.scene;
    this.root.innerHTML=`
      <div class="row"><select aria-label="Replay scene">${routes.map((r,j)=>`<option value="${j}" ${j===i?'selected':''}>${pad(j)} · ${r.name}</option>`).join('')}</select>
        <select aria-label="Playback speed">${[.5,1,2].map(s=>`<option value="${s}" ${s===this.speed?'selected':''}>${s}× speed</option>`).join('')}</select></div>
      <div class="pair">${['R01 · Baseline','R02 · New'].map((name,j)=>`<div><div class="status"><span>${name}</span></div><canvas width="254" height="200" role="img" aria-label="${name} top-down driving replay"></canvas><div class="status" data-status="${j}"></div></div>`).join('')}</div>
      <div class="control">${action('Play','play','primary')}<input type="range" aria-label="Replay time" min="0" step=".01" max="${this.limit}" value="${this.t}"><output></output></div>
      <div class="note">${routes[i].info}</div>
      <div class="row">${action('Restart','zero')}${action('Change deadline','chief')}${action('View scores →','eval','primary')}</div>`;
    const sp=this.el<HTMLSelectElement>('[aria-label="Playback speed"]'),time=this.el<HTMLInputElement>('[aria-label="Replay time"]');
    sp.onchange=()=>this.speed=+sp.value;
    this.el<HTMLSelectElement>('[aria-label="Replay scene"]').onchange=e=>{this.scene=+(e.target as HTMLSelectElement).value;this.t=0;this.open(4)};
    const canvas=this.root.querySelectorAll('canvas'),play=this.el('[data-action="play"]');
    const draw=()=>{
      time.value=String(this.t);
      this.el('output').textContent=this.t.toFixed(1)+' / '+this.limit+' s';
      canvas.forEach((c,n)=>{
        const finished=this.t>=Math.min(this.limit,endTime(i,n)),k=outcome(i,n,this.limit);
        paint(c,i,n,Math.min(this.t,endTime(i,n)),this.limit);
        const s=this.el('[data-status="'+n+'"]');
        s.style.color=finished?colors[k]:'#554532';
        s.textContent=finished?states[k]+' · '+Math.min(this.limit,endTime(i,n))+' s':n&&routes[i].hit&&this.t>=3&&this.t<routes[i].finish-4?'Waiting':'Moving';
      });
      play.textContent=this.raf?'Pause':this.t>=this.limit?'Replay':'Play';
    };
    time.oninput=()=>{this.pause();this.t=+time.value;draw()};
    this.actions(s=>{
      if(s==='eval'||s==='chief')return this.open(s==='eval'?5:2);
      if(s==='zero'||this.raf){this.pause();if(s==='zero')this.t=0;draw();return}
      if(this.t>=this.limit)this.t=0;
      let last=performance.now();
      const frame=(now:number)=>{
        this.t=Math.min(this.limit,this.t+Math.max(0,now-last)*.001*this.speed);
        last=now;this.raf=this.t<this.limit?requestAnimationFrame(frame):0;draw();
      };
      this.raf=requestAnimationFrame(frame);draw();
    });draw();
  }
  inspect(i:number){this.scene=i;this.t=routes[i].hit?4:2;this.open(4)}
  evaluation(){
    const chief=this.view===2;
    const counts=[0,1].map(n=>states.map((_,k)=>routes.filter((r,i)=>outcome(i,n,this.limit)===k).length));
    const heading=chief?'How long should a route get?':'Paired outcomes';
    this.root.innerHTML=`
      <div class="row"><div class="title">${heading}</div><div class="group" aria-label="Route deadline">${[10,14,18].map(t=>`<button data-action="d${t}" aria-pressed="${t===this.limit}">${t} s</button>`).join('')}</div></div>
      <div class="sub">One deadline for both planners · Eight identical test routes</div>
      <div class="note">${chief?'Try a longer deadline. The same trajectory can change from a timeout to a finish. The vehicle itself hasn’t improved.':'R02 finishes '+counts[1][0]+' of 8 routes ('+(counts[1][0]*12.5)+'%). '+(counts[1][0]===5?'Every baseline collision became a timeout.':'Only the scoring deadline changed.')}</div>
      ${counts.map((nums,n)=>`<div class="row"><strong>${n?'R02 · New':'R01 · Baseline'}</strong><span class="num">${nums[0]}/8 complete</span></div><div class="bar">${nums.map((v,k)=>v?`<span title="${v} ${states[k]}" style="width:${v*12.5}%;background:${colors[k]}">${v}</span>`:'').join('')}</div>`).join('')}
      <div class="group">${states.map((s,j)=>`<span style="color:${colors[j]};font-size:13px;font-weight:bold">${['✓','×','‖'][j]} ${s}</span>`).join(' &nbsp; ')}</div>
      <div class="matrix"><div><span>Scene</span><span>R01</span><span>R02</span></div>
       ${routes.map((r,i)=>`<button data-action="s${i}" aria-pressed="${i===this.scene}" aria-label="Scene ${pad(i)}, ${r.name}, ${states[outcome(i,0,this.limit)]} vs ${states[outcome(i,1,this.limit)]}">${pad(i)}${[0,1].map(n=>{const k=outcome(i,n,this.limit);return `<span style="background:${colors[k]}">${['✓','×','‖'][k]}</span>`}).join('')}</button>`).join('')}
      </div>
      <div class="sub">Select a column to inspect a route.</div>
      <div class="note"><b>${pad(this.scene)} · ${routes[this.scene].name}</b><br/>${routes[this.scene].info}</div>
      <div class="row">${action(chief?'Inspect evaluation':'Review deadline','switch')}${action('Replay scene '+pad(this.scene)+' →','show','primary')}</div>`;
    this.actions(s=>{
      if(s==='show')return this.inspect(this.scene);
      if(s==='switch')return this.open(chief?5:2);
      if(s[0]==='d'){this.limit=+s.slice(1);this.t=Math.min(this.limit,this.t)}
      else this.scene=+s.slice(1);
      this.evaluation();
      this.el('[data-action="'+s+'"]').focus({preventScroll:true});
    });
  }
  support(){
    if(this.view===0){
      this.root.innerHTML=`<div class="title">Why did the car keep waiting?</div><div class="sub">Scene 05 · Crosswalk · R02</div>
      <div class="pair"><div class="tile"><b>H1 · Stale detection</b>The pedestrian has left, but the car still detects someone in its lane.</div>
      <div class="tile"><b>H2 · Planner delay</b>The car sees an empty lane and still waits before moving.</div></div>
      <div class="row"><b>Trace inspector</b><output></output></div><input type="range" aria-label="Trace time" min="0" max="12" step=".1" value="6"/>
      <div class="stats"></div><div class="note">The crossing clears at 5 s. The car resumes at 8 s. The three-second gap supports H2 in this example. A single scene can’t establish the cause.</div>
      <div class="row">${action('Review deadline','chief')}${action('See this moment →','replay','primary')}</div>`;
      const trace=this.el<HTMLInputElement>('input');
      trace.max=String(Math.min(12,this.limit));
      trace.oninput=()=>{const t=+trace.value;this.el('output').textContent=t.toFixed(1)+' s';
        this.el('.stats').innerHTML=tile('Crossing',t<5?'Busy':'Clear')+tile('Detection',t<5?'Yes':'No')+tile('Car',t===12?'Done':t<3||t>=8?'Moving':'Waiting')};
      trace.dispatchEvent(new Event('input'));
      this.actions(s=>{if(s==='chief')return this.open(2);this.scene=4;this.t=+trace.value;this.open(4)});
    }else{
      this.root.innerHTML=`<div class="row"><div class="title">Test set · v4</div>${action(this.filter?'Show all':'Flagged only','filter')}</div>
      <div class="note">One damaged frame was removed before freezing the test set. Both planners use the same eight routes. Flags mark the three baseline collisions.</div>
      <div class="list">${routes.map((r,i)=>this.filter&&!r.hit?'':`<button data-action="${i}"><span class="num">${pad(i)}</span><strong>${r.name}</strong><span style="color:${r.hit?colors[1]:colors[0]}">${r.hit?'Flagged':'Clear'}</span> ▷</button>`).join('')}</div>`;
      this.actions(s=>{if(s==='filter'){this.filter=!this.filter;this.support()}else this.inspect(+s)});
    }
  }
}
if(!customElements.get('drive-lab'))customElements.define('drive-lab',Lab);
