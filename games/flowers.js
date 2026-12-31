// The glucose flower, ported from the Android app's FlowerRenderer.kt and ForgetMeNotLayer.kt.
// flower(context, 'bloom' | 'aster' | 'fmn', size, twelve values or nulls)
const C={inr:[0x5A,0x94,0x86],tint:[0xA6,0xCB,0xBE],hi:[0xE3,0xA9,0x4B],lo:[0xD3,0x8A,0x82],ctr:[0xC6,0x8B,0x6E],seed:[0xE8,0xB8,0x5E],core:[0xA9,0x71,0x4F]};
const {sin,cos,PI,max,min,floor}=Math,cl=(v,a,b)=>max(a,min(b,v)),W=[255,255,255],K=[0,0,0];
const bl=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*cl(t,0,1)),css=(c,a=1)=>`rgba(${c.map(v=>v|0)},${a})`,li=(c,t)=>bl(c,W,t),da=(c,t)=>bl(c,K,t);
const LO=3.9,HI=10;
const plen=g=>g<LO?cl(.66+.34*g/LO,.55,1):g<=HI?1:cl(1-(g-HI)/(16-HI)*.28,.66,1);
const pcol=g=>g<LO?bl(C.tint,C.lo,.45+.55*cl((LO-g)/(LO-2.5),0,1)):g<=HI?bl(C.inr,C.tint,(g-LO)/(HI-LO)*.4):bl(C.inr,C.hi,.4+.6*cl((g-HI)/(16-HI),0,1));
function flower(x,geo,s,S){ // draws at 0,0 in s x s
 const c=s/2,b=s*.4,R=(d,f)=>{x.save();x.translate(c,c);x.rotate(d*PI/180);f();x.restore()};
 const sh=(on)=>{x.shadowColor=on?'rgba(63,74,69,.30)':'transparent';x.shadowBlur=on?s*.05*SC:0;x.shadowOffsetY=on?s*.012*SC:0};
 const SC=x.getTransform().a;
 x.save();x.lineWidth=max(.4,s*.006);x.setLineDash([s*.02,s*.03]);x.strokeStyle=css(C.inr,.24);x.beginPath();x.arc(c,c,b*.07+(HI-2.5)/13.5*b*.93,0,7);x.stroke();x.restore();
 if(!S.some(v=>v!=null))return;
 const rg=(col,r,a)=>{const g=x.createRadialGradient(0,0,0,0,0,max(1,r));g.addColorStop(0,css(li(col,.3),a));g.addColorStop(.55,css(col,a));g.addColorStop(1,css(da(col,.16),a));return g};
 const layer=(n,sc,rot,wf,al)=>{for(let i=0;i<n;i++){const m=S[floor(i*12/n)];if(m==null)continue;const len=b*sc*plen(m),w=b*.3*wf,k=sin(m*2.3+i)*.5*w,L=len*(1+sin(m*.9+i*3)*.05);
  R(rot+i/n*360+sin(m*1.1+i*2)*3.5,()=>{x.beginPath();x.moveTo(0,0);x.bezierCurveTo(-w,-L*.4,-w*.5+k,-L*.93,0,-L);x.bezierCurveTo(w*.5+k,-L*.93,w,-L*.4,0,0);x.fillStyle=rg(pcol(m),len,al/255);sh(sc>=1);x.fill();sh(0);x.strokeStyle='rgba(255,255,255,.18)';x.lineWidth=b*.012;x.beginPath();x.moveTo(0,-len*.18);x.lineTo(0,-len*.9);x.stroke()})}};
 const dot=(px,py,r,f)=>{x.fillStyle=f;x.beginPath();x.arc(px,py,r,0,7);x.fill()};
 const centre=()=>R(0,()=>{dot(0,0,s*.072,css(C.ctr));for(let k=0;k<9;k++){const a=k/9*2*PI+.3;dot(cos(a)*s*.042,sin(a)*s*.042,s*.016,css(C.seed))}dot(0,0,s*.028,css(C.core))});
 const G={
 bloom(){layer(12,1,0,1,235);layer(12,.62,15,.78,242);centre()},
 aster(){layer(40,1,0,.26,205);layer(28,.72,5,.26,230);centre()},
 fmn(){for(let i=0;i<5;i++){const v=S.slice(floor(i*12/5),floor((i+1)*12/5)).filter(q=>q!=null);if(!v.length)continue;const m=v.reduce((a,q)=>a+q)/v.length,sd=m+i*1.7,L=b*plen(m)*(1+sin(sd*.9+i*3)*.05),w=b*.57*(1+sin(sd*1.6+i)*.08),k=sin(sd*2.3+i)*.35*w,sy=-L*(.9+sin(sd*1.2+i*2)*.07),n=sin(sd*3.1+i*5)>.55;
  R(i*72+sin(sd*1.1+i*2)*3,()=>{x.beginPath();x.moveTo(0,0);x.bezierCurveTo(-w,-L*.3,-w*.92+k,sy,-w*.1,-L);x.quadraticCurveTo(k*.4,-L+(n?L*.06:-L*.02),w*.1,-L);x.bezierCurveTo(w*.92+k,sy,w,-L*.3,0,0);const g=x.createLinearGradient(0,0,0,-L);g.addColorStop(.12,css(pcol(min(...v)),.92));g.addColorStop(.55,css(pcol(m),.92));g.addColorStop(.95,css(pcol(max(...v)),.92));x.fillStyle=g;sh(1);x.fill();sh(0)})}
  R(0,()=>{dot(0,0,s*.095,css(C.seed));dot(0,0,s*.04,css(da(C.seed,.25)))})},
 };G[geo]();}
function rnd(n){let t=(n+0x6D2B79F5)|0;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}
