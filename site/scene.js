/* Kulüp amblemi, sahne ışığı altında gerçek zamanlı 3B (WebGL2, kütüphanesiz).
   /img/sahne/amblem-3b.webp: normal x, normal y, yükseklik / teal, turuncu, kaplama. */
(function () {
  'use strict';
  var tuval = document.getElementById('sahne'), kok = document.documentElement;
  var azHareket = matchMedia('(prefers-reduced-motion: reduce)').matches || kok.dataset.tema === 'nov10'; /* 10 Kasım'da sahne ve amblem kıpırdamaz */
  var gl = tuval.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  function yedek() { kok.classList.add('webgl-yok'); }
  if (!gl) { yedek(); return; }
  tuval.addEventListener('webglcontextlost', function (e) { e.preventDefault(); hazir = false; yedek(); });

  /* dönem temaları: K0-K4 ışık panelleri, H0-H2 huzmeler (sol, orta, sağ), FON/SIS koyu zemin, A1/A2 açık zemin (alt, üst), Z/ZA sahne tabanı.
     Tema sayfa boyunca değişmediği için gölgelendirici yalnızca o temanın koduyla derlenir; temasız halin hızı değişmez. */
  var NO = { none: 0, winter: 1, finals: 2, oct29: 4, may19: 4, apr23: 4, aug30: 4, nov10: 5, sakura: 6, campus: 7, halloween: 8 };
  var tema = NO[kok.dataset.tema] || 0;
  var DUZEN = [
    { K0: [9.8, 9.8, 9.9], K1: [15, 8.4, 4.4], K2: [2, 6, 6.4], K3: [3.2, 3.5, 4], K4: [2.4, 7, 7.4], H0: [.09, .5, .5], H1: [.26, .28, .32], H2: [.74, .33, .1], FON: [.0036, .0056, .0185], SIS: [.01, .021, .052], A1: [.418, .492, .769], A2: [.661, .769, 1.286], Z: [.003, .005, .016], ZA: [.177, .248, .613] },
    { K0: [6.4, 9, 12.5], K1: [6.5, 10, 14.5], K2: [1.6, 5, 8], K3: [2.8, 3.6, 4.6], K4: [2, 6, 10.5], H0: [.2, .36, .62], H1: [.2, .36, .62], H2: [.2, .36, .62], FON: [.0035, .0055, .018], SIS: [.02, .05, .1], A1: [.436, .525, .78], A2: [.709, .859, 1.339], YAN: [.55, .95, 1.5] },
    { K0: [13.5, 8.4, 4], K1: [9, 5, 2.2], K2: [3, 1.7, .7], K3: [2.6, 2, 1.5], K4: [5, 2.9, 1.3], H1: [.95, .56, .24], FON: [.0022, .0034, .0115], SIS: [.012, .012, .02], A1: [.5, .5, .68], A2: [.86, .82, 1.02], Z: [.0025, .003, .008], YAN: [1.5, .92, .46] },
    null,
    { K0: [13, 6.6, 6], K1: [16, 2.6, 2.4], K2: [7, .8, .7], K3: [4.2, 2.8, 2.7], K4: [12, 1.6, 1.5], H0: [.85, .07, .06], H1: [.5, .36, .34], H2: [.85, .07, .06], FON: [.0135, .0022, .0028], SIS: [.07, .008, .01], A1: [.78, .44, .44], A2: [1.25, .8, .78], Z: [.011, .002, .0025], ZA: [.5, .15, .15], YAN: [1.9, .34, .32] },
    { K0: [9, 9, 9], K1: [2.4, 2.4, 2.4], K2: [.8, .8, .8], K3: [2, 2, 2], K4: [1.4, 1.4, 1.4], H1: [.42, .42, .42], FON: [.0032, .0032, .0032], SIS: [.014, .014, .014], Z: [.003, .003, .003] },
    { K0: [13.5, 7.6, 10.4], K1: [15.5, 4.6, 8.4], K2: [7, 1.9, 3.8], K3: [4, 3, 3.5], K4: [11, 3, 6.2], H0: [.66, .2, .36], H1: [.5, .34, .42], H2: [.72, .26, .36], FON: [.0125, .0042, .0085], SIS: [.07, .022, .042], A1: [.76, .5, .6], A2: [1.24, .86, 1], Z: [.011, .004, .0075], ZA: [.5, .24, .34], YAN: [1.6, .62, .98] },
    { K0: [13, 9.6, 5.6], K1: [17, 8.2, 2.6], K2: [9, 4, 1.1], K3: [3.8, 3.4, 3], K4: [2, 7.6, 7.6], H0: [.08, .46, .46], H1: [.5, .36, .14], H2: [.74, .36, .1], FON: [.004, .0066, .022], SIS: [.03, .03, .05], A1: [.62, .55, .68], A2: [.68, .8, 1.25], YAN: [1.55, .92, .5] },
    { K0: [8.4, 5.4, 15], K1: [9, 3.4, 19], K2: [15, 4.6, .6], K3: [2.8, 2, 4.6], K4: [7, 2.4, 15], H1: [.3, .2, .1], FON: [.0062, .0026, .0185], SIS: [.05, .016, .13], A1: [.56, .42, .66], A2: [.82, .68, .54], Z: [.005, .002, .014], ZA: [.30, .15, .52], YAN: [1.05, .5, 1.9] }
  ][tema], TABAN = { K2: [2, 6, 6.4], K3: [3.2, 3.5, 4], K4: [2.4, 7, 7.4], H0: [0, 0, 0], H2: [0, 0, 0], A1: [.418, .492, .769], A2: [.661, .769, 1.286], Z: [.003, .005, .016], ZA: [.177, .248, .613], YAN: [1, 1, 1] };
  var TANIM = '#define TEMA ' + tema + '\n' + 'K0 K1 K2 K3 K4 H0 H1 H2 FON SIS A1 A2 Z ZA YAN'.split(' ').map(function (n) {
    return '#define ' + n + ' vec3(' + (DUZEN[n] || TABAN[n]).map(function (x) { return x.toFixed(4); }).join(',') + ')\n';
  }).join('');

  var VS = '#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID%2*4-1,gl_VertexID/2*4-1);gl_Position=vec4(p,0,1);}';
  var FS = `#version 300 es
${TANIM}precision highp float;
uniform sampler2D uT;uniform vec2 uR;uniform vec2 uPos;uniform float uOlc;uniform vec2 uAci;uniform float uIsik[5];uniform float uSal;uniform float uAcik;uniform vec3 uRenk;uniform float uKar,uBos,uDar,uZ,uUst;uniform vec4 uBay;
out vec4 o;
const float HM=.2,TH=.075;
vec4 oku(vec2 p,float s){vec2 u=clamp(vec2(p.x*.5+.5,.5-p.y*.5),.001,.999);return vec4(textureLod(uT,(u+vec2(0,s))/vec2(3,2),0.).r,textureLod(uT,(u+vec2(1,s))/vec2(3,2),0.).r,textureLod(uT,(u+vec2(2,s))/vec2(3,2),0.).r,1);}
float yuk(vec2 p){vec2 u=clamp(vec2(p.x*.5+.5,.5-p.y*.5),.001,.999);return textureLod(uT,(u+vec2(2,0))/vec2(3,2),0.).r*HM;}
float kap(vec2 p){if(max(abs(p.x),abs(p.y))>.998)return 0.;vec2 u=vec2(p.x*.5+.5,.5-p.y*.5);return textureLod(uT,(u+vec2(2,1))/vec2(3,2),0.).r;}
bool dolu(vec3 p){return p.z<yuk(p.xy)&&kap(p.xy)>.5;}
mat3 don(vec2 a){float c=cos(a.x),s=sin(a.x),d=cos(a.y),e=sin(a.y);return mat3(c,0,-s, 0,1,0, s,0,c)*mat3(1,0,0, 0,d,e, 0,-e,d);}
float gur(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float gur2(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(gur(i),gur(i+vec2(1,0)),f.x),mix(gur(i+vec2(0,1)),gur(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return gur2(p)*.5+gur2(p*2.03+7.1)*.27+gur2(p*4.1+3.7)*.15+gur2(p*8.3)*.08;}
/* ışık panelleri: merkez, yarı en/boy, renk; yansıma ışınıyla kesişim */
vec3 panel(vec3 p,vec3 r,vec3 c,vec3 hedef,vec2 b,vec3 renk,float yum){vec3 n=normalize(hedef-c),u=normalize(cross(n,vec3(0,1,.001))),v=cross(u,n);float d=dot(r,n);float t=dot(c-p,n)/d;if(t<0.)return vec3(0);vec3 q=p+r*t-c;vec2 a=abs(vec2(dot(q,u),dot(q,v)))/b;float m=max(a.x,a.y);return renk*smoothstep(1.+yum,1.-yum,m)*mix(1.,.45,clamp(m,0.,1.));}
vec3 ortam(vec3 p,vec3 r,float yum){
 vec3 k=mix(vec3(1),uRenk,uKar);
 vec3 L=vec3(0);
 L+=uIsik[0]*panel(p,r,vec3(-2.6,2.3,2.0),vec3(0),vec2(2.1,1.1),mix(K0,uRenk*13.,uKar),yum);
 L+=uIsik[1]*panel(p,r,vec3(2.9,.9,1.1),vec3(0),vec2(.8,2.3),mix(K1,uRenk*11.,uKar),yum);
 L+=uIsik[2]*panel(p,r,vec3(.2,-2.7,1.9),vec3(0),vec2(2.4,.42),mix(K2,uRenk*4.,uKar),yum);
 L+=uIsik[3]*panel(p,r,vec3(uSal*1.6,1.0,5.5),vec3(0),vec2(3.4,.8),K3*k,yum*1.4);
 L+=uIsik[4]*panel(p,r,vec3(-3.2,-.6,1.2),vec3(0),vec2(.35,1.7),mix(K4,uRenk*6.,uKar),yum);
 L+=mix(mix(vec3(.16,.2,.3),uRenk*.34,uKar)*(uIsik[0]*.6+uIsik[3]*.4),vec3(.85,.9,1.),uAcik)*(.65+.55*r.y);
 return L;}
bool vur(vec3 ro,vec3 rd,int N,out vec3 p,out bool yan){
 vec3 a=(vec3(-1,-1,-TH)-ro)/rd,b=(vec3(1,1,HM)-ro)/rd,mn=min(a,b),mx=max(a,b);float t0=max(max(mn.x,mn.y),max(mn.z,0.)),t1=min(mx.x,min(mx.y,mx.z));yan=false;if(t1<=t0)return false;
 float dt=(t1-t0)/float(N),x=t0;for(int i=1;i<=N;i++){float t=t0+dt*float(i);if(dolu(ro+rd*t)){float y=t;for(int k=0;k<7;k++){float m=.5*(x+y);if(dolu(ro+rd*m))y=m;else x=m;}p=ro+rd*y;yan=p.z<yuk(p.xy)-.03||p.z<.004;return true;}x=t;}return false;}
vec3 boya(vec3 p,vec3 rd,mat3 M,bool yan,bool ucuz){
 vec4 a=oku(p.xy,0.),m=oku(p.xy,1.);vec3 n=vec3(a.xy*2.-1.,0);n.z=sqrt(max(.02,1.-dot(n.xy,n.xy)));
 if(yan){float e=.006;vec2 g=vec2(kap(p.xy-vec2(e,0))-kap(p.xy+vec2(e,0)),kap(p.xy-vec2(0,e))-kap(p.xy+vec2(0,e)));if(p.z<.0||dot(n.xy,n.xy)<.1)n=normalize(vec3(g+1e-4,.05));m.xy*=step(.0,p.z);}
 float tl=m.x,tr=m.y;vec3 N=normalize(n),v=-rd,r=reflect(rd,N);
 /* kendi üstüne düşen gölge: yansıma ışınını kabartmada kısa yürüt */
 float g=1.;if(!ucuz){vec3 q=p+N*.006;for(int i=1;i<=9;i++){vec3 s=q+r*(.012*float(i*i)*.35+.008);if(s.z>HM)break;float h=yuk(s.xy)*step(.5,kap(s.xy));g=min(g,1.-smoothstep(0.,.03,h-s.z)*.93);}}
 float occ=1.;{float h=0.;vec2 e=vec2(.03,0);h=(yuk(p.xy+e.xy)+yuk(p.xy-e.xy)+yuk(p.xy+e.yx)+yuk(p.xy-e.yx))*.25;occ=1.-clamp((h-p.z)*9.,0.,.75);}
 vec3 P=M*p,R=M*r,NW=M*N;float fr=pow(1.-max(dot(N,v),0.),5.);
  vec3 F=mix(mix(vec3(.05),vec3(.25,.77,.75),tl),vec3(1.,.63,.42),tr);const vec3 MINE=vec3(.0045,.0075,.034);
F+=(1.-F)*fr;float met=clamp(tl+tr,0.,1.);
 vec3 L=ortam(P,R,mix(.3,.42,met))*F*g;
 vec3 df=uIsik[0]*max(dot(NW,normalize(vec3(-2.6,2.3,2.)-P)),0.)*mix(vec3(1.5,1.6,1.8),uRenk*2.,uKar)+uIsik[1]*max(dot(NW,normalize(vec3(2.9,.9,1.1)-P)),0.)*mix(vec3(1.3,.9,.7),uRenk*1.6,uKar)+uIsik[3]*vec3(.5)+uAcik*1.2;
 L+=df*mix(MINE,F*.16,met)*occ*mix(.6,1.,g);
#if TEMA!=0&&TEMA!=5
 {float y=dot(L,vec3(.3,.5,.2));L=mix(L,y*YAN*1.1,.62*smoothstep(.10,1.1,y));} /* metaldeki parıltı da temanın renginde */
#endif
#if TEMA==1
 {float gr=fbm(p.xy*17.),h1=.020+.032*gr,alt=max(yuk(p.xy-vec2(0,h1)),yuk(p.xy-vec2(.006,h1*.6)))-p.z;
  float k=max(smoothstep(.040,.062,alt),smoothstep(.50,.74,N.y+(gr-.5)*.5)*smoothstep(.05,.09,yuk(p.xy-vec2(0,.05))-yuk(p.xy+vec2(0,.05))+(1.-kap(p.xy+vec2(0,.05)))*.2));
  L=mix(L,(uIsik[0]*vec3(.50,.60,.78)+uIsik[3]*vec3(.16,.2,.28)+uAcik*.5)*(.72+.45*gur2(p.xy*60.))*(.75+.25*N.y),k);}
#endif
 return L;}
/* tavana asılı ip: kışta ampuller, kampüste flamalar */
#if TEMA==1||TEMA==7||TEMA==6
vec3 ip(vec3 c,vec2 q){float S=uDar>.5?.56:.74,x=(q.x-uPos.x)/S+.5,sw=floor(x),f=x-sw,y=uUst-.015-.34*S*f*(1.-f)*1.1;
 c=mix(c,mix(vec3(.004),FON*6.,uAcik),smoothstep(.0045,.0015,abs(q.y-y))*.9);
#if TEMA==1
 for(int j=-1;j<=1;j++){float n=7.,k=floor(f*n)+float(j);float fc=(k+.5)/n;if(fc<0.||fc>1.)continue;vec2 b=vec2((sw+fc-.5)*S+uPos.x,uUst-.034-.374*S*fc*(1.-fc));vec2 e=q-b;e.y*=.78;float r=length(e),a=.8+.2*sin(uZ*1.1+k*2.4+sw*1.7);
  c+=vec3(1.,.52,.17)*a*uIsik[3]*(.000055/(r*r+.0005)+.012*exp(-r*16.))*(1.-.72*uAcik);c=mix(c,mix(vec3(2.6,1.7,.8),vec3(2.6,1.35,.42),uAcik)*a*max(uIsik[3],.06),smoothstep(.0125,.009,r));}
#elif TEMA==6
 for(int j=-1;j<=1;j++){float n=5.,k=floor(f*n)+float(j),fc=fract((k+.5)/n);float ty=uUst-.015-.374*S*fc*(1.-fc),bu=S/.74,w=(sin(uZ*.9+k*1.9+sw*2.3)*.6+sin(uZ*.53+k)*.4)*.09;vec2 e=vec2((f-(k+.5)/n)*S,q.y-ty)/bu;e=mat2(cos(w),-sin(w),sin(w),cos(w))*e;
  if(mod(k+sw*5.,2.)<1.){ /* kâğıt fener */
   vec2 b=(e+vec2(0,.082))/vec2(.044,.050);float r=length(b),I=uIsik[3]*(.92+.08*sin(uZ*1.7+k*3.+sw));c+=vec3(1.,.26,.34)*.16*I*exp(-length(e+vec2(0,.082))*21.)*(1.-.8*uAcik);
   c=mix(c,vec3(.03,.008,.014),smoothstep(.0025,.0012,abs(e.x))*step(-.035,e.y)*step(e.y,0.));
   float kab=.5+.5*cos(b.y*26.),n2=sqrt(max(0.,1.-min(r*r,1.)));vec3 y=mix(vec3(.62,.07,.13),vec3(1.5,.62,.50),pow(n2,1.5)*(.72+.28*exp(-b.y*b.y*2.)))*(.80+.20*kab);c=mix(c,y*max(I,.10)*mix(1.,1.15,uAcik),smoothstep(1.03,.97,r));
   float kp=max(smoothstep(.0035,.0015,abs(e.y+.034)-.004)*smoothstep(.021,.019,abs(e.x)),smoothstep(.0035,.0015,abs(e.y+.131)-.004)*smoothstep(.021,.019,abs(e.x)));c=mix(c,vec3(.035,.010,.016),kp);
   c=mix(c,vec3(.75,.16,.22)*max(I,.15),smoothstep(.0035,.002,abs(e.x+w*.02))*step(-.172,e.y)*step(e.y,-.135));
  }else{ /* çiçek */
   e.y+=.012;float r=length(e)/.030,a=atan(e.y,e.x)+k*1.3,pt=pow(abs(cos(a*2.5)),.55),kn=.34+.66*pt-.10*smoothstep(.93,1.,pt);vec3 y=mix(vec3(.80,.16,.34),vec3(1.,.66,.77),smoothstep(.05,.75,r))*(.80+.2*pt);y=mix(y,vec3(1.,.72,.25),smoothstep(.20,.13,r));c=mix(c,y*(.16+.72*uIsik[3]+uAcik*.3),smoothstep(kn+.07,kn-.05,r));}}
#else
 float n=5.,k=floor(f*n),fc=(k+.5)/n,h=.135*S/.74,ty=uUst-.015-.374*S*fc*(1.-fc),w=sin(uZ*1.25+k*1.9+sw*2.3)*.5+sin(uZ*.7+k)*.3;vec2 e=vec2((f-fc)*S,(ty-q.y)/h);e.x+=w*.022*e.y;
 float u=e.x/(S/n*.40),ic=smoothstep(1.02,.97,abs(u)+e.y)*smoothstep(-.06,.0,e.y);float m=mod(k+sw*5.,4.);
 vec3 r=m<1.?vec3(.05,.50,.49):m<2.?vec3(.92,.33,.07):m<3.?vec3(.95,.60,.07):vec3(.80,.84,.95);
 c=mix(c,r*(.20+.42*uIsik[3]+uAcik*.5)*(1.+.38*sin(u*2.6+w*2.))*(1.-.28*e.y),ic);
#endif
 return c;}
#endif
/* Türk bayrağı: ölçüler 2893 sayılı kanundaki oranlarla (boy=1, en=1.5); gönderde, rüzgârda dalgalanır. bO: bayrağın örttüğü yer */
#if TEMA==4
float bO=0.;
vec3 bayrak(vec3 c,vec2 q){if(uBay.z<=0.)return c;float G=uBay.z;vec2 p=vec2((q.x-uBay.x)/G+.75,(uBay.y-q.y)/G);float px=1.6/(uR.y*.5*G);
 {float r=.019,x=(p.x+.024)/r,I=uIsik[0]*.9+.1,alt=uBay.w/G;if(abs(x)<1.15&&p.y>-.07&&p.y<alt){float n=sqrt(max(0.,1.-x*x));vec3 m=mix(vec3(.10,.085,.08),vec3(.95,.86,.80),pow(clamp(.25+.75*n-.55*x,0.,1.),2.2))*I;float k=smoothstep(1.1,.9,abs(x));c=mix(c,m,k);bO=max(bO,k);}
  vec2 e=(p-vec2(-.024,-.095))/.036;float l=length(e);if(l<1.1){float n=sqrt(max(0.,1.-l*l));vec3 m=(vec3(.30,.17,.05)+vec3(1.,.72,.30)*pow(clamp(n*.7-e.x*.4-e.y*.5,0.,1.),1.6)+vec3(1.)*pow(clamp(n*.72-e.x*.45-e.y*.53,0.,1.),22.))*I;float k=smoothstep(1.05,.92,l);c=mix(c,m,k);bO=max(bO,k);}}
 if(p.x<-.05||p.x>1.62||p.y<-.25||p.y>1.35)return c;
 float u=clamp(p.x/1.5,0.,1.),g=smoothstep(0.,.55,u)*(.55+.45*u),f=p.x*5.4-uZ*2.3+p.y*.9+sin(p.x*2.1-uZ*.9)*.5,f2=p.x*11.5-uZ*3.7-p.y*2.2;
 float y=sin(f)*.052*g+sin(f2)*.010*g,egim=cos(f)*g+.42*cos(f2)*g;p.y-=y+.045*u*u;p.x+=(.022*cos(f)+.022)*g;
 float ic=smoothstep(-px,px,p.x)*smoothstep(1.5+px,1.5-px,p.x)*smoothstep(-px,px,p.y)*smoothstep(1.+px,1.-px,p.y);
 vec2 m=p-vec2(.5,.5);float h=smoothstep(px,-px,length(m)-.25)*smoothstep(-px,px,length(m-vec2(.0625,0))-.2);
 vec2 s=p-vec2(.8208,.5);s.x=-s.x;float an=atan(s.y,s.x),k5=6.2831853/5.;an=abs(mod(an+k5*.5,k5)-k5*.5);vec2 t=length(s)*vec2(cos(an),sin(an));
 vec2 A=vec2(.125,0),B=.125*.381966*vec2(cos(k5*.5),sin(k5*.5)),n=normalize(vec2(B.y-A.y,A.x-B.x));float yl=smoothstep(px,-px,dot(t-A,n));
 vec3 r=mix(vec3(.74,.004,.009),vec3(.93),max(h,yl));float isik=.84+.34*egim-.16*max(-egim,0.)+.10*pow(max(egim,0.),3.)-.08*p.y;isik*=.97+.03*sin(p.x*900.)*sin(p.y*900.)*step(px,.0035);isik*=smoothstep(-.02,.03,p.x)*.25+.75;
 bO=max(bO,ic);return mix(c,r*isik*(.08+.92*uIsik[0]),ic);}
#endif
/* dolunay ve önünden geçen yarasalar */
#if TEMA==8
vec3 ay(vec3 c,vec2 q){vec2 m=uPos+uOlc*vec2(uDar>.5?-.17:.10,.24);float R=uOlc*1.02;vec2 p=(q-m)/R;float r=length(p),I=uIsik[1];
 c+=mix(vec3(.12,.040,.26),vec3(.05,.01,.10),uAcik)*I*exp(-max(r-1.,0.)*2.3)*(1.-uAcik*.5)+vec3(.20,.11,.05)*I*exp(-max(r-1.,0.)*11.)*(1.-uAcik);
 if(r<1.02){float z=sqrt(max(0.,1.-r*r));vec2 u=p*(1.+.25*(1.-z));float d=fbm(u*2.3+4.),k=fbm(u*9.+2.);float al=mix(.42,1.,smoothstep(.34,.60,d))*(.86+.28*k);
  for(int i=0;i<5;i++){vec2 o=vec2(gur(vec2(i,3.)),gur(vec2(i,8.)))*1.5-.75;float b=.05+.09*gur(vec2(i,5.)),l=length(u-o)/b;al*=1.-.20*smoothstep(1.,.7,l);al+=.16*smoothstep(.22,.0,abs(l-1.));}
  vec3 y=mix(vec3(.66,.43,.19),vec3(1.05,.80,.46),uAcik)*al*(.62+.38*z)*I*(uDar>.5?1.:mix(mix(.16,1.,smoothstep(-.95,-.15,p.x)),1.,uAcik)); /* yazı tarafı gölgede */c=mix(c,y,smoothstep(1.008,.992,r)*mix(1.,.9,uAcik));}
 for(int i=0;i<11;i++){float f=float(i),h=.35+.6*gur(vec2(f,1.));float x=fract(uZ*.022*(1.+h)+gur(vec2(f,2.)))*2.-1.;if(i%2==1)x=-x;
  vec2 b=m+vec2(x*(uDar>.5?1.1:2.3),R*(.15+.95*gur(vec2(f,6.)))+sin(uZ*1.1+f*3.)*.03);float s=R*(.07+.075*h);vec2 e=(q-b)/s;e.y-=.1*sin(uZ*7.*h+f);float X=abs(e.x);if(X>1.1||abs(e.y)>1.)continue;
  float k=sin(uZ*(6.+3.*h)+f*2.)*.42+.12,ust=.16+k*X+.34*sin(min(X,1.)*3.14159)*(1.-.35*X)-.55*X*X,alt=ust-(.46*(1.-X)*(.62+.38*abs(cos(X*7.8)))+.015);
  float g=smoothstep(.0,.05,ust-e.y)*smoothstep(.0,.05,e.y-alt)*smoothstep(1.,.95,X);g=max(g,smoothstep(1.,.8,length((e-vec2(0,-.02))/vec2(.13,.30))));g=max(g,smoothstep(.0,.03,.10-abs(X-.085)*1.9-(e.y-.24)*.5)*step(.1,e.y)*step(e.y,.42)*step(X,.14));
  c=mix(c,mix(vec3(.0022,.0012,.005),vec3(.035,.010,.07),uAcik),g*I);}
 return c;}
#endif
vec3 fon(vec2 q,float w){
 /* salon: arkadaki sis ve tavandan inen ışık huzmeleri */
 vec3 c=FON;vec3 tot=vec3(0);
#if TEMA==2||TEMA==5
 /* tek lamba: geniş, yumuşak bir ışık konisi */
 {vec2 s=vec2(uPos.x,uUst+.16);float y=s.y-q.y,x=q.x-s.x,en=.06+max(y,0.)*.40;tot=H1*uIsik[1]*exp(-pow(abs(x)/en,3.))*exp(-max(y,0.)*.55)*smoothstep(0.,.12,y)*1.5;}
#elif TEMA==8
#else
 for(int i=0;i<5;i++){float f=float(i);
  float sl=.12;
  vec2 s=vec2(uPos.x+(f-2.)*.62,1.35);float a=(f-2.)*-.17+uSal*sl*(mod(f,2.)*2.-1.);vec2 d=vec2(sin(a),-cos(a)),e=q-s;float y=dot(e,d),x=dot(e,vec2(d.y,-d.x));float en=.022+y*.062;float b=exp(-x*x/(en*en))*exp(-y*.75)*smoothstep(0.,.1,y);
  /* temasız: huzmeler amblemin kendi renkleri (solda teal, sağda turuncu) */
  vec3 k=i<2?H0:i==2?H1:H2;tot+=uIsik[i]*b*mix(k,uRenk*.62,uKar);}
#endif
 c+=tot*.15;
 float h=length((q-uPos)*vec2(.8,1.));c+=mix(SIS,uRenk*.07,uKar)*exp(-h*h*.9)*(uIsik[0]+uIsik[3])*.8;
#if TEMA==7
 {float y=max(q.y-(uPos.y-uOlc*.84),0.);c+=(vec3(.30,.115,.022)*exp(-y*3.4)+vec3(.07,.035,.03)*exp(-y*1.3))*uIsik[1]*exp(-pow((q.x-uPos.x)*(uDar>.5?.62:1.05),2.));}
#endif
 vec3 ac=mix(A1,A2,smoothstep(-1.,1.1,q.y+.25*exp(-h*h)));ac=mix(ac,ac*mix(vec3(1),uRenk,.1),uKar);
 c=mix(c,ac*ac*1.25*(1.-tot*.30)+tot*.16,uAcik);
#if TEMA==1||TEMA==7||TEMA==6
 c=ip(c,q);
#elif TEMA==4
 c=bayrak(c,q);
#elif TEMA==8
 c=ay(c,q);
#endif
 return c;}
vec3 ton(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
 vec2 q=(gl_FragCoord.xy*2.-uR)/uR.y;
 float yer=uPos.y-uOlc*.84;
 mat3 M=don(uAci),I=transpose(M);vec3 cam=vec3(0,.0,4.2);vec3 c=vec3(0);
 vec2 l=(q-uPos)/uOlc;
 c=fon(q,0.);
 float arka=smoothstep(yer-.02,yer+.1,q.y);
 if(q.y<yer){ /* parlak zemin */
  float d=yer-q.y;vec2 y=vec2(q.x,yer+d*1.0);vec3 z=fon(y,1.);
  vec2 l0=(y-uPos)/uOlc;
  vec3 rz=vec3(0);if(uBos<.5&&max(abs(l0.x),abs(l0.y))<1.15)for(int i=0;i<4;i++){vec2 ly=l0+(vec2(gur(gl_FragCoord.xy+float(i)*7.),(float(i)+gur(gl_FragCoord.yx+float(i)*3.))/4.)-.5)*vec2(.012,.09)*min(d*5.+.1,1.);vec3 ro=I*cam,rd=I*normalize(vec3(ly*1.0,0.)-cam),p;bool yan;if(vur(ro,rd,22,p,yan))rz+=min(boya(p,rd,M,yan,true),vec3(2.))*.25;}
#if TEMA!=0
  rz=mix(rz,dot(rz,vec3(.3,.5,.2))*YAN*1.25,.82); /* yansıma temanın rengine döner */
#endif
  float s=exp(-d*(uDar>.5?9.:2.4));vec3 cz=mix(Z,ZA,uAcik)+z*.42*s*(1.-uAcik*.7)+rz*.5*s*(1.-uAcik*.45);
  cz*=mix(vec3(1),uRenk*.5+.55,uAcik*uKar*.6);float px=(q.x-uPos.x)/uOlc;cz*=1.-.5*exp(-px*px*2.6)*exp(-d*9.)*uAcik;c=mix(c,cz,smoothstep(0.,.05,d));
 }
 if(uBos<.5&&max(abs(l.x),abs(l.y))<1.2){
  vec3 t=vec3(0);float n=0.;
  for(int i=0;i<3;i++){vec2 k=vec2(float(i)-1.,mod(float(i)*2.,3.)-1.)*vec2(.36)/uR.y*2./uOlc;vec3 ro=I*cam,rd=I*normalize(vec3(l+k,0.)-cam),p;bool yan;if(vur(ro,rd,60,p,yan)){t+=min(boya(p,rd,M,yan,false),vec3(2.6));n+=1.;}}
  c=c*(1.-n/3.)+t/3.;arka*=1.-n/3.;
 }
 #if TEMA==5
 c=vec3(dot(c,vec3(.25,.6,.15)));
#endif
#if TEMA==4
 if(q.y>=yer)arka*=1.-bO; /* bayrağın önünden hiçbir şey geçmez */
#endif
 c=ton(c*1.05);c=pow(c,vec3(1./2.2));c+=(gur(gl_FragCoord.xy+.7)-.5)/200.;o=vec4(c,arka);
}`;
  /* kenar yumuşatma (FXAA): metal kenarlardaki tırtıkları alır */
  var FS2 = `#version 300 es
${TANIM}precision highp float;uniform sampler2D uS;uniform vec2 uR,uPos;uniform sampler2D uK;uniform vec3 uFen;uniform float uOlc,uUst;uniform float uYer,uZ,uKis,uAcik,uKar,uKut,uDar;uniform float uIsik[5];uniform vec3 uRenk;out vec4 o;
float gur(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
/* temaların havası: kar, konfeti, yaprak, kıvılcım, toz (0 en yakın katman). xyz renk, w örtme */
float gur2(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(gur(i),gur(i+vec2(1,0)),f.x),mix(gur(i+vec2(0,1)),gur(i+vec2(1,1)),f.x),f.y);}
#if TEMA==1
const float HIZ=.17,SIK=.5;
#elif TEMA==2
const float HIZ=-.012,SIK=.72;
#elif TEMA==8
const float HIZ=-.11,SIK=.80;
#elif TEMA==6
const float HIZ=.10,SIK=.76;
#elif TEMA==4
const float HIZ=.10,SIK=.80;
#else
const float HIZ=.12,SIK=.70;
#endif
vec3 boyar(float k){
#if TEMA==4
 return k<.6?vec3(.89,.05,.09):vec3(1.,.95,.94);
#elif TEMA==6
 return mix(vec3(.97,.46,.66),vec3(1.,.80,.88),k);
#elif TEMA==7
 return k<.3?vec3(.36,.82,.79):k<.6?vec3(.97,.58,.28):k<.8?vec3(.99,.79,.28):vec3(.93,.95,1.);
#elif TEMA==8
 return k<.5?vec3(1.,.48,.10):k<.85?vec3(.66,.48,1.):vec3(.24,.86,.58);
#elif TEMA==2
 return vec3(1.,.82,.58);
#else
 return vec3(.75,.86,1.);
#endif
}
vec4 hava(vec2 q,int ilk,int sonu){vec4 s=vec4(0);for(int i=ilk;i<sonu;i++){float f=float(i),b=mix(3.4,12.,f/3.);
 vec2 p=vec2(q.x+sin(uZ*.22+f*1.9)*.07+f*3.7
#if TEMA==6
  -uZ*.045
#endif
  ,q.y+uZ*HIZ/(1.+f*.45))*b,c=floor(p),h=fract(p)-.5;float k=gur(c+f*31.7);if(k<SIK)continue;float n=gur(c+4.4),m=(k-SIK)/(1.-SIK);
 h-=vec2(m-.5,gur(c*1.3+9.1)-.5)*.62+vec2(sin(uZ*.9+m*40.)*.1,0.);float a;vec3 r=boyar(n);
#if TEMA==4||TEMA==6||TEMA==7
 float d=m*6.28+uZ*(.5+n)*(n>.5?1.:-1.),fl=max(.16,abs(cos(uZ*(.9+m)+n*9.)));h*=mat2(cos(d),-sin(d),sin(d),cos(d));h.y/=fl;
#if TEMA==6
 float y=mix(.085,.150,f/3.)*(.75+.5*n);h/=y;h.x*=1.+.35*h.y;float cen=.16*smoothstep(.35,.0,abs(h.x))*step(.0,h.y);a=smoothstep(1.,.78,length(h*vec2(1.35,1.))+cen);r*=.80+.25*h.y;
#else
 float y=mix(.044,.085,f/3.)*(.75+.5*n);h/=y;a=smoothstep(1.05,.9,max(abs(h.x)*1.7,abs(h.y)));
#endif
 r*=.66+.4*fl;
#else
 float y=mix(.036,.07,f/3.)*(.6+.7*n);
#if TEMA==2
 y*=.55;
#elif TEMA==8
 y*=.7;
#endif
 a=smoothstep(y,0.,length(h));
#if TEMA==8
 a*=.55+.45*sin(uZ*3.+m*30.);
#endif
#endif
 a*=mix(.75,1.,f/3.);s=vec4(mix(r,s.rgb,s.a*(1.-a)/max(s.a+a*(1.-a*s.a),.001)),s.a+a*(1.-s.a));}return s;}
/* sahne tabanına düşenler: yaprak ya da konfeti, perspektifle yassılaşır */
#if TEMA==4||TEMA==6||TEMA==7
vec4 yerde(vec2 q,float d){float z=1./(d*.9+.34);vec2 p=vec2((q.x-uPos.x)*z,z*1.25)*(uDar>.5?4.4:5.),c=floor(p),h=fract(p)-.5;float k=gur(c+2.7);if(k<.52)return vec4(0);float n=gur(c+8.1);h-=(vec2(gur(c+1.1),gur(c+5.3))-.5)*.5;float a=n*6.28;h*=mat2(cos(a),-sin(a),sin(a),cos(a));
#if TEMA==6
 float s=smoothstep(.20,.165,length(h*vec2(1.5,1.)));
#else
 float s=smoothstep(.095,.075,max(abs(h.x)*1.8,abs(h.y)));
#endif
 return vec4(boyar(gur(c+3.3))*(.62+.4*k),s);}
#endif
/* bayramda “Kutla” düğmesi: havai fişek */
#if TEMA==4
vec3 fisek(vec2 q){vec3 s=vec3(0);for(int j=0;j<5;j++){float J=float(j),t=uKut-J*.38;if(t<0.||t>2.4)continue;vec2 m=vec2(uPos.x*(uDar>.5?1.:.35)+(gur(vec2(J,uPos.x))-.5)*(uDar>.5?.7:2.1),.25+.5*gur(vec2(J,4.)));float u=1.-exp(-2.6*t),so=pow(1.-t/2.4,1.6);vec3 r=j%2==0?vec3(1.,.10,.10):vec3(1.,.90,.82);
  for(int i=0;i<34;i++){float a=float(i)*2.39996+J,v=.24+.52*sqrt(fract(float(i)*.618+J*.3));vec2 p=m+vec2(cos(a),sin(a))*v*u-vec2(0,.09*t*t);float e=dot(q-p,q-p);s+=r*so*(.00003/(e+.000014))*(.7+.3*sin(t*26.+float(i)));}
  s+=r*exp(-t*9.)*exp(-dot(q-m,q-m)*16.)*.5;}return s;}
#endif
float havaIsik(vec2 q){float h=length(q-uPos);
#if TEMA==1
 return .1+.75*exp(-h*h*.8)*uIsik[3];
#elif TEMA==2
 float y=1.1-q.y;return uIsik[1]*.75*exp(-pow(abs(q.x-uPos.x)/(.06+y*.38),3.));
#elif TEMA==8
 return uIsik[2]*.95*smoothstep(1.,-.6,q.y);
#else
#if TEMA==6
 return .74+.26*exp(-h*h*.75)*uIsik[3];
#else
 return .46+.54*exp(-h*h*.75)*uIsik[3];
#endif
#endif
}
float l(vec3 c){return dot(c,vec3(.299,.587,.114));}
vec3 duz(vec2 u,vec2 b){
 vec3 m=texture(uS,u).rgb;float a=l(texture(uS,u+b*vec2(-1,-1)).rgb),c=l(texture(uS,u+b*vec2(1,-1)).rgb),d=l(texture(uS,u+b*vec2(-1,1)).rgb),e=l(texture(uS,u+b).rgb),f=l(m);
 float mn=min(f,min(min(a,c),min(d,e))),mx=max(f,max(max(a,c),max(d,e)));
 if(mx-mn<max(.03,mx*.08))return m;
 vec2 y=vec2(-((a+c)-(d+e)),(a+d)-(c+e));float k=max((a+c+d+e)*.03125,.0078);y=clamp(y/(min(abs(y.x),abs(y.y))+k),-8.,8.)*b;
 vec3 A=.5*(texture(uS,u+y*(1./3.-.5)).rgb+texture(uS,u+y*(2./3.-.5)).rgb),B=A*.5+.25*(texture(uS,u-y*.5).rgb+texture(uS,u+y*.5).rgb);float lb=l(B);
 return lb<mn||lb>mx?A:B;}
void main(){vec2 b=1./vec2(textureSize(uS,0)),u=gl_FragCoord.xy*b,q=(gl_FragCoord.xy*2.-uR)/uR.y;vec3 c;
 float d=uYer-q.y;
 if(d>0.){ /* zemin: yansımanın kumunu al, uzaklaştıkça yumuşat */
  float g=min(.7+d*12.,1.6);c=vec3(0);float w=0.;
  for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){vec2 k=vec2(i,j);float z=exp(-dot(k,k)*.3);c+=texture(uS,u+k*vec2(.55,1.)*g*b).rgb*z;w+=z;}
  c/=w;c+=(gur(gl_FragCoord.xy)-.5)/200.;
 }else c=duz(u,b);
#if TEMA==4||TEMA==6||TEMA==7
 if(d>.02){vec4 y=yerde(q,d);float g=exp(-pow((q.x-uPos.x)*.8,2.));c=mix(c,y.rgb*mix(.10+.62*g*uIsik[3],.95,uAcik),y.a*smoothstep(.02,.06,d)*(uDar>.5?smoothstep(.34,.12,d):1.)*mix(.9,.8,uAcik));}
#endif
#if TEMA==8
 /* köşelerde örümcek ağı */
 for(int i=0;i<2;i++){float s=i==0?1.:-1.;vec2 e=vec2((q.x*s+uR.x/uR.y),uUst+.02-q.y);float R=uDar>.5?.34:.56,r=length(e);if(e.x<0.||e.y<0.||r>R*1.1)continue;float a=atan(e.y,e.x)/1.5708*6.,fa=abs(fract(a)-.5),ka=(.5-fa)*1.5708/6.*r;float w=1.3/uR.y;
  float sp=smoothstep(w*1.7,w*.5,ka),hl=r*(.94+.17*(1.-4.*fa*fa))/R*6.5,hr=abs(fract(hl)-.5);float hk=smoothstep(w*1.7,w*.5,(.5-hr)*R/6.5)*step(1.,hl)*step(hl,6.9);float k=max(sp*step(r,R),hk)*(.55-.35*r/R);c=mix(c,mix(vec3(.72,.62,1.),vec3(.24,.06,.42),uAcik),k*uIsik[3]);}
 /* içi yanan balkabakları: gövde + titreyen iç ışık, zeminde yansıma */
 for(int i=0;i<3;i++){float b=uOlc*(i==0?.40:i==1?.30:.22);vec2 m=i==0?vec2(-.94,-.05):i==1?vec2(.86,-.03):vec2(-.50,-.115);m=vec2(uPos.x+m.x*uOlc*(uDar>.5?.92:1.),uYer+m.y*uOlc);float ti=(.84+.16*gur2(vec2(uZ*5.+float(i)*9.,float(i))))*uIsik[2];
  vec2 e=(q-m)/b;c+=vec3(1.,.36,.06)*ti*(.30*exp(-dot(e-vec2(0,.6),e-vec2(0,.6))*.62)+.34*exp(-dot(e*vec2(.62,2.2),e*vec2(.62,2.2))))*mix(1.,.28,uAcik);
  for(int j=0;j<2;j++){vec2 g=e;if(j==0){if(g.y>.06)continue;g.y=.12-g.y;}else if(g.y<-.1)continue;vec2 t=vec2(g.x*.5+.5,1.-(g.y+.30)*.5);if(t.x<.01||t.x>.99||t.y<.01||t.y>.99)continue;if(i==2)t.x=1.-t.x;float X=(i==1?1.:0.);vec4 G=texture(uK,vec2((t.x+X)*.5,t.y*.5));vec3 I=texture(uK,vec2((t.x+X)*.5,t.y*.5+.5)).rgb;
   float o=j==0?.34*exp(-g.y*1.5):1.;c=mix(c,G.rgb*mix(.35+.5*uIsik[0],1.1,uAcik)+I*ti*1.15,G.a*o);}}
 {float y=q.y-uYer;float n=gur2(vec2(q.x*1.5-uZ*.07,y*3.+uZ*.02))*.6+gur2(vec2(q.x*3.4+uZ*.05,y*6.))*.4;float s=smoothstep(.22,.78,n)*exp(-pow(max(y,-y*.5)*2.9,1.6))*(.5+.5*exp(-pow((q.x-uPos.x)*.7,2.)));c=mix(c,mix(vec3(.34,.20,.60),vec3(.90,.82,1.),uAcik),s*.85*uIsik[2]);}
#endif
#if TEMA==4
 if(uKut>=0.)c=min(c+fisek(q)*texture(uS,u).a*mix(1.,.6,uAcik),1.);
#endif
#if TEMA!=0&&TEMA!=5
 if(uKis>0.){float I=havaIsik(q);vec4 s=hava(q,1,4),t=hava(q,0,1);s.a*=texture(uS,u).a;
#if TEMA==1
  vec3 r=vec3(.75,.86,1.)*I;c=mix(c,mix(min(c+r*1.1,1.),vec3(1),uAcik),clamp(s.a*mix(.9,.75,uAcik),0.,1.));c=mix(c,mix(min(c+r,1.),vec3(1),uAcik),clamp(t.a*.8,0.,1.));
#elif TEMA==2||TEMA==8
  c=min(c+(s.rgb*s.a+t.rgb*t.a*.6)*I*mix(1.,.5,uAcik),1.);
#else
  c=mix(c,s.rgb*mix(I,1.,uAcik),s.a*.92);
#if TEMA==4
  t.a*=texture(uS,u).a;
#endif
  c=mix(c,t.rgb*mix(I,1.,uAcik),t.a*.88);
#endif
 }
#endif
#if TEMA==8
 /* fener: sahne kararır, yalnızca imlecin gösterdiği yer görünür */
 if(uFen.z>0.){float r=length(q-uFen.xy);float k=smoothstep(.52,.10,r);c*=mix(1.,mix(.10,1.25,k),uFen.z);c+=vec3(.10,.075,.04)*k*uFen.z;}
#endif
 o=vec4(min(c,1.),1);}`;
  function prog(FS) {
    var p = gl.createProgram();
    [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(function (x) {
      var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    });
    gl.linkProgram(p); return p;
  }
  var P, P2, yer = {};
  try { P = prog(FS); P2 = prog(FS2); } catch (h) { console.error(h.message); yedek(); return; }
  var yer2 = {}; ['uR', 'uPos', 'uYer', 'uZ', 'uKis', 'uAcik', 'uKar', 'uIsik', 'uRenk', 'uKut', 'uDar', 'uK', 'uFen', 'uOlc', 'uUst'].forEach(function (n) { yer2[n] = gl.getUniformLocation(P2, n); });
  var ara = gl.createTexture(), cerceve = gl.createFramebuffer(), doku = gl.createTexture();
  gl.useProgram(P);
  ['uR', 'uPos', 'uOlc', 'uAci', 'uIsik', 'uSal', 'uAcik', 'uRenk', 'uKar', 'uBos', 'uDar', 'uZ', 'uUst', 'uBay'].forEach(function (n) { yer[n] = gl.getUniformLocation(P, n); });

  /* iç sayfalar kamerayı ve ışığı <body data-sahne='{...}'> ile ayarlar: x, olcek, aci, renk, kar */
  var ayar = JSON.parse(document.body.dataset.sahne || 'null'), giris = document.querySelector('.giris'), gecici = null;
  var RENK = { lol: [1, .66, .2], val: [1, .13, .14], tft: [.5, .26, 1] };
  var d = { aci: [-.34, -.04], hedef: [-.34, -.04], hiz: [0, 0], isik: [0, 0, 0, 0, 0], kar: 0, renk: RENK.lol.slice(), acik: kok.classList.contains('light-mode') ? 1 : 0, sal: 0 };
  if (tema && ayar) { ayar.kar = 0; ayar.renk = null; } /* temada bütün sayfalar aynı ışıktadır */
  if (ayar) { d.aci = ayar.aci.slice(); d.hedef = ayar.aci.slice(); d.kar = ayar.kar || 0; if (ayar.renk) d.renk = ayar.renk.slice(); }
  var durus = d.hedef.slice(), darMq = matchMedia('(max-width: 760px) and (max-aspect-ratio: 3/2), (max-aspect-ratio: 17/20)'); /* style.css ile aynı eşik */
  var kalite = .3, isinma = 1, atla = 0, agir = 0, dondu = false, sirada = 0, piksel = new Uint8Array(4); /* hız uyumu: olc, dondur, uyum */
  var olcu = { w: 0, h: 0 }, bas = 0, son = 0, sure = [], calisiyor = false, hazir = false, istek = 0, durdu = false, zaman = 0;
  var yagis = azHareket ? 0 : 1, kutlama = -1, ustCubuk = document.querySelector('body > .ust');

  function suz() {
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); });
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); });
  }
  function boyut() {
    var k = Math.min(devicePixelRatio || 1, 1.5) * kalite, w = Math.round(tuval.clientWidth * k), h = Math.round(tuval.clientHeight * k);
    if (w !== olcu.w || h !== olcu.h) { tuval.width = olcu.w = w; tuval.height = olcu.h = h; gl.viewport(0, 0, w, h);
      gl.bindTexture(gl.TEXTURE_2D, ara);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      suz();
      gl.bindFramebuffer(gl.FRAMEBUFFER, cerceve);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, ara, 0);
    }
  }
  function gorunur() { return giris.getBoundingClientRect().bottom > 0; }
  function yum(a, b, dt, hiz) { return a + (b - a) * (1 - Math.exp(-dt * hiz)); }

  function ciz(t) {
    var oran = olcu.w / olcu.h, dar = darMq.matches;
    var renk = gecici ? RENK[gecici] : ayar && ayar.renk || RENK.lol;
    var dt = dondu ? 9 : Math.min((t - son) / 1000, .05), kay = dondu ? 0 : scrollY; son = t;
    if (!durdu) zaman += dt;
    var gec = azHareket || durdu ? 9 : (t - bas) / 1000;
    for (var i = 0; i < 5; i++) { /* ışıklar sırayla yanar */
      var x = Math.max(0, Math.min(1, (gec - .25 - [0, .55, .8, 1.1, .3][i]) / .5));
      d.isik[i] = x < 1 ? x * x * (3 - 2 * x) : 1;
    }
    d.kar = yum(d.kar, gecici ? 1 : ayar && ayar.kar || 0, dt, 5);
    for (i = 0; i < 3; i++) d.renk[i] = yum(d.renk[i], renk[i], dt, 5);
    d.acik = yum(d.acik, kok.classList.contains('light-mode') ? 1 : 0, azHareket ? 1 : dt, 8);
    d.sal = azHareket || dondu || tema === 5 ? .3 : Math.sin(zaman * .35);
    if (dondu) { d.aci = durus.slice(); d.hiz = [0, 0]; }
    else for (i = 0; i < 2; i++) { /* ağır bir metal gibi: hafif gecikir, az taşar, oturur */
      d.hiz[i] += ((d.hedef[i] + (azHareket || durdu || tema === 5 ? 0 : Math.sin(zaman * (.5 + i * .17)) * .035) - d.aci[i]) * 42 - d.hiz[i] * 10) * dt;
      d.aci[i] += d.hiz[i] * dt;
    }
    var px = dar ? 0 : oran * (oran > 1.45 ? .44 : .5), py = dar ? .36 : .07, ol = dar ? Math.min(oran * 1.02, .6) : Math.min(.8, oran * .48);
    if (dar && !(ayar && ayar.bos)) { /* üst çubukla başlık arasındaki boşluğa oturur */
      var bas1 = 56 / tuval.clientHeight, son1 = (giris.querySelector('.metin').getBoundingClientRect().top - giris.getBoundingClientRect().top) / tuval.clientHeight;
      py = 1 - (bas1 + son1); ol = Math.min(oran * 1.02, (son1 - bas1) * 1.1, .8);
    }
    if (ayar && !dar) { /* kısa açılış: amblem görünen alana göre yerleşir */
      var g = giris.offsetHeight / tuval.clientHeight;
      px = oran * ayar.x; py = 1 - g * (ayar.y || 1); ol = Math.min(g * ayar.olcek, oran * .48 * Math.max(1, ayar.olcek));
    }
    var ust = 1 - 2 * ustCubuk.offsetHeight / tuval.clientHeight, bay = [0, 0, 0, 0];
    if (tema === 4 && !ayar) { /* bayramda sahne bayrağındır; amblem gösterilmez */
      var alt = dar ? py - ol : 1 - 2 * giris.offsetHeight / tuval.clientHeight, boy = ust - alt, G = Math.min(boy * (dar ? .70 : .64), dar ? oran * 1.66 / 1.5 : Math.min(oran * .66, (oran - px - .05) / .8)); /* uçları ekrandan taşmaz */
      py = alt + boy * (dar ? .07 : .12) + ol * .84; bay = [px + G * .02, ust - G * .17, G, ust - G * .17 - (py - ol * .84) + .012];
    }
    if (dar) { ust += 2 * kay / tuval.clientHeight; bay[1] += 2 * kay / tuval.clientHeight; }
    if (dar) py += 2 * kay / tuval.clientHeight; /* dar ekranda amblem bölümüyle birlikte kayar, yazının altına girmez */
    gl.uniform2f(yer.uR, olcu.w, olcu.h); gl.uniform2f(yer.uPos, px, py); gl.uniform1f(yer.uOlc, ol);
    gl.uniform2f(yer.uAci, d.aci[0], d.aci[1]); gl.uniform1fv(yer.uIsik, d.isik); gl.uniform1f(yer.uSal, d.sal);
    gl.uniform1f(yer.uAcik, d.acik); gl.uniform3fv(yer.uRenk, d.renk); gl.uniform1f(yer.uKar, d.kar); gl.uniform1f(yer.uZ, zaman); gl.uniform1f(yer.uUst, ust); gl.uniform4fv(yer.uBay, bay); gl.uniform1f(yer.uDar, dar ? 1 : 0); gl.uniform1f(yer.uBos, ayar && ayar.bos || tema === 4 && !ayar ? 1 : 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, cerceve); gl.bindTexture(gl.TEXTURE_2D, doku); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.useProgram(P2);
    gl.uniform2f(yer2.uR, olcu.w, olcu.h); gl.uniform2f(yer2.uPos, px, py); gl.uniform1f(yer2.uYer, py - ol * .84); gl.uniform1f(yer2.uZ, zaman); gl.uniform1f(yer2.uKis, durdu ? 0 : yagis); gl.uniform1f(yer2.uDar, dar ? 1 : 0);
    if (kutlama >= 0) { kutlama += dt; if (kutlama > 4.2) kutlama = -1; } gl.uniform1f(yer2.uKut, kutlama);
    gl.uniform1f(yer2.uAcik, d.acik); gl.uniform1f(yer2.uKar, d.kar); gl.uniform1fv(yer2.uIsik, d.isik); gl.uniform3fv(yer2.uRenk, d.renk);
    if (tema === 8) {
      fener[2] = yum(fener[2], fenerAcik ? 1 : 0, dt, 7); gl.uniform3fv(yer2.uFen, fener); gl.uniform1f(yer2.uOlc, ol); gl.uniform1f(yer2.uUst, ust); gl.uniform1i(yer2.uK, 1);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, kabak); gl.activeTexture(gl.TEXTURE0);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, ara); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.useProgram(P);
  }
  /* Hız uyumu. İlk kareler küçük çizilip ölçülür; sahne yavaşsa önce çözünürlük düşer, yetmezse son görünüm tek kare olarak kalır.
     Karar yalnızca kare aralığına değil çizimin gerçek süresine de bakar: pil tasarrufu ya da 30 Hz ekran yavaşlık sayılmaz. */
  function olc() {
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, piksel);
    var a = performance.now(); ciz(son);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, piksel);
    return performance.now() - a;
  }
  function dondur(tam) { /* tam: tam çözünürlükte bir karenin tahmini süresi (ms) */
    dondu = durdu = true; calisiyor = false; kutlama = -1; kok.classList.add('sahne-dondu');
    kalite = Math.max(.5, Math.min(1, Math.sqrt(500 / tam))); boyut(); ciz(performance.now());
  }
  function uyum(fark) { /* sahne donduysa true döner */
    if (atla > 0) { atla--; return false; }
    sure.push(fark);
    if (sure.length < 12 && !(sure.length > 2 && sure.reduce(function (a, b) { return a + b; }) > 600)) return false;
    var orta = sure.sort(function (a, b) { return a - b; })[sure.length >> 1]; sure = [];
    if (orta <= 24) { agir = 0; return false; }
    var ms = olc();
    if (ms < 16 && ms < orta * .5) { atla = 120; return false; } /* yavaşlık sahneden değil */
    if (kalite > .5) { kalite = Math.max(.5, kalite * Math.min(.8, Math.sqrt(17 / Math.max(ms, orta)))); boyut(); atla = 3; return false; }
    if (orta > 45 && ms > 30 && ++agir > 1) { dondur(ms / (kalite * kalite)); return true; }
    return false;
  }
  function dongu(t) {
    if (!hazir || !gorunur() || document.hidden || ((azHareket || durdu) && t - istek > 900)) { calisiyor = false; return; }
    if (isinma) {
      ciz(t);
      if (isinma++ > 2) {
        for (var i = 0, ms = 1e9; i < 4 && ms > 21; i++) ms = Math.min(ms, olc());
        isinma = 0; atla = 3;
        if (ms > 21) { dondur(ms / (kalite * kalite)); return; } /* en düşük çözünürlükte bile akıcı olamaz */
        kalite = 1; boyut(); ciz(t);
      }
    } else { if (uyum(t - son)) return; ciz(t); }
    requestAnimationFrame(dongu);
  }
  function calis() {
    if (dondu) { if (!sirada) sirada = requestAnimationFrame(function (t) { sirada = 0; ciz(t); }); return; }
    istek = performance.now();
    if (!calisiyor && hazir && gorunur()) { calisiyor = true; son = performance.now(); requestAnimationFrame(dongu); } }

  /* Cadılar Bayramı: balkabağı görseli ve fener */
  var kabak = null, fener = [innerWidth > innerHeight ? .7 : 0, .2, 0], fenerAcik = false;
  if (tema === 8) {
    kabak = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, kabak); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); suz();
    var kg = new Image(); kg.onload = function () { gl.bindTexture(gl.TEXTURE_2D, kabak); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, kg); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); calis(); };
    kg.src = '/img/sahne/t_kabak.webp';
    document.addEventListener('fener', function (e) { fenerAcik = e.detail; calis(); });
    ['pointermove', 'pointerdown'].forEach(function (ad) { addEventListener(ad, function (e) { if (e.target.closest && e.target.closest('.fener')) return; fener[0] = (e.clientX * 2 - tuval.clientWidth) / tuval.clientHeight; fener[1] = 1 - 2 * e.clientY / tuval.clientHeight; if (fenerAcik) calis(); }, { passive: true }); });
  }

  var g = new Image();
  g.onload = function () {
    gl.bindTexture(gl.TEXTURE_2D, doku);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, g);
    suz();
    boyut(); bas = performance.now(); hazir = true; calis();
  };
  g.src = '/img/sahne/amblem-3b.webp';

  var bekle = 0;
  addEventListener('resize', function () {
    if (!dondu) { boyut(); calis(); return; }
    clearTimeout(bekle); bekle = setTimeout(function () { boyut(); calis(); }, 200);
  });
  addEventListener('scroll', function () { if (!dondu) calis(); }, { passive: true });
  document.addEventListener('visibilitychange', function () { if (!dondu) calis(); });
  document.addEventListener('mod-degisti', calis);
  document.addEventListener('sahne-renk', function (e) { gecici = e.detail; calis(); }); /* takvim filtresi ışığı değiştirir */
  document.addEventListener('kutla', function () { if (!azHareket && !durdu) { kutlama = 0; calis(); } });
  document.addEventListener('hareket', function (e) { if (dondu) return; durdu = e.detail; d.hedef = durus.slice(); calis(); });
  if (!azHareket) { /* fareyle bakış; dokunmatikte yana sürükleyerek çevrilir */
    addEventListener('pointermove', function (e) {
      if (durdu) return;
      if (e.pointerType !== 'mouse' && !e.target.closest('.giris')) return;
      d.hedef[0] = (e.clientX / innerWidth - .5) * (e.pointerType === 'mouse' ? 1.15 : 1.5) + (ayar ? durus[0] : -.12);
      d.hedef[1] = (e.clientY / innerHeight - .5) * (e.pointerType === 'mouse' ? .7 : .25);
    }, { passive: true });
    ['pointerup', 'pointercancel'].forEach(function (k) {
      addEventListener(k, function (e) { if (e.pointerType !== 'mouse') { d.hedef = durus.slice(); } }, { passive: true });
    });
  }
})();
