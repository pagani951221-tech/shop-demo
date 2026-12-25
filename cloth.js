// 曬衣繩：每條手帕都是即時運算的布（質點＋距離限制），用 WebGL2 畫出來
// 用法：const line=ClothLine(canvas,items,{peg,leaf,start,onFrame}); items:[{time,tex,wall,paint,sun,sunC,skyC}]；瀏覽器不支援時回傳 null
(()=>{'use strict';
const N=34,G=N+2,M=100,PIN=.44,HOLD=.408,WZ=.34; // PIN：夾在布的哪裡；HOLD：夾子之間故意近一點，布才會垂；WZ：牆離布多遠
const lerp=(a,b,t)=>a+(b-a)*t,mix3=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)],clamp=(x,a,b)=>x<a?a:x>b?b:x;
const norm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const mul=(a,b)=>{const o=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++)o[j*4+i]=a[i]*b[j*4]+a[4+i]*b[j*4+1]+a[8+i]*b[j*4+2]+a[12+i]*b[j*4+3];return o};
const persp=(f,a,n,r)=>{const t=1/Math.tan(f/2);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(r+n)/(n-r),-1,0,0,2*r*n/(n-r),0])};
const view=(e,c,u)=>{const z=norm([e[0]-c[0],e[1]-c[1],e[2]-c[2]]),x=norm(cross(u,z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1])};

class Sim{
  constructor(x,seed=0){this.seed=seed;const n=N*N;this.p=new Float32Array(n*3);this.q=new Float32Array(n*3);this.v=new Float32Array(n*3);this.n=new Float32Array(n*3);this.ao=new Float32Array(n);this.out=new Float32Array(G*G*4);this.grab=null;this.place(x)}
  place(x){this.x=x;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=(j*N+i)*3,u=i/(N-1),v=j/(N-1);this.p[k]=x+u-.5;this.p[k+1]=-v;this.p[k+2]=.05*Math.sin(u*9+x)*v}this.v.fill(0)}
  shift(d){for(let k=0;k<this.p.length;k+=3)this.p[k]+=d;this.x+=d}
  normals(){const {p,n}=this;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=(j*N+i)*3,a=(j*N+Math.min(N-1,i+1))*3,b=(j*N+Math.max(0,i-1))*3,c=(Math.max(0,j-1)*N+i)*3,d=(Math.min(N-1,j+1)*N+i)*3,ux=p[a]-p[b],uy=p[a+1]-p[b+1],uz=p[a+2]-p[b+2],vx=p[c]-p[d],vy=p[c+1]-p[d+1],vz=p[c+2]-p[d+2];let x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;const l=Math.sqrt(x*x+y*y+z*z)||1;n[k]=x/l;n[k+1]=y/l;n[k+2]=z/l}}
  step(dt,t,pinx,piny,W){const {p,q,v,n}=this,S=8,s=dt/S,h=1/(N-1),pins=[[Math.round((.5-PIN)*(N-1)),-HOLD],[Math.round((.5+PIN)*(N-1)),HOLD]];this.normals();
    const D=Math.exp(-W.damp*s),g=W.g*s,o=this.o,X0=this.pinx??pinx,Y0=this.piny??piny;
    // 風：整條繩子共用同一陣風，越下面吹得越開
    const F=this.f||=new Float32Array(N*N*3);
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=(j*N+i)*3,x=p[k],y=p[k+1],z=p[k+2];
      const gust=.55+.45*Math.sin(t*.7+x*.9)+.3*Math.sin(t*1.73-x*1.7+1.3),wz=W.wind*(gust+.55*Math.sin(x*4.1-t*3.1+y*2.3)+.4*Math.sin(y*6.3+t*4.3+x*2.2)),wx=W.wind*(.35*gust+.35*Math.sin(t*1.1+y*3))+W.push,wy=W.wind*.18*Math.sin(t*2.1+x*5);
      let rx=wx-v[k],ry=wy-v[k+1],rz=wz-v[k+2];const P=W.ptr;if(P){const dx=x-P.x,dy=y-P.y,e=Math.exp(-(dx*dx+dy*dy)*26);rx+=P.vx*e*2.2;ry+=P.vy*e*2.2;rz-=P.f*e}
      const d=(rx*n[k]+ry*n[k+1]+rz*n[k+2])*W.drag*s;const u=i/(N-1),e=j/(N-1);F[k]=n[k]*d;F[k+1]=n[k+1]*d;F[k+2]=n[k+2]*d+W.fold*s*(Math.sin(u*(11+this.seed%3*1.7)+this.seed*1.9+e*1.1)*(.35+.65*e)+.55*Math.sin(u*5.1-e*2.6+this.seed*2.7)*e)}
    const e=(a,b,r,w)=>{const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2],l=Math.sqrt(x*x+y*y+z*z)||1e-6,c=w*.5*(l-r)/l;p[a]+=x*c;p[a+1]+=y*c;p[a+2]+=z*c;p[b]-=x*c;p[b+1]-=y*c;p[b+2]-=z*c};
    for(let S1=1;S1<=S;S1++){const px=lerp(X0,pinx,S1/S),py=lerp(Y0,piny,S1/S);
      for(let k=0;k<N*N*3;k+=3){q[k]=p[k];q[k+1]=p[k+1];q[k+2]=p[k+2];v[k]=(v[k]+F[k])*D;v[k+1]=(v[k+1]+F[k+1]-g)*D;v[k+2]=(v[k+2]+F[k+2])*D;p[k]+=v[k]*s;p[k+1]+=v[k+1]*s;p[k+2]+=v[k+2]*s}
      const G0=this.grab;if(G0)for(const [k,w,dx,dy] of G0.set){p[k]+=(G0.x+dx-p[k])*w;p[k+1]+=(G0.y+dy-p[k+1])*w;p[k+2]+=(.16-p[k+2])*w*.5}
      for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=(j*N+i)*3;if(i<N-1)e(k,k+3,h,1);if(j<N-1)e(k,k+N*3,h,1)}
      for(let j=0;j<N-1;j++)for(let i=0;i<N-1;i++){const k=(j*N+i)*3;e(k,k+N*3+3,h*1.4142,.3);e(k+3,k+N*3,h*1.4142,.3)}
      for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=(j*N+i)*3;if(i<N-2)e(k,k+6,2*h,.07);if(j<N-2)e(k,k+N*6,2*h,.07)}
      for(const [i,x] of pins)for(let a=-1;a<=1;a++){const k=(i+a)*3;p[k]=px+x+a*h*.96;p[k+1]=py;p[k+2]=0;}
      // 不讓布被拉長：離夾子的距離不能超過原本的長度
      for(const [i,x] of pins)for(let j=0;j<N;j++)for(let c=0;c<N;c++){const k=(j*N+c)*3,R=Math.hypot((c-i)*h,j*h)*1.015+1e-4,dx=p[k]-px-x,dy=p[k+1]-py,dz=p[k+2],l=Math.sqrt(dx*dx+dy*dy+dz*dz);if(l>R){const r=R/l;p[k]=px+x+dx*r;p[k+1]=py+dy*r;p[k+2]=dz*r}}
      for(let k=0;k<N*N*3;k++){v[k]=(p[k]-q[k])/s}}
    for(let k=0;k<v.length;k++)v[k]=clamp(v[k],-14,14);
    this.pinx=pinx;this.piny=piny;this.x=pinx}
  // 皺褶凹進去的地方暗一點，外面再補一圈給曲面用
  pack(){const {p,out,ao}=this;const R=3;for(let j=0;j<N;j++)for(let i=0;i<N;i++){let s=0,c=0;for(const [a,b] of [[R,0],[-R,0],[0,R],[0,-R],[R,R],[-R,-R],[R,-R],[-R,R]]){const I=i+a,J=j+b;if(I<0||J<0||I>=N||J>=N)continue;s+=p[(J*N+I)*3+2];c++}ao[j*N+i]=p[(j*N+i)*3+2]-s/c}
    const at=(i,j,d)=>d<3?p[(j*N+i)*3+d]:ao[j*N+i];
    for(let J=0;J<G;J++)for(let I=0;I<G;I++){const i=clamp(I-1,0,N-1),j=clamp(J-1,0,N-1),o=(J*G+I)*4;for(let d=0;d<4;d++){let r=at(i,j,d);if(d<3){if(I===0)r+=at(0,j,d)-at(1,j,d);if(I===G-1)r+=at(N-1,j,d)-at(N-2,j,d);if(J===0)r+=at(i,0,d)-at(i,1,d);if(J===G-1)r+=at(i,N-1,d)-at(i,N-2,d)}out[o+d]=r}}
    return out}
}
const HEAD=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DShadow;`;
const SURF=`uniform sampler2D P;uniform mat4 VP;uniform float K;uniform vec4 FT;
vec4 B(float t){float a=1.-t;return vec4(a*a*a,3.*t*t*t-6.*t*t+4.,-3.*t*t*t+3.*t*t+3.*t+1.,t*t*t)/6.;}
vec4 D(float t){float a=1.-t;return vec4(-a*a,3.*t*t-4.*t,-3.*t*t+2.*t+1.,t*t)*.5;}
void sim(vec2 a,out vec4 p,out vec3 u,out vec3 v){vec2 g=a*${(N-1).toFixed(1)};ivec2 c=ivec2(min(floor(g),vec2(${(N-2).toFixed(1)})));vec2 t=g-vec2(c);vec4 bx=B(t.x),by=B(t.y),dx=D(t.x),dy=D(t.y);p=vec4(0);u=v=vec3(0);
 for(int j=0;j<4;j++)for(int i=0;i<4;i++){vec4 q=texelFetch(P,c+ivec2(i,j),0);p+=q*bx[i]*by[j];u+=q.xyz*dx[i]*by[j];v+=q.xyz*bx[i]*dy[j];}}
