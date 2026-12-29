(() => {
  'use strict';
  const art = document.querySelector('.art');
  if (!art) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = false, scene;
  function sync() {
    if (reduced.matches) {
      scene?.dispose();
      scene = null;
    } else {
      scene ??= createScene();
      scene?.play();
    }
  }
  window.addEventListener('field-pause', event => {
    paused = Boolean(event.detail);
    scene?.play();
  });
  reduced.addEventListener('change', sync);
  sync();

  function createScene() {
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    const gl = canvas.getContext('webgl2', {alpha:false, antialias:true, powerPreference:'low-power'});
    if (!gl) return;

    const listeners = new AbortController();
    let frame = 0, visible = true, ready = false, dirty = true, previous = 0;
    let time = 0, yaw = 0, pitch = 0, dx = 0, dy = 0, drag = 0, pointer;
    let size, view;

    const program = gl.createProgram();
    const index = gl.createBuffer();
    function dispose() {
      cancelAnimationFrame(frame);
      size?.disconnect();
      view?.disconnect();
      listeners.abort();
      art.classList.remove('ready');
      canvas.remove();
      gl.deleteBuffer(index);
      gl.deleteProgram(program);
    }
    function shader(type, source) {
      const stage = gl.createShader(type);
      gl.shaderSource(stage, source);
      gl.compileShader(stage);
      gl.attachShader(program, stage);
      gl.deleteShader(stage);
    }
    try {
      // Each vertex follows a helix on the trefoil. A full lap meets the same ring.
      const rows = 364, columns = 78;
      shader(gl.VERTEX_SHADER, `#version 300 es
        uniform vec3 motion;
        uniform float scale;
        out vec4 ink;
        out float side;
        out float diameter;
        mat2 rotate(float a) {
          return mat2(cos(a),sin(a),-sin(a),cos(a));
        }
        vec3 base(vec3 p) {
          p.xz = rotate(.27)*p.xz;
          p.yz = rotate(-.28)*p.yz;
          p.xy = rotate(1.4)*p.xy;
          return p;
        }
        vec3 camera(vec3 p) {
          p.xz = rotate(motion.y)*p.xz;
          p.yz = rotate(motion.z)*p.yz;
          return p;
        }
        vec3 hsl(float h, float l) {
          vec3 rgb = clamp(abs(mod(h/60.+vec3(0,4,2),6.)-3.)-1.,0.,1.);
          return l + .88*min(l,1.-l)*(2.*rgb-1.);
        }
        void main() {
          float t = float(gl_VertexID / ${columns}) * (6.2831853 / ${rows}.) + motion.x*.052;
          float angle = float(gl_VertexID % ${columns}) * (6.2831853 / ${columns}.) + 2.*t + .42*sin(3.*t) + .14*sin(motion.x*.44);
          vec3 center = base(vec3(sin(t)+2.*sin(2.*t),cos(t)-2.*cos(2.*t),-1.3*sin(3.*t)));
          vec3 tangent = normalize(base(vec3(cos(t)+4.*cos(2.*t),-sin(t)+4.*sin(2.*t),-3.9*cos(3.*t))));
          vec3 n = normalize(cross(tangent,vec3(.12,0,1)));
          vec3 normal = camera(n*cos(angle)+cross(tangent,n)*sin(angle));
          float radius = .605+.115*cos(3.*t+.45)+.012*sin(motion.x*.9-3.*t);
          vec3 p = camera(center)+normal*radius;
          // Match the framing of the static illustration, including its mild perspective.
          vec2 xy = (p.xy*(1.+p.z*.033)-vec2(.24663,.04512))*vec2(88.86,60.05);
          xy.x += 22.*smoothstep(.36,1.,abs(motion.y));
          gl_Position = vec4((xy-2.)/vec2(310,-230),-p.z*.2,1.);
          float light = max(0.,dot(normal,vec3(-.35,-.74,.47)));
          float front = clamp(.5+p.z*.16,0.,1.);
          side = 1.-abs(normal.z);
          ink = vec4(hsl(224.+16.*sin(t*2.+.8)+4.*normal.y,.29+.21*front+light*.22),.44+.48*front);
          diameter = (1.20+front*1.22+side*.43)*scale;
          gl_PointSize = diameter+1.;
        }`);
      shader(gl.FRAGMENT_SHADER, `#version 300 es
        precision highp float;
        in vec4 ink;
        in float side;
        in float diameter;
        uniform int layer;
        uniform float scale;
        out vec4 color;
        void main(){
          float a;
          if(layer==0) a=1.;
          else if(layer==1) a=(.35+side*.35)*min(1.,.70*scale);
          else if(layer==2) a=.19*min(1.,.36*scale);
          else {
            float d=length(gl_PointCoord-.5)*(diameter+1.)-.5*diameter;
            a=(.87+side*.13)*(1.-smoothstep(-.5,.5,d));
          }
          color=vec4(ink.rgb,ink.a*a*.72);
        }`);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);
      const motion = gl.getUniformLocation(program,'motion');
      const layer = gl.getUniformLocation(program,'layer');
      const scale = gl.getUniformLocation(program,'scale');
      const count = rows*columns;
      const mesh = new Uint16Array(count*10);
      for (let i=0; i<count; i++) {
        const next = (i+columns)%count;
        const across = (i+1)%columns ? i+1 : i+1-columns;
        mesh.set([i,next,across,across,next,(across+columns)%count],6*i);
        mesh.set([i,next],6*count+2*i);
        mesh.set([i,across],8*count+2*i);
      }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh,gl.STATIC_DRAW);
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
      gl.clearColor(1,1,1,1);
      gl.depthFunc(gl.LEQUAL);

      function draw() {
        if (dirty) {
          const width = Math.min(1550,Math.round(art.clientWidth*Math.max(2,devicePixelRatio)));
          if (!width) return;
          canvas.width = width;
          canvas.height = Math.round(width*460/620);
          gl.viewport(0,0,width,canvas.height);
          gl.uniform1f(scale,width/620);
          dirty = false;
        }
        gl.uniform3f(motion,time,yaw+.058*Math.sin(time*.58),pitch+.045*Math.sin(time*.73));
        gl.depthMask(true);
        gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        // Use a depth-only surface so the far arcs disappear behind the near ones.
        gl.colorMask(false,false,false,false);
        gl.enable(gl.POLYGON_OFFSET_FILL);
        gl.polygonOffset(1.6,2);
        gl.uniform1i(layer,0);
        gl.drawElements(gl.TRIANGLES,6*count,gl.UNSIGNED_SHORT,0);
        gl.disable(gl.POLYGON_OFFSET_FILL);
        gl.colorMask(true,true,true,true);
        gl.depthMask(false);
        gl.uniform1i(layer,1);
        gl.drawElements(gl.LINES,2*count,gl.UNSIGNED_SHORT,12*count);
        gl.uniform1i(layer,2);
        gl.drawElements(gl.LINES,2*count,gl.UNSIGNED_SHORT,16*count);
        gl.uniform1i(layer,3);
        gl.drawArrays(gl.POINTS,0,count);
        if (!ready) {
          if (gl.getError()!==gl.NO_ERROR || gl.isContextLost()) throw Error('WebGL unavailable');
          art.classList.add('ready');
          ready=true;
        }
      }
      function tick(now) {
        frame = 0;
        if (!visible || document.hidden || listeners.signal.aborted) return;
        if (!paused && previous && now-previous < 15) {
          frame = requestAnimationFrame(tick);
          return;
        }
        const dt = previous ? Math.min(.07,(now-previous)/1000) : 0;
        previous = now;
        if (!paused) {
          time += dt;
          if (!pointer) drag *= Math.exp(-dt*1.75);
          const follow = 1-Math.exp(-dt*(pointer ? 15 : 5));
          yaw += (dx+drag-yaw)*follow;
          pitch += (dy-pitch)*follow;
        }
        try { draw(); } catch { dispose(); return; }
        if (!paused) frame = requestAnimationFrame(tick);
      }
      function play() {
        cancelAnimationFrame(frame);
        previous = 0;
        if (visible && !document.hidden && (!paused || dirty)) frame = requestAnimationFrame(tick);
      }
      function on(element,name,fn) {
        element.addEventListener(name,fn,{signal:listeners.signal,passive:true});
      }
      on(canvas,'webglcontextlost',dispose);
      on(document,'visibilitychange',play);
      on(canvas,'pointerdown',e => {
        if (paused || pointer || !e.isPrimary || e.button!==0) return;
        pointer = {id:e.pointerId,x:e.clientX,start:drag};
        canvas.setPointerCapture(e.pointerId);
      });
      on(canvas,'pointermove',e => {
        if (paused || !e.isPrimary || (pointer && pointer.id!==e.pointerId)) return;
        const rect=canvas.getBoundingClientRect();
        if (pointer) {
          drag = Math.max(-1.45,Math.min(1.45,pointer.start+(e.clientX-pointer.x)*3/rect.width));
        } else if (e.pointerType==='mouse') {
          dx = ((e.clientX-rect.left)/rect.width-.5)*.35;
          dy = ((e.clientY-rect.top)/rect.height-.5)*.31;
        }
      });
      on(canvas,'lostpointercapture',e => { if (pointer?.id===e.pointerId) pointer=null; });
      on(canvas,'pointerleave',() => { dx=dy=0; });
      size = new ResizeObserver(() => { dirty = true; play(); });
      view = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; play(); });
      art.append(canvas);
      view.observe(art);
      size.observe(art);
      return {play,dispose};
    } catch { dispose(); }
  }
})();
