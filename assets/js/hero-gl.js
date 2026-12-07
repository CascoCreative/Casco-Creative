// Casco Creative hero: a live, slowly flowing navy-and-teal background drawn with WebGL.
// Drawn at reduced resolution (it's soft anyway), paused when off screen or in a hidden tab,
// a still frame for visitors who prefer reduced motion. The CSS gradient behind it is the fallback.
(() => {
  const canvas = document.querySelector('.hero__gl');
  if (!canvas) return;
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const vs = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const fs = `precision mediump float;
uniform vec2 r;uniform float t;uniform float k;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);
  for(int i=0;i<5;i++){v+=a*n(p);p=m*p;a*=.5;}return v;}
void main(){
  vec2 uv=gl_FragCoord.xy/r;
  vec2 p=uv*vec2(r.x/r.y,1.)*1.8;
  float T=t*.045;
  vec2 q=vec2(fbm(p+vec2(0.,T)),fbm(p+vec2(5.2,1.3)-T));
  vec2 w=vec2(fbm(p+3.*q+vec2(1.7,9.2)+T*1.4),fbm(p+3.*q+vec2(8.3,2.8)-T));
  float f=fbm(p+3.2*w);
  vec3 navy=vec3(.055,.165,.231),deep=vec3(.031,.110,.161),tdeep=vec3(.059,.486,.549),teal=vec3(.133,.765,.812);
  vec3 c=mix(deep,navy,smoothstep(.15,.6,f));
  c=mix(c,tdeep,smoothstep(.35,.9,f*length(w)*1.3)*.85);
  c=mix(c,teal,smoothstep(.72,1.02,f+.3*w.x)*.5);
  float m=(.2+.8*smoothstep(.0,.8,uv.x))*smoothstep(.0,.4,uv.y)*k;
  gl_FragColor=vec4(mix(navy,c,m),1.);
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
  const uR = gl.getUniformLocation(prog, 'r'), uT = gl.getUniformLocation(prog, 't'), uK = gl.getUniformLocation(prog, 'k');

  const SCALE = .5; // half resolution: soft gradient, a quarter of the work
  const size = () => {
    const w = Math.max(1, Math.round(canvas.clientWidth * SCALE)), h = Math.max(1, Math.round(canvas.clientHeight * SCALE));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    gl.uniform2f(uR, w, h);
  };
  new ResizeObserver(() => { size(); if (!running) draw(); }).observe(canvas);
  size();

  let running = false, visible = true, start = performance.now(), last = 0;
  // Fades out as the hero scrolls away
  const strength = () => Math.max(0, 1 - scrollY / (innerHeight * .9));
  const draw = now => {
    gl.uniform1f(uT, reduce ? 18 : ((now || performance.now()) - start) / 1000 + 18);
    gl.uniform1f(uK, strength());
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const loop = now => {
    if (!running) return;
    if (now - last > 32) { draw(now); last = now; } // ~30fps is plenty for slow motion
    requestAnimationFrame(loop);
  };
  const play = on => {
    if (reduce) { draw(); return; }
    if (on && !running) { running = true; requestAnimationFrame(loop); } else if (!on) running = false;
  };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; play(visible && !document.hidden); }).observe(canvas);
  document.addEventListener('visibilitychange', () => play(visible && !document.hidden));
  draw();
  canvas.classList.add('is-on');
})();
