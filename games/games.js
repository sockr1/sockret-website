// In range and Grow a day, the two games on /games/. No libraries, no server: progress stays in
// the visitor's own browser. Neither game shows glucose numbers or mentions insulin, on purpose.
// To tune how hard In range is: gap(), speed() and the g (push) values in EV.
{
const $=i=>document.getElementById(i),VH=600;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
// x is the canvas being drawn on: the stage, or a picture on the chooser
let x,geo='bloom',mode=0,vw=360,state='ready',playing=false,overAt=0,last=0,acc=0;
const L=t=>t[document.body.classList.contains('sv')?1:0];
const store=(k,v)=>{try{if(v===undefined)return localStorage.getItem('sockret-game-'+k);localStorage.setItem('sockret-game-'+k,v)}catch(e){return null}};
const hhmm=h=>{h=((h%24)+24)%24;const m=floor(h*60/10)*10;return String(floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
const rand=(a,b)=>a+Math.random()*(b-a),EMPTY=()=>Array(12).fill(null);
const count=S=>S.filter(v=>v!=null).length;

// ---------- scenery, shared: one day of sky, sun, moon and hills ----------
const SKY=[[0,'2B2440','55456B'],[4.5,'33294C','7A6490'],[6.5,'8E7BA8','F3CDB9'],[9,'BFDAD8','F7EDE0'],[15,'B9D8D6','F5F0EB'],[18.5,'A58BB0','F2BE9A'],[21,'4A3A60','9B7A9C'],[24,'2B2440','55456B']].map(([h,a,b])=>[h,...[a,b].map(s=>[0,2,4].map(i=>parseInt(s.substr(i,2),16)))]);
function sky(h){h=((h%24)+24)%24;let i=0;while(i<SKY.length-2&&SKY[i+1][0]<=h)i++;const a=SKY[i],b=SKY[i+1],t=(h-a[0])/(b[0]-a[0]);return[bl(a[1],b[1],t),bl(a[2],b[2],t)]}
const HILL=[74,140,122],INK=[61,50,64];
function scene(h,sc){
 const [a,b]=sky(h),H=((h%24)+24)%24,g=x.createLinearGradient(0,0,0,VH*.85);g.addColorStop(0,css(a));g.addColorStop(1,css(b));x.fillStyle=g;x.fillRect(0,0,vw,VH);
 const nt=cl(H<12?(6-H)/1.5:(H-19.5)/1.5,0,1);
 if(nt)for(let i=0;i<40;i++){x.fillStyle=`rgba(255,250,235,${nt*(.3+.5*rnd(i))})`;x.beginPath();x.arc(rnd(i+50)*vw,rnd(i+99)*330,.7+rnd(i+7)*1.2,0,7);x.fill()}
 const orb=(t,r,c,gl)=>{if(t<0||t>1)return;const X=vw*(.08+.84*t),Y=330-sin(t*PI)*250,q=x.createRadialGradient(X,Y,r*.6,X,Y,r*3.2);q.addColorStop(0,gl);q.addColorStop(1,'rgba(255,240,210,0)');x.fillStyle=q;x.fillRect(X-r*3.3,Y-r*3.3,r*6.6,r*6.6);x.fillStyle=c;x.beginPath();x.arc(X,Y,r,0,7);x.fill()};
 orb((H-5.5)/15,30,'#FBE3B0','rgba(251,215,150,.55)');orb(((H+24-20)%24)/10,20,'#F4EEDD','rgba(230,220,250,.3)');
 const light=1-nt*.55;
 [[.62,400,34,.12],[.38,455,30,.25],[.12,520,22,.5]].forEach(([mx,y,am,sp],k)=>{const o=sc*sp;x.fillStyle=css(bl(da(HILL,1-light),b,mx));x.beginPath();x.moveTo(0,VH);for(let X=0;X<=vw+12;X+=12){const w=(X+o)*.011*(1+k*.35);x.lineTo(X,y+sin(w)*am+sin(w*2.3+k)*am*.35)}x.lineTo(vw+12,VH);x.fill()});
 // a strip of meadow stems closest to us
 const o=sc*.8,st=34;for(let i=floor(o/st);i*st<o+vw+40;i++){const X=i*st-o+rnd(i)*20,ht=16+rnd(i+31)*26,by=VH;x.strokeStyle=css(da(HILL,.25+nt*.35));x.lineWidth=2;x.beginPath();x.moveTo(X,by);x.quadraticCurveTo(X+4,by-ht*.6,X+2,by-ht);x.stroke();const c=[[227,169,75],[211,138,130],[166,203,190],[196,176,214]][floor(rnd(i+77)*4)];x.fillStyle=css(da(c,nt*.45));for(let p=0;p<5;p++){x.beginPath();x.arc(X+2+cos(p*1.257)*3.6,by-ht+sin(p*1.257)*3.6,3,0,7);x.fill()}x.fillStyle=css(da([250,240,220],nt*.4));x.beginPath();x.arc(X+2,by-ht,2.2,0,7);x.fill()}
}
// The figure from the Sockret logo, held up by its flowers
function figure(px,py,tilt,flap,dark,walk){
 x.save();x.translate(px,py);x.rotate(tilt);x.lineCap='round';x.lineJoin='round';const ink=dark?'#F1E9F6':'#5C4A6E',sw=sin(walk||0)*5;
 const L=(...p)=>{x.beginPath();p.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.stroke()};
 x.strokeStyle='#4A8C7A';x.lineWidth=2.4;L([-3,3],[-1,-12]);
 x.strokeStyle=ink;x.lineWidth=2.8;L([-3,3],[3,10],[8,14]);L([8,13],[7,22]);L([7,22],[2+sw,32]);L([7,22],[11-sw,32]);
 x.fillStyle=dark?'#4A3A60':'#F7F1EC';x.beginPath();x.arc(9,6.5,5.6,0,7);x.fill();x.stroke();
 const f=1+flap*.28;[[-9,-14,5.2,'#D5C5D9','#5C4A6E'],[8,-15,5.4,'#C5D8D1','#2E5E50'],[-1,-11,6,'#E3BFBF','#8E4A48'],[-1,-20,5.2,'#F0D49E','#8F6A1C']].forEach(([a,b,r,c,s])=>{x.fillStyle=c;x.strokeStyle=s;x.lineWidth=1.6;x.beginPath();x.arc(a*f,(b+12)*f-12,r*f,0,7);x.fill();x.stroke();x.fillStyle='#FFF9F0';x.beginPath();x.arc(a*f,(b+12)*f-12,r*.38,0,7);x.fill()});
 x.restore()}
function chip(t,X,Y,al=1,sz=15){x.save();x.globalAlpha=al;x.font=`600 ${sz}px 'Noto Sans',sans-serif`;const w=x.measureText(t).width+24;X=cl(X,w/2+8,vw-w/2-8);x.fillStyle='rgba(251,248,245,.94)';x.beginPath();x.roundRect(X-w/2,Y-16,w,32,16);x.fill();x.fillStyle='#3D3240';x.textAlign='center';x.textBaseline='middle';x.fillText(t,X,Y+1);x.restore()}

// ---------- game 1: In range ----------
const STEP=205,GATES=36,PH=STEP*GATES/24,PW=56;
const EV=[ // from, to, push (negative floats up), words, what to say if it ends here
 {a:7.5,b:10,g:-300,t:['Breakfast. You float up.','Frukost. Du stiger.'],d:['Breakfast does that.','Sådan är frukosten.']},
 {a:10.6,b:12.8,g:380,t:['A brisk walk. You sink faster.','Rask promenad. Du sjunker snabbare.'],d:['It was only a walk.','Det var bara en promenad.']},
 {a:14,b:16.6,bob:1,t:['Stress. Nothing holds still.','Stress. Inget står still.'],d:['Stress gets everyone.','Stressen rår på alla.']},
 {a:17.3,b:18.6,lost:1,t:['Signal lost.','Signalen är borta.'],d:['You couldn\'t even see it.','Du såg det inte ens.']},
 {a:19.5,b:21,t:['Pizza. Nothing happens.','Pizza. Ingenting händer.'],d:['And the pizza hasn\'t even started.','Och pizzan har inte ens börjat.']},
 {a:21.3,b:23.2,g:-340,t:['There\'s the pizza.','Där kom pizzan.'],d:['Pizza. Always the pizza.','Pizzan. Alltid pizzan.']},
 {a:23.7,b:28,dark:1,t:['Lights out.','Natten är mörk.'],d:['Nobody saw it coming.','Ingen såg det komma.']},
 {a:28.3,b:29.9,g:-280,t:['Dawn. Up you go.','Gryning. Upp med dig.'],d:['So close to morning.','Så nära morgonen.']}];
let A;
function newA(day=1){A={day,y:270,v:0,dist:0,t:0,flap:0,S:EMPTY(),sum:0,n:0,done:0,trail:[],bits:[],gates:[],passed:0,kick:0};let c=290;for(let i=0;i<GATES;i++){const m=95+gap(i)/2;let n;do n=rand(m,VH-m-10);while(Math.abs(n-c)>185||Math.abs(n-c)<30);c=n;A.gates.push(n)}}
const gap=i=>(A.day>1?142:172-30*min(1,i/26));
const speed=()=>(A.day>1?188+8*(A.day-2):158+24*min(1,A.passed/26));
const gx=i=>330+i*STEP,hr=()=>6+cl((A.dist-330+STEP/2)/PH,0,24);
const evNow=h=>EV.find(e=>h>=e.a&&h<e.b);
const gy=i=>{const h=6+(i+.5)*24/GATES,e=evNow(h);return A.gates[i]+(e&&e.bob?sin(A.t*2.3+i*1.7)*26:0)};
function flapA(){A.v=-400;A.flap=1}
const mmol=y=>cl(14.2-(y/VH)*12.2,2.6,14.5);
function stepA(dt){
 A.t+=dt;const h=hr(),e=evNow(h);A.v=min(A.v+(1420+(e&&e.g||0))*dt,560);A.y+=A.v*dt;A.dist+=speed()*dt;A.flap=max(0,A.flap-dt*5);
 if(A.dist>330-STEP/2){A.sum+=mmol(A.y)*dt;A.n+=dt}
 A.trail.push([A.dist,A.y,e&&e.lost]);if(A.trail.length>420)A.trail.shift();
 // two circles, the bouquet and the body, a little smaller than drawn so a near miss is a miss
 const hit=(ox,oy,r)=>{const X=A.dist+ox,Y=A.y+oy;if(Y-r<0)return 1;if(Y+r>VH-6)return -1;for(let i=max(0,A.passed-1);i<min(GATES,A.passed+2);i++){const l=gx(i)-PW/2,q=X-cl(X,l,l+PW),c=gy(i),g=gap(i)/2;if(Math.abs(q)>=r)continue;const d=Math.sqrt(r*r-q*q)*.92;if(Y-d<c-g)return 1;if(Y+d>c+g)return -1}return 0};
 const k=hit(-1,-14,10)||hit(6,20,8);
 while(A.passed<GATES&&A.dist>gx(A.passed)+PW/2+8){A.passed++;if(A.passed%3==0){A.S[(2+A.passed/3)%12]=A.sum/A.n;A.sum=A.n=0;A.done++;paint()}}
 if(k)return k>0?'high':'low';if(A.passed==GATES&&A.dist>gx(GATES-1)+STEP*.6)return'won'}
function pillar(X,y0,y1,c,up){const w=PW,g=x.createLinearGradient(X,0,X+w,0);g.addColorStop(0,css(li(c,.35)));g.addColorStop(.35,css(c));g.addColorStop(1,css(da(c,.2)));x.fillStyle=g;x.beginPath();x.roundRect(X,y0,w,y1-y0,up?[0,0,20,20]:[20,20,0,0]);x.fill();
 // small blossom on the tip, so it reads as something grown
 const ty=up?y1-20:y0+20;x.fillStyle='rgba(255,250,242,.8)';for(let p=0;p<5;p++){x.beginPath();x.arc(X+w/2+cos(p*1.257-1.57)*6,ty+sin(p*1.257-1.57)*6,4.6,0,7);x.fill()}x.fillStyle=css(da(c,.3));x.beginPath();x.arc(X+w/2,ty,3.4,0,7);x.fill()}
function drawA(){
 const h=hr(),e=evNow(h),px=min(vw*.3,210),o=A.dist-px,H=h%24,dk=H<5||H>20.5;scene(h,A.dist);
 for(let i=0;i<GATES;i++){const X=gx(i)-o-PW/2;if(X<-PW||X>vw)continue;const c=gy(i),g=gap(i)/2;pillar(X,-20,c-g,C.hi,1);pillar(X,c+g,VH+4,C.lo,0)}
 for(let i=A.trail.length-1;i>=0;i-=14){const[d,y,l]=A.trail[i];if(l||d-o<0)continue;x.fillStyle=dk?'rgba(240,232,246,.75)':'rgba(92,74,110,.55)';x.beginPath();x.arc(d-o,y+4,2.6,0,7);x.fill()}
 // signal lost: a faint outline that blinks, and every tap shows you for a moment
 if(state!='dead'&&state!='over'){const lost=e&&e.lost&&state=='play',al=lost?max(.25,A.flap,A.t%.8<.25?.7:0):1;if(al){x.globalAlpha=al;figure(px,A.y,cl(A.v/1500,-.25,.35),A.flap,dk);x.globalAlpha=1}}
 const n=EV.find(q=>q.dark);if(h>n.a-.5&&h<n.b+.5){const al=cl(min(h-n.a+.5,n.b+.5-h),0,1)*.95,g=x.createRadialGradient(px+45,A.y,70,px+45,A.y,215);g.addColorStop(0,'rgba(26,20,40,0)');g.addColorStop(1,`rgba(26,20,40,${al})`);x.fillStyle=g;x.fillRect(0,0,vw,VH)}
 for(const b of A.bits){x.save();x.translate(px+b.x,b.y);x.rotate(b.r);x.globalAlpha=max(0,b.l);x.fillStyle=b.c;x.beginPath();x.ellipse(0,0,8,4,0,0,7);x.fill();x.restore()}
 if(state=='play'){const s=EV.find(q=>h>q.a-.6&&h<q.a+1.1);if(s)chip(L(s.t),vw/2,34);else if(A.day==1&&A.dist<200)chip(L(['Tap to float','Tryck för att flyga']),vw/2,34)}}

// ---------- game 2: Grow a day ----------
const SEC=4,PXH=78,DELAY=.75,SPREAD=1.1,GYB=385,BASE=440; // 4 seconds an hour, a nudge lands 3 seconds later
let B;
function newB(){const j=()=>rand(.85,1.15);B={h:6,v:6.4,S:EMPTY(),sum:0,n:0,in:0,all:0,tr:[],nud:[],ev:[
 [7.3,2,4.6,['Breakfast','Frukost']],[10,1.8,-3.4,['Walk','Promenad']],[12.3,2,4.2,['Lunch','Lunch']],[15+rand(-.4,.6),1.6,3.2,['Stress','Stress'],1],[17,1.6,-3,['Bike home','Cykla hem']],[19,1.6,3,['Pizza','Pizza']],[21.6+rand(-.3,.4),2.2,4.2,['More pizza','Mer pizza'],1],[24.3+rand(-.4,.8),2.2,-3.6,['Restless night','Orolig natt'],1],[27.6,2.2,3.2,['Dawn','Gryning']]].map(([a,d,s,t,hid])=>({a,d,s:s*j(),t,hid})),w:rand(0,6)}}
const bump=(h,a,d)=>h<a||h>a+d?0:2/d*sin(PI*(h-a)/d)**2;
const vy=v=>GYB-(v-2.2)/13*(GYB-24);
function nudge(d){if(state!='play'||mode!=1)return;B.nud.push({a:B.h+DELAY-SPREAD*.15,d:SPREAD,s:d*1.7})}
function stepB(dt){const dh=dt/SEC,h=B.h;let r=.35*sin(h*1.9+B.w)+.25*sin(h*3.7+B.w*2);for(const e of B.ev)r+=e.s*bump(h,e.a,e.d);for(const n of B.nud)r+=n.s*bump(h,n.a,n.d);
 // soft floor and ceiling: a messy day still goes on
 if(r>0)r*=cl((14.8-B.v)/2,0,1);else r*=cl((B.v-2.5)/.9,0,1);B.v+=r*dh;const slot=floor((h-6)/2);B.h+=dh;B.sum+=B.v*dt;B.n+=dt;B.all+=dt;if(B.v>=LO&&B.v<=HI)B.in+=dt;
 if(!B.tr.length||B.h-B.tr[B.tr.length-1][0]>.04)B.tr.push([B.h,B.v]);
 if(floor((B.h-6)/2)>slot){B.S[(3+slot)%12]=B.sum/B.n;B.sum=B.n=0;paint()}
 if(B.h>=30)return'won'}
function drawB(){const nx=vw*.36,X=h=>nx+(h-B.h)*PXH,H=B.h%24,dk=H<5.5||H>20;scene(B.h,B.h*PXH);
 const y1=vy(HI),y2=vy(LO);x.fillStyle=dk?'rgba(166,203,190,.24)':'rgba(255,255,255,.42)';x.fillRect(0,y1,vw,y2-y1);x.strokeStyle=dk?'rgba(200,228,218,.6)':'rgba(74,140,122,.6)';x.lineWidth=1.5;x.setLineDash([5,6]);for(const y of[y1,y2]){x.beginPath();x.moveTo(0,y);x.lineTo(vw,y);x.stroke()}x.setLineDash([]);
 // the lane shows every push, theirs and yours, on its way to the now line
 x.fillStyle=dk?'rgba(36,28,52,.82)':'rgba(251,248,245,.86)';x.fillRect(0,BASE-50,vw,100);x.strokeStyle=dk?'rgba(255,255,255,.35)':'rgba(61,50,64,.35)';x.beginPath();x.moveTo(0,BASE);x.lineTo(vw,BASE);x.stroke();
 const lump=(a,d,s,c,k)=>{x.fillStyle=c;x.beginPath();for(let i=0;i<=20;i++)x.lineTo(X(a+d*i/20),BASE-sin(PI*i/20)**2*s*k);x.fill()};
 const seen=B.ev.filter(e=>!(e.hid&&B.h<e.a-.15||X(e.a+e.d)<0||X(e.a)>vw));
 for(const e of seen){lump(e.a,e.d,e.s,css(e.s>0?C.hi:C.lo),9)}
 for(const n of B.nud)lump(n.a,n.d,n.s,dk?'rgba(205,188,224,.9)':'rgba(92,74,110,.8)',15);
 for(const e of seen){x.font="600 14px 'Noto Sans',sans-serif";x.textAlign='center';x.fillStyle=dk?'#F1EAF3':'#3D3240';x.fillText(L(e.t),X(e.a+e.d/2),e.s>0?BASE+43:BASE-34)}
 x.strokeStyle=dk?'rgba(255,255,255,.55)':'rgba(61,50,64,.45)';x.lineWidth=1.5;x.beginPath();x.moveTo(nx,24);x.lineTo(nx,BASE+50);x.stroke();
 x.lineCap='round';x.lineWidth=6;for(let i=1;i<B.tr.length;i++){const[a,v]=B.tr[i-1],[b,w]=B.tr[i];if(X(b)<-5)continue;x.strokeStyle=css(da(pcol(w),dk?0:.08));x.beginPath();x.moveTo(X(a),vy(v));x.lineTo(X(b),vy(w));x.stroke()}
 figure(nx+1,vy(B.v)-35,0,0,dk,state=='play'&&!calm?B.h*20:0.6);
 if(state=='play'&&B.h<7.2)chip(L(['Nudges land a little later. Plan ahead.','Knuffarna landar lite senare. Tänk framåt.']),vw/2,30,1,14)}

// ---------- shell: choosing, playing, ending, sharing ----------
const NAME=[['In range','Inom målet'],['Grow a day','Odla en dag']],HASH=['#in-range','#grow-a-day'];
const cv=$('cv'),stageX=cv.getContext('2d');x=stageX;
const SAMPLE=[6,5.6,5.1,7,8.6,7.2,6.4,3.4,9.2,11.8,6.6,5.8];
let shown=null; // what the end card says, kept so it can be shared
function flowerOn(id,S){const c=$(id),s=c.getBoundingClientRect().width;if(!s)return;const d=min(3,devicePixelRatio||1);c.width=c.height=s*d;const q=c.getContext('2d');q.scale(d,d);flower(q,geo,s,S)}
const petals=n=>L([`${n} of 12 petals`,`${n} av 12 kronblad`]);
function paint(){if(state=='picture')return;const S=(mode?B:A).S;flowerOn('fl',S);$('note').textContent=petals(count(S))+(!mode&&A.day>1?L([`, day ${A.day}`,`, dag ${A.day}`]):'');best()}
function best(){const e=$('best'),v=+store(mode?'grow':'range')||0;e.textContent='';if(!v)return;const b=document.createElement('b');
 const d=floor(v/GATES);b.textContent=mode?`${v}/12`:d?L([`${d} ${d>1?'days':'day'}`,`${d} ${d>1?'dagar':'dag'}`]):hhmm(6+v*24/GATES);
 e.append(mode?L(['Best','Bäst']):L(['Furthest','Längst']),b)}
function card(title,text,button,S,share){$('ot').textContent=title;$('op').textContent=text;$('go').textContent=button;const some=count(S)>0;$('after').hidden=!share;$('share').hidden=$('big').hidden=!some;$('geos').hidden=!!share;$('over').hidden=false;$('panel').scrollTop=0;shown=share?{title,share,S}:null;flowerOn('big',S);overAt=performance.now()}
function ready(){state='ready';$('nudge').hidden=!mode;$('gname').textContent=L(NAME[mode]);mode?newB():newA();paint();
 mode?card(L(NAME[1]),L(['Keep the line in the band from morning to morning. Every nudge lands a few seconds late. You can\'t lose, a messy day still grows a flower.','Håll linjen i bandet från morgon till morgon. Varje knuff landar några sekunder senare. Du kan inte förlora, en rörig dag blir också en blomma.']),L(['Start the day','Börja dagen']),SAMPLE)
 :card(L(NAME[0]),L(['Tap to float. Touch nothing. Each petal is two hours of the day. Get to morning and the flower is whole.','Tryck för att flyga. Nudda ingenting. Varje kronblad är två timmar av dagen. Nå morgonen så är blomman hel.']),L(['Start','Starta']),SAMPLE)}
function start(day=1){mode?newB():newA(day);state='play';$('over').hidden=true;acc=0;if(!mode)flapA();paint();cv.focus({preventScroll:true})}
function endA(r){const pos=A.passed+(A.day-1)*GATES;if(pos>(+store('range')||0))store('range',pos);const h=hr(),e=evNow(h),n=count(A.S);
 if(r=='won'){state='over';A.won=1;paint();card(L(['You grew a whole day','Du odlade en hel dag']),L(['Morning to morning, every petal. Tomorrow is faster.','Från morgon till morgon, varje kronblad. I morgon går det fortare.']),L(['Start day '+(A.day+1),'Börja dag '+(A.day+1)]),A.S,L(['I grew a whole day in Sockret\'s In range. Your turn.','Jag odlade en hel dag i Sockrets Inom målet. Din tur.']));return}
 state='dead';const cs=['#D5C5D9','#C5D8D1','#E3BFBF','#F0D49E'];if(!calm)for(let i=0;i<22;i++)A.bits.push({x:0,y:A.y-12,vx:rand(-170,170),vy:rand(-260,60),r:rand(0,6),l:1.2,c:cs[i%4]});
 const a=A;setTimeout(()=>{if(state!='dead'||A!=a||!playing)return;state='over';paint();const t=hhmm(h);
  card(r=='high'?L([`Too high at ${t}`,`För högt klockan ${t}`]):L([`Too low at ${t}`,`För lågt klockan ${t}`]),(e?L(e.d)+' ':'')+(n?petals(n)+'.':L(['The first petal opens at 08:00.','Det första kronbladet slår ut 08:00.'])),L(['Try again','Försök igen']),A.S,L([`I got to ${t} in Sockret's In range. Your turn.`,`Jag kom till ${t} i Sockrets Inom målet. Din tur.`]))},calm?200:650)}
function endB(){state='over';const good=B.S.filter(v=>v>=LO&&v<=HI).length,p=B.in/B.all;if(good>(+store('grow')||0))store('grow',good);paint();
 const hi=B.S.filter(v=>v>HI).length,lo=B.S.filter(v=>v<LO).length;
 card(p>.88?L(['A calm day','En lugn dag']):p>.6?L(['A pretty good day','En rätt bra dag']):hi>lo?L(['A golden sort of day','En gyllene dag']):L(['A rosy sort of day','En rosa dag']),
  L([`${good} of 12 petals in range. `,`${good} av 12 kronblad inom målet. `])+(good<12?L(['Amber ran high, rose ran low. It still grew.','Bärnsten var högt, rosa var lågt. Den växte ändå.']):L(['Every petal is teal.','Varje kronblad är turkost.'])),L(['Grow another','Odla en till']),B.S,L(['I grew a day in Sockret. What does yours look like?','Jag odlade en dag i Sockret. Hur ser din ut?']))}
function go(){if(state=='play'||state=='dead'||performance.now()-overAt<350)return;start(!mode&&state=='over'&&A.won?A.day+1:1)}

// The picture is drawn here and handed to the phone's share sheet, or saved where there is none
async function share(){if(!shown)return;const s=shown,c=document.createElement('canvas');c.width=1080;c.height=1350;const keep=[x,vw];
 try{await document.fonts.load("600 84px 'Noto Serif'")}catch(e){}
 x=c.getContext('2d');vw=480;x.scale(2.25,2.25);scene(10,900);[x,vw]=keep;const q=c.getContext('2d');q.setTransform(1,0,0,1,0,0);
 q.fillStyle='rgba(251,248,245,.93)';q.beginPath();q.roundRect(90,110,900,1010,60);q.fill();q.save();q.translate(210,140);flower(q,geo,660,s.S);q.restore();
 q.textAlign='center';q.fillStyle='#3D3240';let z=76;do q.font=`600 ${z}px 'Noto Serif',Georgia,serif`;while(q.measureText(s.title).width>800&&(z-=4)>30);q.fillText(s.title,540,920);
 q.fillStyle='#6C6074';q.font="400 40px 'Noto Sans',sans-serif";q.fillText(L(NAME[mode]),540,990);q.fillStyle='#5C4A6E';q.font="600 40px 'Noto Sans',sans-serif";q.fillText('sockret.app/games',540,1062);
 const blob=await new Promise(r=>c.toBlob(r,'image/png'));if(!blob)return;const f=new File([blob],'sockret-flower.png',{type:'image/png'}),d={files:[f],text:s.share+' https://sockret.app/games/'};
 if(navigator.canShare&&navigator.canShare(d)&&matchMedia('(pointer:coarse)').matches){try{await navigator.share(d);return}catch(e){if(e.name=='AbortError')return}}
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}

function size(){const r=$('stage').getBoundingClientRect();if(!r.height)return;const d=min(2,devicePixelRatio||1);cv.width=r.width*d;cv.height=r.height*d;vw=r.width/r.height*VH}
function render(){if(!cv.height)return;const k=cv.height/VH;x.setTransform(k,0,0,k,0,0);mode?drawB():drawA()}
let clock='';
function frame(now){if(!playing)return;const dt=min(.05,(now-last)/1000||0);last=now;
 if(state=='play'){acc+=dt;while(acc>1/120&&state=='play'){acc-=1/120;const r=mode?stepB(1/120):stepA(1/120);if(r)mode?endB():endA(r)}}
 if(state=='dead')for(const b of A.bits){b.x+=b.vx*dt;b.y+=b.vy*dt;b.vy+=420*dt;b.r+=dt*4;b.l-=dt*1.4}
 const t=hhmm(mode?B.h:hr());if(t!=clock)$('clock').textContent=clock=t;render();requestAnimationFrame(frame)}

// The pictures on the chooser are the games themselves, stopped mid-play
function picture(id,m){const c=$(id),r=c.getBoundingClientRect();if(!r.width)return;const keep=[x,vw,mode,state,A,B],d=min(2,devicePixelRatio||1);c.width=r.width*d;c.height=r.height*d;
 x=c.getContext('2d');vw=r.width/r.height*VH;mode=m;state='picture';
 if(m){newB();B.ev=B.ev.filter(e=>!e.hid);B.w=1;while(B.h<11.4){const e=B.nud;if(!e.length&&B.h>7.2||e.length==1&&B.h>7.9)e.push({a:B.h+DELAY,d:SPREAD,s:-1.7});stepB(1/60)}B.nud.push({a:12.1,d:SPREAD,s:-1.7})}
 else{newA();A.gates=A.gates.map((_,i)=>300+sin(i*2.1+.6)*95);A.passed=5;for(A.dist=700;A.dist<gx(5)-70;A.dist+=1.4){A.y=300+sin((A.dist-330)/STEP*2.1+.6)*95+sin(A.dist*.045)*16;A.trail.push([A.dist,A.y])}A.v=-250;A.flap=.6}
 const k=c.height/VH;x.setTransform(k,0,0,k,0,0);m?drawB():drawA();[x,vw,mode,state,A,B]=keep}
const pictures=()=>{picture('p0',0);picture('p1',1)};

function route(){const m=HASH.indexOf(location.hash),was=playing;playing=m>=0;document.body.classList.toggle('playing',playing);$('play').hidden=!playing;$('choose').inert=playing;
 if(playing){mode=m;size();ready();if(!was){last=performance.now();requestAnimationFrame(frame)}$('go').focus({preventScroll:true})}else pictures()}
const flowers=()=>{for(const b of $('geos').children)b.setAttribute('aria-pressed',b.dataset.g==geo)};
$('geos').onclick=e=>{e.stopPropagation();const b=e.target.closest('button');if(!b)return;const g=b.dataset.g;geo=g;store('flower',g);flowers();paint();flowerOn('big',shown?shown.S:SAMPLE)};
$('after').onclick=e=>e.stopPropagation();$('share').onclick=share;
cv.addEventListener('pointerdown',e=>{e.preventDefault();if(state=='play'&&!mode)flapA()});
$('over').onclick=go;$('up').onpointerdown=()=>nudge(1);$('dn').onpointerdown=()=>nudge(-1);
// a nudge button used from the keyboard arrives as a click with no pointer
$('up').onclick=e=>{if(!e.detail)nudge(1)};$('dn').onclick=e=>{if(!e.detail)nudge(-1)};
addEventListener('keydown',e=>{if(!playing||e.repeat)return;if(e.key=='Escape'){location.hash='';return}
 if(mode&&(e.key=='ArrowUp'||e.key=='ArrowDown')){e.preventDefault();nudge(e.key=='ArrowUp'?1:-1);return}
 if(e.target.closest('button,a')||![' ','ArrowUp','Enter'].includes(e.key))return;e.preventDefault();state=='play'?mode||flapA():go()});
new ResizeObserver(()=>{if(playing){size();render()}else pictures()}).observe(document.documentElement);
new ResizeObserver(()=>{if(playing){size();render()}}).observe($('stage'));
addEventListener('hashchange',route);addEventListener('langchange',pictures);
geo=['bloom','aster','fmn'].includes(store('flower'))?store('flower'):'bloom';flowers();route();
document.fonts&&document.fonts.ready.then(()=>playing||pictures());
}