// 摺起來：先左右對摺，再上下對摺
vec3 half_(vec3 p,float k,float r){if(p.x<=0.||k<=0.)return p;float th=3.14159*k,arc=r*th;if(p.x<arc){float a=p.x/r;return vec3(r*sin(a),p.y,p.z*cos(a)+r-r*cos(a));}float l=p.x-arc,zz=p.z;return vec3(r*sin(th)+l*cos(th)-zz*sin(th),p.y,r-r*cos(th)+l*sin(th)+zz*cos(th));}
vec3 fold(vec2 a){vec3 p=vec3(a.x-.5,.5-a.y,0.);float k1=smoothstep(.16,.5,K),k2=smoothstep(.46,.82,K);p.x=-p.x;p=half_(p,k1,.012);p.x=-p.x;p.x-=.0;vec3 q=vec3(p.y,p.x,p.z);q=half_(q,k2,.026);p=vec3(q.y,q.x,q.z);
 p.x-=.25*k1;p.y+=.25*k2;float ry=.5*sin(3.14159*smoothstep(.1,.9,K)),c=cos(ry),s=sin(ry);p=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c);return p*FT.w+FT.xyz;}`;
const LIGHT=`uniform sampler2DShadow S;uniform sampler2D LF;uniform mat4 LP;uniform vec3 L,sunC,skyC,gndC;uniform float T0,X0,gap;
float ign(){vec3 p=fract(gl_FragCoord.xyx*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z)*6.2831;}
float tap(vec3 c,float r,int i,int n,float px){float a=float(i)*2.39996+r,d=sqrt((float(i)+.5)/float(n))*px;return textureLod(S,vec3(c.xy+vec2(cos(a),sin(a))*d,c.z),0.);}
float sh(vec3 w,float px,int n){vec4 q=LP*vec4(w,1.);vec3 c=q.xyz*.5+.5;if(any(lessThan(c,vec3(0)))||any(greaterThan(c,vec3(1))))return 1.;c.z-=.002;float r=ign()*.16,s=0.;
 // 先看最外圈 5 點：全亮或全暗就不用再算，影子邊緣才取滿。分兩段寫，迴圈裡提早 return 有的瀏覽器編譯不過
 for(int i=n-5;i<n;i++)s+=tap(c,r,i,n,px);
 if(s>0.&&s<5.){for(int i=0;i<n-5;i++)s+=tap(c,r,i,n,px);return s/float(n);}return s*.2;}
