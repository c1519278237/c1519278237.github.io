"use strict";
(() => {
  const $ = id => document.getElementById(id);
  const {width:w,height:h,size,origin,directions,experiment}=ForestModel;
  const unit=12;
  let model, config, tiles, wind="e", timer=null;

  function makeTerrain() {
    const bg=document.createElement("canvas");
    bg.width=w*unit; bg.height=h*unit;
    const ctx=bg.getContext("2d");
    const {hills,vegetation}=model.land;
    for(let k=0;k<size;k++) {
      const x=(k%w)*unit,y=Math.floor(k/w)*unit;
      const level=hills[k], density=vegetation[k];
      const light=24+level*30-density*9;
      ctx.fillStyle="hsl("+(164-level*48)+" 31% "+light+"%)";
      ctx.fillRect(x,y,unit,unit);
    }
    ctx.lineWidth=1.6;
    ctx.strokeStyle="rgba(222,238,197,.31)";
    ctx.beginPath();
    for(let k=0;k<size;k++) {
      const x=(k%w)*unit,y=Math.floor(k/w)*unit;
      const contour=Math.floor(hills[k]*17);
      if(x && Math.floor(hills[k-1]*17)!==contour) {
        ctx.moveTo(x,y);ctx.lineTo(x,y+unit);
      }
      if(y && Math.floor(hills[k-w]*17)!==contour) {
        ctx.moveTo(x,y);ctx.lineTo(x+unit,y);
      }
    }
    ctx.stroke();
    return bg;
  }

  function paint(id,run,snap) {
    const canvas=$(id), ctx=canvas.getContext("2d");
    ctx.drawImage(tiles,0,0);
    const colors=["","#ffd260","#ff8929","#f44c21","#633b3d"];
    for(let k=0;k<size;k++) {
      const state=snap.state[k],band=run.band[k];
      if(!state && !band) continue;
      const x=(k%w)*unit, y=Math.floor(k/w)*unit;
      ctx.fillStyle=state?colors[state]:(band===1?"#ebc95c":"#fff8d7");
      ctx.fillRect(x,y,unit,unit);
      if(band===1) {
        ctx.fillStyle="rgba(44,48,23,.28)";
        ctx.fillRect(x+4,y+4,4,4);
      }
    }
    ctx.strokeStyle="#ffffff20";
    ctx.lineWidth=1;
    ctx.beginPath();
    for(let x=0;x<w;x+=10){ctx.moveTo(x*unit,0);ctx.lineTo(x*unit,h*unit);}
    for(let y=0;y<h;y+=10){ctx.moveTo(0,y*unit);ctx.lineTo(w*unit,y*unit);}
    ctx.stroke();
    const x0=(origin%w+.5)*unit, y0=(Math.floor(origin/w)+.5)*unit;
    ctx.beginPath();ctx.arc(x0,y0,13,0,2*Math.PI);
    ctx.fillStyle="#183c35";ctx.fill();ctx.strokeStyle="white";ctx.lineWidth=5;ctx.stroke();

    ctx.save();
    ctx.translate(canvas.width-79,77);
    ctx.fillStyle="#0b302bc9";ctx.beginPath();ctx.arc(0,0,53,0,2*Math.PI);ctx.fill();
    const [dx,dy]=directions[wind];
    ctx.fillStyle="white";
    if(dx||dy) {
      ctx.rotate(Math.atan2(dy,dx));
      ctx.beginPath();
      for(const [x,y] of [[34,0],[-23,-18],[-12,0],[-23,18]])ctx.lineTo(x,y);
      ctx.closePath();ctx.fill();
    } else {
      ctx.textAlign="center";ctx.font='26px "Microsoft YaHei"';ctx.fillText("无风",0,8);
    }
    ctx.restore();
    ctx.font='bold 27px "Microsoft YaHei"';
    ctx.fillStyle="#0b302bc9";ctx.fillRect(21,21,140,53);
    ctx.fillStyle="white";ctx.fillText("北 ↑",37,58);
    ctx.font='22px system-ui';ctx.fillText("N",124,57);
    const keys=["累计过火","燃烧中","过火占比"];
    const values=[snap.total,snap.burning,(100*snap.total/size).toFixed(1)+"%"];
    $(id==="left"?"statsA":"statsB").innerHTML=keys.map((label,i)=>
      "<div><dt>"+label+"</dt><dd>"+values[i]+"</dd></div>").join("");
    canvas.setAttribute("aria-label",(id==="left"?"基准林地":"对照林地")+"累计过火 "+snap.total+" 格，燃烧中 "+snap.burning+" 格");
  }

  function chart(t) {
    const canvas=$("chart"),width=canvas.clientWidth,height=canvas.clientHeight;
    const ratio=Math.min(3,devicePixelRatio||1);
    canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
    const ctx=canvas.getContext("2d");
    ctx.scale(ratio,ratio);
    const cap=Math.max(300,Math.ceil(Math.max(...model.runs.map(r=>r.history[t].total))/300)*300);
    const x=i=>44+(width-58)*i/72;
    const y=n=>height-25-(height-38)*n/cap;
    ctx.font="12px system-ui";ctx.fillStyle="#52706a";ctx.textAlign="right";
    for(let i=0;i<=3;i++) {
      const n=i*cap/3;
      ctx.fillText(n,35,y(n)+4);
      ctx.strokeStyle="#dce6df";ctx.beginPath();ctx.moveTo(x(0),y(n));ctx.lineTo(x(72),y(n));ctx.stroke();
    }
    ctx.textAlign="center";
    for(let i=0;i<=72;i+=12)ctx.fillText(i,x(i),height-6);
    ctx.strokeStyle="#78958b";ctx.setLineDash([3,3]);
    ctx.beginPath();ctx.moveTo(x(t),7);ctx.lineTo(x(t),y(0));ctx.stroke();ctx.setLineDash([]);
    model.runs.forEach((run,i)=>{
      ctx.lineWidth=i?2.7:3.8;
      ctx.strokeStyle=i?"#00736b":"#c55726";
      ctx.setLineDash(i?[6,3]:[]);
      ctx.beginPath();
      for(let j=0;j<=t;j++)ctx.lineTo(x(j),y(run.history[j].total));
      ctx.stroke();ctx.setLineDash([]);
      ctx.fillStyle=ctx.strokeStyle;
      ctx.beginPath();ctx.arc(x(t),y(run.history[t].total),4,0,2*Math.PI);ctx.fill();
    });
  }

  function pause() {
    clearInterval(timer);timer=null;
    $("play").textContent=Number($("step").value)===72?"↻ 重播":"▶ 播放";
  }
  function seek(time) {
    const t=Math.max(0,Math.min(72,time));
    $("step").value=t;
    const [a,b]=model.seek(t);
    $("next").disabled=t===72;
    if(t===72 || !timer) pause();
    $("time").textContent=t+" / 72 步";
    $("time").setAttribute("aria-label","当前第 "+t+" 步");
    paint("left",model.runs[0],a);
    paint("right",model.runs[1],b);
    const diff=a.total-b.total;
    $("difference").textContent=diff===0?"两侧相同":("B 比 A "+(diff>0?"少 ":"多 ")+Math.abs(diff)+" 格");
    chart(t);
  }
  function play() {
    if(timer){pause();return;}
    if(+$("step").value===72)seek(0);
    $("play").textContent="Ⅱ 暂停";
    timer=setInterval(()=>seek(+$("step").value+1),320/Number($("speed").value));
  }
  function rebuild() {
    pause();
    const seed=Number($("seed").value);
    if(!Number.isInteger(seed)||seed<1||seed>999999)$("seed").value=config?.seed||2718;
    config={seed:Number($("seed").value),wind,terrain:$("terrain").value,fuel:$("fuel").value,barrier:$("barrier").value};
    model=experiment(config);
    tiles=makeTerrain();
    $("band").textContent=$("barrier").selectedOptions[0].textContent;
    document.querySelectorAll("[data-wind]").forEach(btn=>btn.setAttribute("aria-pressed",String(btn.dataset.wind===wind)));
    seek(+$("step").value);
  }
  $("wind").onclick=e=>{if(e.target.dataset.wind){wind=e.target.dataset.wind;rebuild();}};
  for(const key of ["seed","terrain","fuel","barrier"])$(key).onchange=rebuild;
  $("random").onclick=()=>{$("seed").value=1+Math.floor(Math.random()*999999);rebuild();};
  $("defaults").onclick=()=>{
    wind="e";$("seed").value=2718;$("step").value=30;$("speed").value=1;
    for(const key of ["terrain","fuel","barrier"])$(key).selectedIndex=0;
    rebuild();
  };
  $("method").onclick=()=>{pause();$("details").showModal();};
  $("close").onclick=()=>$("details").close();
  $("speed").onchange=()=>{if(timer){pause();play();}};
  $("reset").onclick=()=>{pause();seek(0);};
  $("play").onclick=play;
  $("next").onclick=()=>{pause();seek(+$("step").value+1);};
  $("step").oninput=()=>{pause();seek(+$("step").value);};
  document.addEventListener("visibilitychange",()=>{if(document.hidden)pause();});
  window.addEventListener("resize",()=>chart(+$("step").value));
  rebuild();
})();
