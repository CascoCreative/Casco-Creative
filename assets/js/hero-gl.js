// Casco Creative hero: a dithered explosion drawn with WebGL.
// On load a burst goes off behind the logo rings, a shockwave rolls outward, then it settles
// into a slowly churning glow. Colors are snapped to the brand palette with an 8x8 ordered
// (Bayer) dither and drawn in chunky pixels. Paused off screen or in a hidden tab; a still
// frame for visitors who prefer reduced motion. The CSS gradient behind it is the fallback.
(() => {
  const canvas = document.querySelector('.hero__gl');
  if (!canvas) return;
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const vs = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const fs = `precision mediump float;
uniform vec2 r;uniform float t;uniform float k;uniform vec2 o;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
float b2(vec2 a){a=floor(a);return fract(dot(a,vec2(.5,a.y*.75)));}
float b4(vec2 a){return b2(.5*a)*.25+b2(a);}
float b8(vec2 a){return b4(.5*a)*.25+b2(a);}
void main(){
  vec2 uv=gl_FragCoord.xy/r;
  vec2 c=(uv-o)*vec2(r.x/r.y,1.);
  float d=length(c);vec2 dir=c/max(d,.001);
  float T=t;
  // shockwave: races out, then fades
  float R=1.6*(1.-exp(-T*1.1));
  float shock=exp(-pow((d-R)*7.,2.))*exp(-T*.45)*1.4;
  // flash at the start, then a breathing core
  float core=exp(-d*3.2)*(.5+.07*sin(T*1.3)+2.4*exp(-T*2.));
  // fiery rays and debris streaming outward
  // direction-based noise (no seam), pushed outward over time
  float flow=fbm(dir*2.6+fbm(c*2.)*1.2+vec2(d*2.2-T*.35,-d*1.4+T*.22));
  float rays=pow(flow,2.4)*(1.15+1.5*exp(-T*.6))*smoothstep(R+.25,.0,d)*exp(-d*1.4);
  float smoke=fbm(c*2.6+vec2(T*.05,-T*.04))*.16*smoothstep(1.6,.2,d);
  float I=core+shock+rays+smoke;
  // calmer behind the headline on the left, fade at the bottom and as the page scrolls
  I*=(.12+.88*smoothstep(.15,.75,uv.x))*smoothstep(.0,.3,uv.y)*k;
  // ordered dither into 4 brand tones
  float lv=floor(clamp(I*3.+b8(gl_FragCoord.xy)-.5,0.,3.));
  vec3 navy=vec3(.055,.165,.231),tdeep=vec3(.059,.486,.549),teal=vec3(.133,.765,.812),cream=vec3(.969,.965,.953);
  vec3 col=lv<.5?navy:lv<1.5?mix(navy,tdeep,.75):lv<2.5?teal:cream;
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
  const u = name => gl.getUniformLocation(prog, name);
  const uR = u('r'), uT = u('t'), uK = u('k'), uO = u('o');

  const PIX = 3; // size of one dither pixel in CSS pixels
  // Center the blast on the logo rings
  const center = () => {
    const ring = document.querySelector('.hero__rings'), cr = canvas.getBoundingClientRect();
    if (!ring || !cr.width) return [.72, .5];
    const rr = ring.getBoundingClientRect();
    return [(rr.left + rr.width / 2 - cr.left) / cr.width, 1 - (rr.top + rr.height / 2 - cr.top) / cr.height];
  };
  const size = () => {
    const w = Math.max(1, Math.round(canvas.clientWidth / PIX)), h = Math.max(1, Math.round(canvas.clientHeight / PIX));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    gl.uniform2f(uR, w, h);
    const [x, y] = center(); gl.uniform2f(uO, x, y);
  };

  let running = false, visible = true, start = null, last = 0;
  // Softer on narrow screens, where the headline sits over the blast
  const strength = () => Math.max(0, 1 - scrollY / (innerHeight * .9)) * (innerWidth < 760 ? .6 : 1);
  const draw = now => {
    const T = reduce ? 30 : start === null ? 0 : ((now || performance.now()) - start) / 1000;
    gl.uniform1f(uT, T);
    gl.uniform1f(uK, start === null && !reduce ? 0 : strength());
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const loop = now => {
    if (!running) return;
    if (now - last > 30) { draw(now); last = now; }
    requestAnimationFrame(loop);
  };
  const play = on => {
    if (reduce) { draw(); return; }
    if (on && !running) { running = true; requestAnimationFrame(loop); } else if (!on) running = false;
  };
  // Detonate when the intro starts (main.js sends 'hero:boom'); fall back to a short delay
  const boom = () => { if (start === null) start = performance.now(); };
  addEventListener('hero:boom', boom);
  setTimeout(boom, 4000);

  new ResizeObserver(() => { size(); if (!running) draw(); }).observe(canvas);
  size();
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; play(visible && !document.hidden); }).observe(canvas);
  document.addEventListener('visibilitychange', () => play(visible && !document.hidden));
  draw();
  canvas.classList.add('is-on');
})();