float leaf(vec3 w){vec2 p=w.xy-L.xy/L.z*(w.z+${WZ})+L.xy*.2;float X=p.x+X0,k=floor(X/gap+.5),x=(X-k*gap)*(mod(k,2.)<.5?1.:-1.);vec2 u=vec2(x,p.y)*.5+vec2(.5,.62);
 u+=vec2(sin(T0*.9+p.y*2.1+k),cos(T0*.7+p.x*2.7))*.006+vec2(sin(T0*2.3+p.y*7.),cos(T0*1.9+p.x*8.))*.0022;return 1.-textureLod(LF,vec2(u.x,1.-u.y),1.2).r*.62;}
vec3 tone(vec3 c){float x=min(c.r,min(c.g,c.b)),o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p>.76){float q=1.-.0576/(p-.52);c*=q/p;c=mix(c,vec3(q),1.-1./(.15*(p-q)+1.));}return mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));}`;
const VS=HEAD+`in vec2 a;out vec2 uv;out vec3 wp,nr;out float ao;`+SURF+`void main(){vec4 p;vec3 u,v;sim(a,p,u,v);vec3 n=cross(v,u);if(K>0.){float e=.004;vec3 f=fold(a),fu=fold(a+vec2(e,0))-f,fv=fold(a+vec2(0,e))-f;float m=smoothstep(0.,.24,K);p.xyz=mix(p.xyz,f,m);n=normalize(mix(normalize(n),normalize(cross(fv,fu)),m));p.w*=1.-m;}uv=a;wp=p.xyz;nr=n;ao=p.w;gl_Position=VP*vec4(p.xyz,1);}`;
const FS=HEAD+`in vec2 uv;in vec3 wp,nr;in float ao;out vec4 O;uniform sampler2D T,T2,W;uniform vec3 eye,wallC;uniform float wipe,op,px;`+LIGHT+`
void main(){vec3 V=normalize(eye-wp),n=normalize(nr);if(dot(n,V)<0.)n=-n;
 vec3 w=texture(W,uv*2.3).rgb-.5,w2=texture(W,uv*vec2(9.,7.)).rgb-.5,w3=texture(W,uv*52.).rgb-.5;vec3 tx=normalize(cross(vec3(0,1,0),n)),ty=cross(n,tx);vec2 b=w.xy*.40+w2.xy*.2+w3.xy*.1;vec2 cr=uv-.5;b+=vec2(1,0)*exp(-abs(cr.x+w.x*.006)*95.)*sign(cr.x)*.30+vec2(0,1)*exp(-abs(cr.y+w.y*.006)*95.)*sign(cr.y)*.30+vec2(0,1)*exp(-abs(abs(cr.y)-.25)*110.)*sign(abs(cr.y)-.25)*.14;n=normalize(n+tx*b.x+ty*b.y);
 vec3 al=texture(T,uv).rgb;if(wipe>0.){float e=smoothstep(-.12,.12,wipe*1.5-.25-(uv.x*.7+uv.y*.5)+w.x*.12);al=mix(al,texture(T2,uv).rgb,e);}
 al*=1.+w3.z*.12;float nl=dot(n,L),s=sh(wp+n*.008*sign(nl),px,16)*leaf(wp),occ=clamp(1.+ao*13.,.3,1.2);
 vec3 c=al*sunC*max(nl,0.)*s+al*sunC*max(-nl,0.)*s*mix(vec3(.5),al,.6)*.6;
 c+=al*mix(gndC,skyC,n.y*.5+.5)*occ+al*wallC*sunC*.10*(1.-.5*s);
 float fr=pow(1.-max(dot(n,V),0.),4.);c+=(skyC*.5+sunC*s*.2)*fr*.22*(al*.7+.3);
 O=vec4(tone(c),1)*op;}`;
// 牆：灰泥＋漆上去的時間；布、繩子、夾子和葉子的影子都落在上面
const ROPE=`float ropeS(vec3 w){vec2 q=w.xy-L.xy/L.z*w.z;float u=(q.x+X0)/gap,f=abs(u-floor(u+.5))*gap,y=f>${HOLD}?-.035*sin((f-${HOLD})/(gap*.5-${HOLD})*1.5708):-.006*cos(f/${HOLD}*1.5708);return 1.-.8*(1.-smoothstep(.003,.017,abs(q.y-y)));}`;
const VW=HEAD+`in vec2 a;out vec2 w;uniform mat4 VP;uniform vec4 R;void main(){w=mix(R.xy,R.zw,a);gl_Position=VP*vec4(w,-${WZ.toFixed(2)},1);}`;
const FW=HEAD+`in vec2 w;out vec4 O;uniform sampler2D W,NUM;uniform vec3 wall[8],paint[8];uniform vec4 dig[8],slot[5];uniform float px,count;`+LIGHT+ROPE+`
void main(){vec2 g=vec2(w.x+X0,w.y);vec3 a=texture(W,g*.37).rgb-.5,b=texture(W,g*1.9).rgb-.5,c=texture(W,g*7.3).rgb-.5,d=texture(W,g*vec2(2.,17.)).rgb-.5;
 float fi=clamp(floor((g.x+b.x*.006+c.x*.003)/gap+.5),0.,count-1.);int i=int(fi);vec3 al=wall[i];vec2 l=vec2(g.x-fi*gap,g.y)+b.xy*.004+c.xy*.0025,gx=dFdx(w),gy=dFdy(w);vec4 m=vec4(0);
 for(int k=0;k<5;k++){vec4 r=slot[k];if(r.z<=0.)continue;vec2 q=(l-r.xy)/r.zw+.5;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)continue;float n=k<4?dig[i][k]:10.;vec2 f=vec2(.25,1./3.),t=(vec2(mod(n,4.),floor(n/4.))+vec2(q.x,1.-q.y))*f;m=max(m,textureGrad(NUM,t,gx/r.zw*f,gy/r.zw*f*vec2(1,-1)));}
 if(m.a>.002)al=mix(al,paint[i]*(m.r/m.a),m.a*clamp(1.-max(0.,b.x*1.3+b.z*.7-.26)*2.2,0.,1.));
 al*=1.+a.x*.09+b.x*.05+b.z*.05+c.z*.05;vec3 n=normalize(vec3(a.xy*.12+b.xy*.16+vec2(b.z,c.z)*.13+d.xy*vec2(.02,.07),1.));
 vec3 wp=vec3(w,-${WZ.toFixed(2)});float s=sh(wp,px,22)*leaf(wp)*ropeS(wp);
 vec3 o=al*sunC*max(dot(n,L),0.)*s+al*skyC*(1.+a.x*.1)+al*al*sunC*.10*s;O=vec4(tone(o),1);}`;
const VD=HEAD+`in vec2 a;`+SURF+`void main(){vec4 p;vec3 u,v;sim(a,p,u,v);if(K>0.)p.xyz=mix(p.xyz,fold(a),smoothstep(0.,.24,K));gl_Position=VP*vec4(p.xyz,1);}`,FD=HEAD+`void main(){}`;
const VR=HEAD+`in vec4 a;out vec2 t;uniform mat4 VP;void main(){t=a.zw;gl_Position=VP*vec4(a.xy,-.004,1);}`;
const FR=HEAD+`in vec2 t;out vec4 O;uniform vec3 sunC,skyC,L;void main(){float y=t.y*2.-1.;float z=sqrt(max(0.,1.-y*y)),k=abs(fract(t.x*30.+y*.55)-.5)*2.;float d=.4+.6*smoothstep(.0,.5,k);vec3 n=normalize(vec3((k-.5)*.7,y,z));vec3 al=vec3(.80,.72,.58)*d,c=al*(sunC*max(dot(n,L)*.85+.15,0.)+skyC*(.7+.3*y));O=vec4(pow(c/(1.+c*.25),vec3(1./2.2)),1)*smoothstep(1.,.75,abs(y));}`;
const VQ=HEAD+`in vec2 a;out vec2 t;uniform mat4 VP;uniform vec4 R;uniform float rot;void main(){t=vec2(a.x,1.-a.y);vec2 q=(a-vec2(.5,.5))*R.zw;float c=cos(rot),s=sin(rot);gl_Position=VP*vec4(R.xy+vec2(q.x*c-q.y*s,q.x*s+q.y*c),.03,1);}`;
const FQ=HEAD+`in vec2 t;out vec4 O;uniform sampler2D T;uniform vec3 tint;void main(){vec4 c=texture(T,t);O=vec4(c.rgb*tint,c.a);}`;
const VX=HEAD+`in vec4 a;uniform mat4 VP;uniform vec4 R;void main(){gl_Position=VP*vec4(R.xy+(a.xy-.5)*R.zw,.012,1);}`;

// 摺出來的數字：一條 58 寬的布帶，遇到轉角就對摺
const HW=29,DG={0:[[1,[29,29],[141,29],[141,271],[29,271]]],1:[[0,[40,29],[99,29],[99,300]]],2:[[0,[0,29],[141,29],[141,150],[29,150],[29,271],[170,271]]],3:[[0,[0,29],[141,29],[141,271],[0,271]],[0,[38,150],[141,150]]],4:[[0,[29,0],[29,190],[170,190]],[0,[124,96],[124,300]]],5:[[0,[170,29],[29,29],[29,150],[141,150],[141,271],[0,271]]],6:[[0,[150,29],[29,29],[29,271],[141,271],[141,150],[29,150]]],7:[[0,[0,29],[141,29],[141,300]]],8:[[1,[29,29],[141,29],[141,271],[29,271]],[0,[29,150],[141,150]]],9:[[0,[20,271],[141,271],[141,29],[29,29],[29,150],[141,150]]],日:[[1,[29,29],[231,29],[231,271],[29,271]],[0,[29,150],[231,150]]]},
 // 沒有轉角、但布帶從另一條下面穿出來的地方：[起點, 方向]
 DX={3:[[112,150,-1,0]],4:[[95,190,-1,0],[153,190,1,0]],6:[[58,150,1,0]],8:[[58,150,1,0],[112,150,-1,0]],9:[[112,150,-1,0]],日:[[58,150,1,0],[202,150,-1,0]]};
const folds=n=>{const P=[],S=(DX[n]||[]).map(q=>[...q]);for(const [c,...q] of DG[n]){const m=q.length,dir=(a,b)=>[Math.sign(b[0]-a[0]),Math.sign(b[1]-a[1])],cut=(p,a,b)=>[-1,1].map(k=>[p[0]+k*(a[0]+b[0])*HW,p[1]+k*(a[1]+b[1])*HW]);
  for(let i=0;i<(c?m:m-1);i++){const A=q[i],B=q[(i+1)%m],d=dir(A,B),o=[-d[1],d[0]],pr=c||i?dir(q[(i-1+m)%m],A):null,nx=c||i<m-2?dir(B,q[(i+2)%m]):null,flat=p=>[-1,1].map(k=>[p[0]+k*o[0]*HW,p[1]+k*o[1]*HW]),by=e=>e.sort((x,y)=>x[0]*o[0]+x[1]*o[1]-y[0]*o[0]-y[1]*o[1]);
    const e0=by(pr?cut(A,pr,d):flat(A)),e1=by(nx?cut(B,d,nx):flat(B));P.push([e0[0],e1[0],e1[1],e0[1]]);if(pr)S.push([A[0]+d[0]*HW,A[1]+d[1]*HW,...d])}}return{P,S}};
// 網頁上的小數字也用同一套（SVG）
let gid=0;const digits=(txt,cls='')=>{let x=0,g='';for(const ch of txt){if(ch===':'){g+=`<path d="M${x+6} 78h44v44h-44zM${x+6} 178h44v44h-44z"/>`;x+=84;continue}const {P,S}=folds(ch);g+=`<g transform="translate(${x-(ch==='1'?26:0)})"><path d="${P.map(p=>'M'+p.map(q=>q.join(' ')).join('L')+'Z').join('')}"/>`+S.map(([a,b,dx,dy])=>{const id='g'+gid++,X=dx<0?a-46:dx?a:a-HW,Y=dy<0?b-46:dy?b:b-HW;return`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${a}" y1="${b}" x2="${a+dx*46}" y2="${b+dy*46}"><stop stop-opacity=".34"/><stop offset="1" stop-opacity="0"/></linearGradient><rect x="${X}" y="${Y}" width="${dx?46:58}" height="${dy?46:58}" fill="url(#${id})"/>`}).join('')+'</g>';x+=ch==='1'?128:ch==='日'?286:196}
  return`<svg class="${cls}" viewBox="0 0 ${x-26} 300" fill="currentColor" aria-hidden="true">${g}</svg>`};
