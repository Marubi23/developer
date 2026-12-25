/* Marubi weave: a kiondo basket drawn by the graphics card.
   Every stitch is worked out in the GLSL program below, so there is no image to
   download. Change the palette, points and band width and you get a new basket. */
(function () {
  var VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  var FRAG = [
    'precision highp float;',
    'uniform vec2 uRes,uCenter,uMouse;uniform float uRing,uRings,uGrow,uSpin,uPoints,uBand,uSeed,uTime;uniform vec3 uPal[5];',
    'const float TAU=6.2831853;',
    'float h(float n){return fract(sin(n*127.1+uSeed*3.17)*43758.5453);}',
    'vec3 pal(float i){i=mod(floor(i),5.);if(i<.5)return uPal[0];if(i<1.5)return uPal[1];if(i<2.5)return uPal[2];if(i<3.5)return uPal[3];return uPal[4];}',
    'void main(){',
    ' vec2 fc=gl_FragCoord.xy;vec2 p=(fc-uCenter)/uRing;',
    ' float md=length((fc-uMouse)/uRing);float lift=exp(-md*md/40.);',
    ' p+=normalize(p+.0001)*lift*.45*sin(md*1.1-uTime*3.);',
    ' float r=length(p);float a=atan(p.y,p.x)+uSpin;',
    ' float i=floor(r);float f=fract(r)*2.-1.;',
    ' float n=max(5.,floor(TAU*(i+.5)/1.75));',
    ' float s=fract(a/TAU+1.)*n+mod(i,2.)*.5;float k=mod(floor(s),n);float g=fract(s)*2.-1.;',
    ' float ac=(k+.5-mod(i,2.)*.5)/n;',
    /* which colour this stitch is */
    ' float b=floor(i/uBand);float q=fract(i/uBand);float kind=floor(h(b+1.)*4.);',
    ' float t=abs(fract(ac*uPoints+h(b+7.)*step(.5,h(b+9.))*.5)-.5)*2.;',
    ' float c1=floor(h(b+3.)*5.);float c2=c1+1.+floor(h(b+5.)*3.);',
    ' float m;if(kind<.5)m=step(q,t);else if(kind<1.5)m=step(.5,fract(q+t));else if(kind<2.5)m=step(.34,abs(t-q));else m=step(.5,q)*step(.5,fract(ac*uPoints*2.))+step(q,.18);',
    ' vec3 col=pal(mix(c1,c2,clamp(m,0.,1.)));',
    ' if(i<3.)col=pal(1.);',
    /* rounded, slightly twisted thread */
    ' float tw=f*.9+g*.35;float round_=sqrt(max(0.,1.-f*f*.92))*sqrt(max(0.,1.-g*g*.8));',
    ' float fib=.5+.5*sin((g*5.+f*3.)*3.2+h(k+i*13.)*6.);',
    ' float ang=a-uSpin;vec2 rad=vec2(cos(ang),sin(ang));float light=dot(rad*f+vec2(-rad.y,rad.x)*g*.4,normalize(vec2(-.6,.8)));',
    ' float sh=.42+.62*round_+light*.2+(fib-.5)*.09;sh*=.93+.14*h(k*1.7+i*3.1);',
    ' col*=sh;col+=lift*.12*round_;',
    /* weave outwards, stitch by stitch */
    ' float edge=(i+k/n)/uRings;float on=smoothstep(0.,.02,uGrow*1.03-edge)*step(i+.5,uRings);',
    ' float gap=smoothstep(.0,.25,round_);',
    ' gl_FragColor=vec4(col*on,on*mix(.86,1.,gap));',
    '}'
  ].join('\n');

  function rgb(hex) {
    var n = parseInt(hex.slice(1), 16);
    return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
  }

  function Weave(canvas, opt) {
    var gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) return null;
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
    var pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var U = {};
    ['uRes', 'uCenter', 'uMouse', 'uRing', 'uRings', 'uGrow', 'uSpin', 'uPoints', 'uBand', 'uSeed', 'uTime', 'uPal'].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });

    var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var o = { palette: ['#1B1F5E', '#EBDDBF', '#D4145A', '#0C7A4B', '#F6A400'], points: 8, band: 6, seed: 3, rings: 30, grow: still ? 1 : 0, spin: 0 };
    var mouse = [-9999, -9999], aim = [-9999, -9999], start = 0, seen = false, raf = 0, me = { set: set, draw: draw, options: o };
    function set(next, reweave) {
      for (var k in next) o[k] = next[k];
      if (reweave && !still) { o.grow = 0; start = 0; }
      if (still || !raf) draw(0);
    }
    function size() {
      var d = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(canvas.clientWidth * d), h = Math.round(canvas.clientHeight * d);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    }
    function draw(t) {
      size();
      var w = canvas.width, h = canvas.height;
      if (!w || !h) return;
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(U.uRes, w, h);
      gl.uniform2f(U.uCenter, w / 2, h / 2);
      gl.uniform1f(U.uRing, Math.min(w, h) / 2 / o.rings);
      gl.uniform1f(U.uRings, o.rings);
      gl.uniform1f(U.uGrow, o.grow);
      gl.uniform1f(U.uSpin, o.spin);
      gl.uniform1f(U.uPoints, o.points);
      gl.uniform1f(U.uBand, o.band);
      gl.uniform1f(U.uSeed, o.seed);
      gl.uniform1f(U.uTime, t / 1000);
      gl.uniform2f(U.uMouse, mouse[0], mouse[1]);
      gl.uniform3fv(U.uPal, new Float32Array([].concat.apply([], o.palette.map(rgb))));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    function frame(t) {
      raf = 0;
      if (!start) start = t;
      if (o.grow < 1) { var x = Math.min(1, (t - start) / (opt && opt.ms || 2600)); o.grow = 1 - Math.pow(1 - x, 2.4); }
      mouse[0] += (aim[0] - mouse[0]) * .14; mouse[1] += (aim[1] - mouse[1]) * .14;
      o.spin = t * .00003 + window.scrollY * .0004;
      draw(t);
      if (seen) raf = requestAnimationFrame(frame);
    }
    if (still) { draw(0); window.addEventListener('resize', function () { draw(0); }); return me; }
    new IntersectionObserver(function (e) {
      seen = e[0].isIntersecting;
      if (seen && !raf) raf = requestAnimationFrame(frame);
    }).observe(canvas);
    window.addEventListener('pointermove', function (e) {
      if (!seen) return;
      var b = canvas.getBoundingClientRect(), d = canvas.width / b.width;
      var x = (e.clientX - b.left) * d, y = (b.bottom - e.clientY) * d;
      if (aim[0] < -9000) { mouse[0] = x; mouse[1] = y; }
      aim = [x, y];
    }, { passive: true });
    return me;
  }

  /* A name always gives the same basket. */
  var SETS = [
    ['#1B1F5E', '#EBDDBF', '#D4145A', '#0C7A4B', '#F6A400'], ['#4A0E2E', '#F7C9B6', '#E4572E', '#F3A712', '#29335C'],
    ['#0B3D2E', '#EFE6C8', '#C98B1B', '#7FB535', '#B23A2E'], ['#22223B', '#F2E9E4', '#3D8BFD', '#F25C54', '#F7B267'],
    ['#0E4C5A', '#F6E7CB', '#F28C28', '#D7263D', '#1B998B'], ['#3C1361', '#F3DDF2', '#E0218A', '#F9A03F', '#1FA187'],
    ['#5B1A18', '#F5E3C0', '#D9A21B', '#2B6E5F', '#E0592A'], ['#102A6B', '#E3EDF7', '#1E9BD7', '#F2B705', '#E94F37']
  ];
  Weave.fromName = function (name) {
    var h = 2166136261, s = name.trim().toLowerCase();
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return { palette: SETS[h % SETS.length], points: 5 + (h >>> 4) % 10, band: 4 + (h >>> 9) % 4, seed: 1 + (h >>> 13) % 97 };
  };
  window.Weave = Weave;
})();
