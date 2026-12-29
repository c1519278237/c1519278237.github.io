/* A dimensionless classroom cellular automaton. Parameters are illustrative only. */
"use strict";
const ForestModel = (() => {
  const width = 90, height = 68, size = width * height, origin = 34 * width + 26;
  const directions = {
    n:[0,-1], ne:[1,-1], e:[1,0], se:[1,1], s:[0,1],
    sw:[-1,1], w:[-1,0], nw:[-1,-1], none:[0,0]
  };
  // Counter-based noise: random draws stay aligned even when the two fronts diverge.
  function random(seed, index, time) {
    let n = Math.imul(seed, 0x9e3779b1) ^ Math.imul(index, 0x85ebca6b) ^ Math.imul(time, 0xc2b2ae35);
    n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
    n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  function elevation(x,y,terrain) {
    if (terrain==="flat") return 0.5;
    if (terrain==="east") return x/width;
    if (terrain==="north") return 1-y/height;
    return .5 + .18*Math.sin(x/10 + y/21) + .15*Math.cos(y/8 - x/16)
      + .09*Math.cos(x/7 + y/6) + .05*Math.sin(y/5 - x/9);
  }
  function landscape(config) {
    const hills = new Float32Array(size), vegetation = new Float32Array(size);
    const [wx,wy] = directions[config.wind];
    const windLength = Math.hypot(wx,wy) || 1;
    const base = {mixed:1,light:.52,dense:1.32}[config.fuel];
    for (let k=0;k<size;k++) {
      const x=k%width,y=Math.floor(k/width);
      hills[k]=elevation(x,y,config.terrain);
      vegetation[k]=base*(.75+.5*random(config.seed,k,-1));
    }
    const incoming = Array.from({length:size},(_,k)=>{
      const x=k%width,y=Math.floor(k/width), neighbors=[];
      for (const [dx,dy] of Object.values(directions)) {
        if ((!dx&&!dy) || x+dx<0 || x+dx>=width || y+dy<0 || y+dy>=height) continue;
        const from=k+dy*width+dx, distance=Math.hypot(dx,dy);
        const wind=-(wx*dx+wy*dy)/(distance*windLength);
        const slope=(hills[k]-hills[from])/distance;
        const chance=.15*vegetation[k]*Math.exp(1.16*wind+8*slope)/distance;
        neighbors.push([from,Math.min(.94,chance)]);
      }
      return neighbors;
    });
    return {hills,vegetation,incoming};
  }
  function layout(kind) {
    const band=new Uint8Array(size);
    if(kind==="none") return band;
    for(let y=15;y<=52;y++) {
      if(kind==="gap" && Math.abs(y-34)<4) continue;
      for(let x=49;x<=50;x++) band[y*width+x]=2;
      if(kind==="double") for(let x=42;x<=44;x++) band[y*width+x]=1;
    }
    return band;
  }
  function snapshot(state) {
    let burning=0, total=0;
    for(const value of state) {
      if(value) total++;
      if(value>0 && value<4) burning++;
    }
    return {state,burning,total};
  }
  function advance(seed,land,band,prior,time) {
    const next=prior.slice();
    for(let k=0;k<size;k++) {
      if(prior[k]) { next[k]=Math.min(4,prior[k]+1);continue; }
      if(band[k]===2) continue;
      let avoid=1;
      for(const [from,chance] of land.incoming[k]) {
        if(prior[from]>0 && prior[from]<4) avoid*=1-chance;
      }
      const probability=(1-avoid)*(band[k]===1 ? 0.16 : 1);
      if(probability>0 && random(seed,k,time)<probability) next[k]=1;
    }
    return snapshot(next);
  }
  function experiment(config) {
    const land=landscape(config);
    const initial=new Uint8Array(size);
    initial[origin]=1;
    const runs=["none",config.barrier].map(kind=>({
      band:layout(kind),history:[snapshot(initial.slice())]
    }));
    function seek(time) {
      if(!Number.isInteger(time)||time<0||time>72) throw new RangeError("步数超出范围");
      for(const run of runs) {
        while(run.history.length<=time) {
          const last=run.history.at(-1);
          run.history.push(last.burning?advance(config.seed,land,run.band,last.state,run.history.length):last);
        }
      }
      return runs.map(run=>run.history[time]);
    }
    return {land,runs,seek};
  }
  return {width,height,size,origin,directions,experiment};
})();