window.digits=digits;

window.ClothLine=(cv,items,cb={})=>{
  const gl=cv.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'});if(!gl)return null;
  const prog=(v,f)=>{const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)&&!gl.isContextLost())throw Error(gl.getShaderInfoLog(o));gl.attachShader(p,o)}gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const q=gl.getActiveUniform(p,i).name;u[q.replace('[0]','')]=gl.getUniformLocation(p,q)}return{p,u}};
  let main,depth,dquad,wall,rope,quad;try{main=prog(VS,FS);depth=prog(VD,FD);dquad=prog(VX,FD);wall=prog(VW,FW);rope=prog(VR,FR);quad=prog(VQ,FQ)}catch(e){console.warn(e.message);return null}
  const buf=(d,t=gl.ARRAY_BUFFER,u=gl.STATIC_DRAW)=>{const b=gl.createBuffer();gl.bindBuffer(t,b);gl.bufferData(t,d,u);return b};
  const vg=new Float32Array(M*M*2),ix=new Uint16Array((M-1)*(M-1)*6);for(let j=0,k=0;j<M;j++)for(let i=0;i<M;i++){vg[k++]=i/(M-1);vg[k++]=j/(M-1)}for(let j=0,k=0;j<M-1;j++)for(let i=0;i<M-1;i++){const a=j*M+i;ix.set([a,a+M,a+1,a+1,a+M,a+M+1],k);k+=6}
  const vao=f=>{const v=gl.createVertexArray();gl.bindVertexArray(v);f();gl.bindVertexArray(null);return v},att=n=>{gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,n,gl.FLOAT,false,0,0)};
  const vCloth=vao(()=>{buf(vg);att(2);buf(ix,gl.ELEMENT_ARRAY_BUFFER)}),vQuad=vao(()=>{buf(new Float32Array([0,0,1,0,0,1,1,1]));att(2)});
  const RN=160,rb=new Float32Array(RN*8);let rbuf;const vRope=vao(()=>{rbuf=buf(rb,gl.ARRAY_BUFFER,gl.DYNAMIC_DRAW);att(4)});
  const tex=set=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);set();return t},par=(...a)=>{for(let i=0;i<a.length;i+=2)gl.texParameteri(gl.TEXTURE_2D,a[i],a[i+1])},CL=[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],MIP=[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR];
  const SM=640,smap=tex(()=>{gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,SM,SM);par(gl.TEXTURE_MIN_FILTER,gl.LINEAR,gl.TEXTURE_MAG_FILTER,gl.LINEAR,...CL,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL)}),fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,smap,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  // 棉布的細皺紋和灰泥牆的凹凸：同一張隨機圖，重複貼
  let sd=7;const rnd=()=>{sd=sd+0x6D2B79F5|0;let t=Math.imul(sd^sd>>>15,1|sd);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const wtex=tex(()=>{const n=256,a=new Float32Array(n*n*3);for(let c=0;c<3;c++)for(let o=c<2?3:24;o<=96;o*=2){const r=new Float32Array(o*o).map(()=>rnd()-.5);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const fx=x/n*o,fy=y/n*o,i=fx|0,j=fy|0,u=fx-i,v=fy-j,s=u*u*(3-2*u),t=v*v*(3-2*v),q=(I,J)=>r[(J%o)*o+I%o];a[(y*n+x)*3+c]+=lerp(lerp(q(i,j),q(i+1,j),s),lerp(q(i,j+1),q(i+1,j+1),s),t)*(c<2?1.9/Math.sqrt(o):.62)}}
    gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB8,n,n,0,gl.RGB,gl.UNSIGNED_BYTE,new Uint8Array(a.map(x=>clamp(x*127+128,0,255))));gl.generateMipmap(gl.TEXTURE_2D);par(...MIP)});
  const an=gl.getExtension('EXT_texture_filter_anisotropic'),up=(src,fmt,pre)=>tex(()=>{gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,pre);gl.texImage2D(gl.TEXTURE_2D,0,fmt,gl.RGBA,gl.UNSIGNED_BYTE,src);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.generateMipmap(gl.TEXTURE_2D);par(...MIP,...CL);if(an)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,8)});
  const num=(()=>{const c=document.createElement('canvas'),g=c.getContext('2d');c.width=1024;c.height=1152;for(let n=0;n<11;n++){g.setTransform(1.2,0,0,1.2,(n%4)*256+26-(n===1?15:0),Math.floor(n/4)*384+12);g.fillStyle='#fff';if(n===10){g.fillRect(58,78,54,54);g.fillRect(58,176,54,54);continue}const {P,S}=folds(n);for(const p of P){g.beginPath();p.forEach(q=>g.lineTo(...q));g.closePath();g.fill();g.lineWidth=.8;g.strokeStyle='#fff';g.stroke()}
      for(const [a,b,dx,dy] of S){const q=g.createLinearGradient(a,b,a+dx*50,b+dy*50);q.addColorStop(0,'rgba(0,0,0,.36)');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(dx<0?a-50:dx?a:a-HW,dy<0?b-50:dy?b:b-HW,dx?50:58,dy?50:58)}}return up(c,gl.RGBA8,true)})();
  const cache=new Map(),load=(src,srgb=true)=>{if(cache.has(src))return cache.get(src);const o={t:null,ok:false};cache.set(src,o);const im=new Image();im.decoding='async';o.p=new Promise(res=>{im.onload=()=>im.decode().catch(()=>0).then(()=>{o.t=up(im,srgb?gl.SRGB8_ALPHA8:gl.RGBA8,!srgb);o.ok=true;res(o)});im.onerror=()=>res(o)});im.src=src;return o};
  const peg=load(cb.peg,false),leaf=load(cb.leaf,false),none=tex(()=>gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,0])));
  const hex=h=>[1,3,5].map(i=>{const x=parseInt(h.slice(i,i+2),16)/255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}),n8=items.length;
  const walls=new Float32Array(24),paints=new Float32Array(24),digs=new Float32Array(32);items.forEach((it,i)=>{it.wall=hex(it.wall);it.paint=hex(it.paint);walls.set(it.wall,i*3);paints.set(it.paint,i*3);digs.set([...it.time.replace(':','')].map(Number),i*4);it.sun=norm(it.sun)});
  const st={s:cb.start||0,target:cb.start||0,want:0,vel:0,drag:false,t:0,W:1,H:1,zoom:1,top:100,cx:0,wide:1,gap:2,slots:new Float32Array(20),view:null,gust:0,ptr:null,fold:null,frame:0,dpr:cb.dpr||2};
  const cl=items.map((it,i)=>({i,it,sim:null,pt:null,wipe:0,next:null,cur:null}));
  const DIST=5.2,SAG=.035;let VPm,eye,Z=1,WX=1;
  const size=()=>{const r=cv.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,st.dpr);st.W=r.width||1;st.H=r.height||1;const w=Math.round(st.W*d),h=Math.round(st.H*d);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}};
  // zoom：一條布在畫面上多寬；top：繩子離畫面上緣幾 px；gap：一面牆剛好蓋滿整個畫面
  const layout=()=>{Z=st.zoom;WX=(DIST+WZ)/DIST;const f=2*Math.atan(st.H/Z/2/DIST),cy=-(st.H/2-st.top)/Z,ex=(st.W/2-st.cx)/Z;eye=[ex,cy,DIST];VPm=mul(persp(f,st.W/st.H,.5,12),view(eye,[ex,cy,0],[0,1,0]));st.gap=Math.max(1.25,(st.W/Z*WX+.02)*st.wide)};
  const toWorld=(x,y)=>[(x-st.W/2)/Z+eye[0],(st.top-y)/Z],toWall=(x,y)=>[(x-st.W/2)/Z*WX+eye[0],eye[1]+((st.top-y)/Z-eye[1])*WX];
  const ropeY=x=>{const u=(x+st.s*st.gap)/st.gap,f=Math.abs(u-Math.round(u))*st.gap;return f>HOLD?-SAG*Math.sin((f-HOLD)/(st.gap/2-HOLD)*1.5708):-.006*Math.cos(f/HOLD*1.5708)};
  const env=()=>{const s=clamp(st.s,0,n8-1),i=Math.min(n8-2,Math.floor(s)),t=s-i,e=t*t*(3-2*t),a=items[i],b=items[i+1];return{sun:norm(mix3(a.sun,b.sun,e)),sunC:mix3(a.sunC,b.sunC,e),skyC:mix3(a.skyC,b.skyC,e),wallC:mix3(a.wall,b.wall,e)}};
  const vis=()=>{const half=st.W/Z/2+.62;return cl.filter(c=>Math.abs((c.i-st.s)*st.gap-eye[0])<half)};
  const make=(c,x)=>{const o=cl.find(q=>q.sim&&!q.sim.grab);c.sim=new Sim(x,c.i);c.pt=tex(()=>{gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA32F,G,G);par(gl.TEXTURE_MIN_FILTER,gl.NEAREST,gl.TEXTURE_MAG_FILTER,gl.NEAREST)});return o};
  const ez=t=>1-(1-t)**4,put=(v,e)=>{for(const k of ['zoom','top','cx','wide'])st[k]=lerp(v.a[k],v.b[k],e);for(let i=0;i<20;i++)st.slots[i]=lerp(v.a.slots[i],v.b.slots[i],e);layout()};
  const tick=dt=>{st.t+=dt;if(st.view){const v=st.view;v.t=Math.min(1,v.t+dt/v.d);put(v,ez(v.t));if(v.t===1)st.view=null}
    for(let i=0;i<n8*3;i++){walls[i]+=(items[i/3|0].wall[i%3]-walls[i])*dt*6;paints[i]+=(items[i/3|0].paint[i%3]-paints[i])*dt*6}
    const last=st.s,GAP=st.gap;if(st.drag)st.s+=(st.want-st.s)*(1-Math.exp(-dt*13));else{const k=st.target-st.s;st.vel+=(k*46-st.vel*12)*dt;st.s+=st.vel*dt;if(Math.abs(k)<.0004&&Math.abs(st.vel)<.004){st.s=st.target;st.vel=0;if(!st.done){st.done=true;cb.onSettle&&cb.onSettle(st.target)}}else st.done=false}
    st.gust*=Math.exp(-dt*1.5);if(st.ptr)st.ptr.f*=Math.exp(-dt*5);
    const W={g:9.5,damp:.7,drag:13,wind:.12+st.gust,fold:3.4,push:-clamp((st.s-last)/dt*GAP*.12,-1.2,1.2),ptr:st.ptr};
    for(const c of vis()){const x=(c.i-st.s)*GAP;c.cur||=load(c.it.tex);if(!c.sim){
        // 新的布直接接手旁邊那條已經垂好的形狀；一條都沒有才從頭算
        const o=make(c,x);if(o){c.sim.p.set(o.sim.p);for(let k=0;k<c.sim.p.length;k+=3)c.sim.p[k]+=x-o.sim.x}else for(let k=0;k<70;k++)c.sim.step(1/60,st.t+k/60,x,0,{...W,wind:.1,push:0,ptr:null})}
      else if(Math.abs(c.sim.x-x)>.6){c.sim.shift(x-c.sim.x);c.sim.pinx=x}
      c.sim.step(dt,st.t,x,0,W);if(c.next&&c.next.ok){c.wipe+=dt/.9;if(c.wipe>=1){c.cur=c.next;c.next=null;c.wipe=0}}}
    if(st.fold){const f=st.fold;f.k+=dt/f.d;if(f.k>=1){st.fold=null;drop(cl[f.i]);st.gust=Math.max(st.gust,.25);f.done&&f.done()}}};
  const bind=(u,t,x)=>{gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,x);return u};
  const draw=()=>{const E=env(),L=E.sun,GAP=st.gap,V=vis().filter(c=>c.sim&&c.cur&&c.cur.ok),X0=st.s*GAP,X=c=>(c.i-st.s)*GAP;
    for(const c of V){bind(0,0,c.pt);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,G,G,gl.RGBA,gl.FLOAT,c.sim.pack())}
    const xs=V.map(X),x0=Math.min(...xs,0),x1=Math.max(...xs,0),cx=(x0+x1)/2,R=(x1-x0)/2+.8,LP=mul(new Float32Array([1/R,0,0,0,0,1/.85,0,0,0,0,-1/2.4,0,0,0,-3/2.4,1]),view([cx+L[0]*3,-.45+L[1]*3,L[2]*3],[cx,-.45,0],[0,1,0]));
    const fu=(p,c)=>{gl.uniform1i(p.u.P,bind(0,0,c.pt));const f=st.fold&&st.fold.i===c.i?st.fold:null;gl.uniform1f(p.u.K,f?Math.min(f.k,.999):0);if(f){const e=clamp((f.k-.74)/.26,0,1),q=e*e*(3-2*e);gl.uniform4f(p.u.FT,lerp(X(c),f.to[0],q),lerp(-.5,f.to[1],q)+Math.sin(q*3.14)*.1,.3,lerp(1,.16,q))}else gl.uniform4f(p.u.FT,0,0,0,1)};
    const light=p=>{gl.uniformMatrix4fv(p.u.LP,false,LP);gl.uniform3fv(p.u.L,L);gl.uniform3fv(p.u.sunC,E.sunC);gl.uniform3fv(p.u.skyC,E.skyC);p.u.gndC&&gl.uniform3fv(p.u.gndC,E.skyC.map((x,i)=>x*.55+E.wallC[i]*E.sunC[i]*.22));gl.uniform1f(p.u.T0,st.t);gl.uniform1f(p.u.X0,X0);gl.uniform1f(p.u.gap,GAP);gl.uniform1i(p.u.S,bind(4,0,smap));gl.uniform1i(p.u.LF,bind(5,0,leaf.ok?leaf.t:none));gl.uniform1i(p.u.W,bind(3,0,wtex))};
    const pegs=(p,f)=>{gl.bindVertexArray(vQuad);for(const c of V)for(const q of [-HOLD,HOLD]){f(X(c)+q,q);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}};
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,SM,SM);gl.depthMask(true);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.useProgram(depth.p);gl.uniformMatrix4fv(depth.u.VP,false,LP);gl.bindVertexArray(vCloth);for(const c of V){fu(depth,c);gl.drawElements(gl.TRIANGLES,ix.length,gl.UNSIGNED_SHORT,0)}
    gl.useProgram(dquad.p);gl.uniformMatrix4fv(dquad.u.VP,false,LP);pegs(dquad,x=>gl.uniform4f(dquad.u.R,x,.045,.026,.17));
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,cv.width,cv.height);gl.clear(gl.DEPTH_BUFFER_BIT);gl.disable(gl.DEPTH_TEST);
    gl.useProgram(wall.p);light(wall);gl.uniformMatrix4fv(wall.u.VP,false,VPm);const [xa,wy]=toWall(-4,-4),[xb,wb]=toWall(st.W+4,st.H+4);gl.uniform4f(wall.u.R,xa,wb,xb,wy);gl.uniform3fv(wall.u.wall,walls);gl.uniform3fv(wall.u.paint,paints);gl.uniform4fv(wall.u.dig,digs);gl.uniform4fv(wall.u.slot,st.slots);gl.uniform1f(wall.u.count,n8);gl.uniform1f(wall.u.px,.021/R);gl.uniform1i(wall.u.NUM,bind(1,0,num));gl.bindVertexArray(vQuad);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    {const r=.0078,a=st.W/Z/2+.05;for(let i=0;i<RN;i++){const x=eye[0]+lerp(-a,a,i/(RN-1)),y=ropeY(x);rb.set([x,y+r,x+X0,1,x,y-r,x+X0,0],i*8)}gl.useProgram(rope.p);gl.uniformMatrix4fv(rope.u.VP,false,VPm);gl.uniform3fv(rope.u.sunC,E.sunC);gl.uniform3fv(rope.u.skyC,E.skyC);gl.uniform3fv(rope.u.L,L);gl.bindVertexArray(vRope);gl.bindBuffer(gl.ARRAY_BUFFER,rbuf);gl.bufferSubData(gl.ARRAY_BUFFER,0,rb);gl.drawArrays(gl.TRIANGLE_STRIP,0,RN*2)}
    gl.enable(gl.DEPTH_TEST);const p=main;gl.useProgram(p.p);light(p);gl.uniformMatrix4fv(p.u.VP,false,VPm);gl.uniform3fv(p.u.eye,eye);gl.uniform3fv(p.u.wallC,E.wallC);gl.uniform1f(p.u.px,.0085/R);gl.uniform1i(p.u.T,1);gl.uniform1i(p.u.T2,2);gl.bindVertexArray(vCloth);
    for(const c of V){const nx=c.next&&c.next.ok?c.next:null;bind(1,0,c.cur.t);bind(2,0,(nx||c.cur).t);gl.uniform1f(p.u.wipe,nx?Math.max(c.wipe,.001):0);const f=st.fold&&st.fold.i===c.i?st.fold.k:0;gl.uniform1f(p.u.op,f>.94?(1-f)/.06:1);fu(p,c);gl.drawElements(gl.TRIANGLES,ix.length,gl.UNSIGNED_SHORT,0)}
    if(peg.ok){gl.disable(gl.DEPTH_TEST);gl.useProgram(quad.p);gl.uniformMatrix4fv(quad.u.VP,false,VPm);gl.uniform1i(quad.u.T,bind(1,0,peg.t));gl.uniform3fv(quad.u.tint,E.sunC.map((x,i)=>Math.min(1.2,x*.42+E.skyC[i]*.85)));pegs(quad,(x,q)=>{gl.uniform4f(quad.u.R,x,.045,.0855,.171);gl.uniform1f(quad.u.rot,(q>0?-1:1)*.04-clamp(st.vel*.04,-.25,.25))})}
    gl.bindVertexArray(null)};
  let raf=0,lt=0,acc=0,slow=0;const loop=t=>{raf=requestAnimationFrame(loop);const d=(t-lt)/1000||0;lt=t;acc=Math.min(acc+d,.05);let n=0;while(acc>=1/60-.0005){tick(1/60);acc-=1/60;n++}if(n||!st.frame){draw();cb.onFrame&&cb.onFrame(st.s)}
    // 跑不動就降低解析度，不讓畫面卡
    if(d<.2&&st.frame>30){slow=slow*.96+(d>.024?.04:0);if(slow>.5&&st.dpr>1){st.dpr=Math.max(1,Math.min(devicePixelRatio||1,st.dpr)-.4);slow=0;size()}}st.frame++};
  const drop=c=>{if(!c.sim)return;c.sim.place((c.i-st.s)*st.gap);for(let k=0;k<c.sim.p.length;k+=3){c.sim.p[k+2]+=.12*Math.sin(-c.sim.p[k+1]*40);c.sim.p[k+1]*=.12}};
  const api={st,cl,size,toWorld,toWall,
    start(){if(!raf){lt=performance.now();raf=requestAnimationFrame(loop)}},stop(){cancelAnimationFrame(raf);raf=0},get on(){return!!raf},step(n=1){for(let i=0;i<n;i++)tick(1/60);draw()},draw,
    ready:i=>{const c=cl[i];c.cur||=load(c.it.tex);return Promise.all([c.cur.p,peg.p,leaf.p])},
    // 換版面。slots＝牆上的時間漆在哪：[畫面 x, y（中心）, 高]，依序是時、時、分、分、冒號
    look({zoom,top,cx,wide=1,slots},sec=0){size();const ex=(st.W/2-cx)/zoom,cy=-(st.H/2-top)/zoom,X=(DIST+WZ)/DIST,S=new Float32Array(20);slots.forEach(([x,y,h],k)=>{const H=h/zoom*X*384/360;S.set([ex+(x-st.W/2)/zoom*X,cy+((top-y)/zoom-cy)*X,H*2/3,H],k*4)});
      const b={zoom,top,cx,wide,slots:S},a=sec?{zoom:st.zoom,top:st.top,cx:st.cx,wide:st.wide,slots:st.slots.slice()}:b;st.view=sec?{a,b,t:0,d:sec}:null;if(!sec)put({a:b,b},1)},
    color(i,wall,paint,now){items[i].wall=hex(wall);items[i].paint=hex(paint);if(now){walls.set(items[i].wall,i*3);paints.set(items[i].paint,i*3)}},
    // 牆在太陽下看起來的顏色，給網頁背景接著用
    css(i){const it=items[i],k=c=>{let v=it.wall.map((a,j)=>a*(it.sunC[j]*it.sun[2]+it.skyC[j]+a*it.sunC[j]*.1));const x=Math.min(...v),o=x<.08?x-6.25*x*x:.04;v=v.map(y=>y-o);const p=Math.max(...v);if(p>.76){const q=1-.0576/(p-.52),m=1-1/(.15*(p-q)+1);v=v.map(y=>lerp(y*q/p,q,m))}return v.map(y=>Math.round(255*clamp(y<=.0031308?y*12.92:1.055*y**(1/2.4)-.055,0,1)))};return`rgb(${k()})`},
    unfurl(i){const c=cl[i];if(!c.sim)make(c,(i-st.s)*st.gap);drop(c);st.gust=.2},
    go(i){st.target=clamp(i,0,n8-1);st.done=false},jump(i){st.s=st.target=clamp(i,0,n8-1);st.vel=0;st.done=true},swap(i,src){const c=cl[i];c.it.tex=src;const n=load(src);if(!c.cur){c.cur=n;return}if(n===c.cur&&!c.next)return;c.next=n;c.wipe=0;st.gust=Math.max(st.gust,.3)},preload:src=>load(src).p,
    foldTo(i,x,y,done){st.fold={i,k:0,d:1.35,to:toWorld(x,y),done}},gust(v=.8){st.gust=Math.max(st.gust,v)},
    pick(x,y){const [wx,wy]=toWorld(x,y);let best=null,bd=.0036;for(const c of vis()){if(!c.sim)continue;const p=c.sim.p;for(let k=0;k<p.length;k+=3){const d=(p[k]-wx)**2+(p[k+1]-wy)**2;if(d<bd){bd=d;best=[c,k]}}}return best},
    grab(x,y){const b=api.pick(x,y);if(!b||st.fold)return false;const [c,k0]=b,p=c.sim.p,w=toWorld(x,y),set=[];for(let k=0;k<p.length;k+=3){const dx=p[k]-p[k0],dy=p[k+1]-p[k0+1],d=dx*dx+dy*dy;if(d<.008)set.push([k,.45*Math.exp(-d*320),dx,dy])}c.sim.grab={set,x:w[0],y:w[1]};st.g=c;return true},
    pull(x,y){if(st.g&&st.g.sim.grab){const w=toWorld(x,y);st.g.sim.grab.x=w[0];st.g.sim.grab.y=w[1]}},drop(){if(st.g)st.g.sim.grab=null;st.g=null},
    hover(x,y,vx,vy){const w=toWorld(x,y);st.ptr={x:w[0],y:w[1],vx:clamp(vx/Z,-4,4),vy:clamp(-vy/Z,-4,4),f:Math.min(5,Math.hypot(vx,vy)/Z*1.2)}}};
  size();return api};
})();
