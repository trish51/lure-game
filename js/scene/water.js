// GPU-rendered sky gradient and water: depth colour, moving caustic light near the surface,
// light shafts from the moon, slow drifting haze and a moon glitter path. Falls back to a plain gradient.
const VS = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;
const FS = `precision highp float;
uniform vec2 uRes;uniform float uTime,uCam,uPPM,uAnchor,uScale,uMoonX,uMoonY,uMoonA;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x),u.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p=p*2.03+vec2(17.1,9.2);a*=.5;}return v;}
vec3 waterCol(float d){
 vec3 c0=vec3(.07,.24,.32),c1=vec3(.04,.16,.24),c2=vec3(.025,.1,.17),c3=vec3(.016,.06,.115),c4=vec3(.01,.035,.075),c5=vec3(.004,.01,.025);
 if(d<120.)return mix(c0,c1,d/120.);
 if(d<450.)return mix(c1,c2,(d-120.)/330.);
 if(d<1100.)return mix(c2,c3,(d-450.)/650.);
 if(d<2800.)return mix(c3,c4,(d-1100.)/1700.);
 return mix(c4,c5,clamp((d-2800.)/4800.,0.,1.));}
float caustic(vec2 p,float t){
 vec2 q=p+vec2(fbm(p*.8+t*.11),fbm(p*.8-t*.09+4.7))*1.4;
 float a=1.-abs(noise(q*1.6+t*.25)*2.-1.);
 float b=1.-abs(noise(q*2.3-t*.2+9.1)*2.-1.);
 return pow(a,7.)*.7+pow(b,9.)*.5;}
void main(){
 float x=gl_FragCoord.x/uScale, y=(uRes.y-gl_FragCoord.y)/uScale;
 float d=uCam+(y-uAnchor)/uPPM;
 float surf=uAnchor-uCam*uPPM;
 float wave=sin(x*.018+uTime*1.1)*2.6+sin(x*.047-uTime*.8)*1.1+sin(x*.11+uTime*1.7)*.5;
 float ws=surf+wave;
 vec3 col;
 if(y<ws){
  float h=clamp((ws-y)/(uRes.y/uScale*.9),0.,1.);
  col=mix(vec3(.085,.19,.31),vec3(.008,.02,.05),pow(h,.7));
  float md=length(vec2(x-uMoonX,y-uMoonY));
  col+=vec3(.55,.7,.9)*.18*exp(-md/150.)*uMoonA;
  float edge=smoothstep(2.5,0.,ws-y);col=mix(col,vec3(.55,.8,.9),edge*.35);
 }else{
  float dd=max(d,0.);
  col=waterCol(dd);
  float haze=fbm(vec2(x/220.,dd/160.)+vec2(uTime*.02,-uTime*.015));
  col*=.85+.3*haze;
  float near=exp(-dd/90.);
  col+=vec3(.35,.65,.7)*caustic(vec2(x/120.,dd/55.),uTime)*.22*near;
  float ang=(x-uMoonX)/max(1.,y-surf+60.);
  float rays=pow(noise(vec2(ang*7.+uTime*.05,uTime*.07)),3.)*exp(-dd/260.);
  col+=vec3(.5,.75,.85)*rays*.13;
  float below=y-ws;
  if(below<120.){float gl=noise(vec2(x*.09,below*.35-uTime*1.6))*noise(vec2(x*.05+uTime*.3,below*.2));
   float band=exp(-abs(x-uMoonX)/(20.+below*.5))*exp(-below/70.);col+=vec3(.9,.95,1.)*smoothstep(.35,.6,gl)*band*.9*uMoonA;}
  col=mix(col,vec3(.6,.85,.92),smoothstep(3.,0.,below)*.45);
 }
 vec2 uv=gl_FragCoord.xy/uRes;col*=1.-.25*pow(length(uv-.5)*1.25,2.);
 gl_FragColor=vec4(col,1.);
}`;

export function createWater(canvas) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, premultipliedAlpha: false });
  if (!gl) return null;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(o)); return null; } return o; };
  const v = sh(gl.VERTEX_SHADER, VS), f = sh(gl.FRAGMENT_SHADER, FS); if (!v || !f) return null;
  const pr = gl.createProgram(); gl.attachShader(pr, v); gl.attachShader(pr, f); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = {}; for (const n of ['uRes', 'uTime', 'uCam', 'uPPM', 'uAnchor', 'uScale', 'uMoonX', 'uMoonY', 'uMoonA']) U[n] = gl.getUniformLocation(pr, n);
  let scale = 1;
  return {
    resize(w, h) { scale = Math.min(1, (devicePixelRatio || 1) * .6); canvas.width = Math.round(w * scale); canvas.height = Math.round(h * scale); gl.viewport(0, 0, canvas.width, canvas.height); },
    draw(o) {
      gl.uniform2f(U.uRes, canvas.width, canvas.height); gl.uniform1f(U.uScale, scale);
      gl.uniform1f(U.uTime, o.t); gl.uniform1f(U.uCam, o.cam); gl.uniform1f(U.uPPM, o.ppm); gl.uniform1f(U.uAnchor, o.anchor);
      gl.uniform1f(U.uMoonX, o.moonX); gl.uniform1f(U.uMoonY, o.moonY); gl.uniform1f(U.uMoonA, o.moonA);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  };
}
