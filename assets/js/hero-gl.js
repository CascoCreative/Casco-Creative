// Casco Creative hero: an "infrared" heat trail in shades of blue.
// The cursor leaves heat that spreads and cools, like a thermal camera, mapped to a
// navy → blue → teal → ice-blue palette. On touch screens (no cursor) a slow automatic path
// draws the trail instead. Paused off screen or in a hidden tab; a still frame for visitors
// who prefer reduced motion. The CSS gradient behind it is the fallback.
(() => {
  const canvas = document.querySelector('.hero__gl');
  const hero = document.querySelector('.hero');
  if (!canvas || !hero) return;
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const N = 40; // trail points

  const vs = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const fs = `precision mediump float;
uniform vec2 r;uniform float t;uniform float k;uniform vec3 p[${N}];
float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
float fbm(vec2 q){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(q);q=q*2.1+vec2(3.1,1.7);a*=.5;}return v;}
vec3 pal(float x){
  vec3 c0=vec3(.055,.165,.231),c1=vec3(.071,.243,.388),c2=vec3(.118,.435,.722),c3=vec3(.133,.765,.812),c4=vec3(.62,.92,.98);
  x=clamp(x,0.,1.);
  if(x<.25)return mix(c0,c1,x/.25);
  if(x<.5)return mix(c1,c2,(x-.25)/.25);
  if(x<.75)return mix(c2,c3,(x-.5)/.25);
  return mix(c3,c4,(x-.75)/.25);
}
void main(){
  vec2 uv=gl_FragCoord.xy/r, asp=vec2(r.x/r.y,1.);
  vec2 q=uv*asp;
  // the trail: each point is (x, y, heat)
  float heat=0.;
  for(int i=0;i<${N};i++){
    vec2 d=(q-p[i].xy*asp);
    float rad=.035+.09*(1.-p[i].z); // older heat spreads wider as it cools
    heat+=p[i].z*exp(-dot(d,d)/(rad*rad))*.5;
  }
  // a faint warm haze drifting through the scene, like background on a thermal camera
  float amb=fbm(q*2.2+vec2(t*.03,-t*.02))*.32*smoothstep(.1,.8,uv.x);
  float tex=.8+.4*fbm(q*7.+t*.2);
  // heat saturates softly, so a resting cursor glows instead of blowing out
  float v=(amb+(1.-exp(-heat*1.5))*.88*tex)*k;
  vec3 col=pal(v);
  col*=.97+.03*sin(gl_FragCoord.y*1.8); // faint sensor scanlines
  gl_FragColor=vec4(col,1.);
}`;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'a');
  gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const uR = gl.getUniformLocation(prog, 'r'), uT = gl.getUniformLocation(prog, 't'), uK = gl.getUniformLocation(prog, 'k'), uP = gl.getUniformLocation(prog, 'p');

  const SCALE = .5;
  const size = () => {
    const w = Math.max(1, Math.round(canvas.clientWidth * SCALE)), h = Math.max(1, Math.round(canvas.clientHeight * SCALE));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    gl.uniform2f(uR, w, h);
  };

  // Trail state: points in 0..1 canvas space (y up), heat 0..1
  const pts = new Float32Array(N * 3);
  let head = 0, target = null, pos = null, lastMove = 0;
  hero.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const b = canvas.getBoundingClientRect();
    target = [(e.clientX - b.left) / b.width, 1 - (e.clientY - b.top) / b.height];
    lastMove = performance.now();
  });
  const fine = matchMedia('(pointer: fine)').matches;
  const auto = now => { // slow looping path for touch screens and before the mouse moves
    const s = now / 1000, narrow = innerWidth < 760;
    return narrow ? [.82 + .1 * Math.sin(s * .5), .62 + .22 * Math.sin(s * .8 + 1)]
                  : [.7 + .16 * Math.sin(s * .55), .5 + .24 * Math.sin(s * .9 + 1)];
  };

  let running = false, visible = true, start = performance.now(), last = 0;
  const strength = () => Math.max(0, 1 - scrollY / (innerHeight * .9)) * (innerWidth < 760 ? .55 : 1);
  const step = now => {
    const idle = !target || (!fine) || now - lastMove > 4000;
    const goal = idle ? auto(now) : target;
    if (!pos) pos = goal.slice();
    pos[0] += (goal[0] - pos[0]) * .35; pos[1] += (goal[1] - pos[1]) * .35;
    for (let i = 0; i < N; i++) pts[i * 3 + 2] *= .955; // cool down
    // add heat only once the cursor has moved a little, so a resting cursor doesn't pile up
    const prev = (head - 1 + N) % N, dx = pos[0] - pts[prev * 3], dy = pos[1] - pts[prev * 3 + 1];
    if (dx * dx + dy * dy > .00002 || pts[prev * 3 + 2] < .5) {
      pts[head * 3] = pos[0]; pts[head * 3 + 1] = pos[1]; pts[head * 3 + 2] = idle ? .7 : 1;
      head = (head + 1) % N;
    }
  };
  const draw = now => {
    gl.uniform1f(uT, (now - start) / 1000);
    gl.uniform1f(uK, strength());
    gl.uniform3fv(uP, pts);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const loop = now => {
    if (!running) return;
    if (now - last > 16) { step(now); draw(now); last = now; }
    requestAnimationFrame(loop);
  };
  const play = on => {
    if (reduce) { draw(performance.now()); return; }
    if (on && !running) { running = true; requestAnimationFrame(loop); } else if (!on) running = false;
  };

  new ResizeObserver(() => { size(); if (!running) draw(performance.now()); }).observe(canvas);
  size();
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; play(visible && !document.hidden); }).observe(canvas);
  document.addEventListener('visibilitychange', () => play(visible && !document.hidden));
  draw(performance.now());
  canvas.classList.add('is-on');
})();
