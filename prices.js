// 가격 한 곳: 홈페이지와 결제 확인 서버(api/toss-confirm.js)가 같이 씀
(function(g){
const LIFT={wd:{4:81000,6:87000},we:{4:96000,6:105000}};
const RENT={4:20000,6:30000};
// 패키지 판매가 = 대표 요금표. 야간은 4시간만. 정가 = 리조트 정상 리프트권 + 장비 단품 (+ 고급의류 단품)
const PK={full:{n:{4:81000},wd:{4:84900,6:98900},we:{4:94900,6:111900}},gear:{n:{4:73000},wd:{4:81000,6:91000},we:{4:92000,6:104000}}};
const ITEMS=[
 {id:"lift",grp:0,pk:"full",name:"장비+고급의류+리프트권",stamp:"파격가",limit:5,hook:[]},
 {id:"liftg",grp:0,pk:"gear",name:"장비+리프트권",hook:[]},
 {id:"pkg",grp:1,name:"장비+고급의류",price:RENT,stamp:"파격가",hook:[["25/26","신상"]]},
 {id:"gear",grp:1,name:"스키·보드 장비",price:{4:20000,6:30000},hook:[["25/26","신상"]]},
 {id:"wear",grp:1,name:"고급의류",price:{4:20000,6:30000},hook:[["500벌+","보유"],["UV","살균"]]},
 {id:"prem",grp:1,name:"프리미엄 장비",price:{4:30000,6:40000},hook:[]},
 {id:"pwear",grp:1,name:"프리미엄 의류",price:{4:30000,6:40000},hook:[]},
 {id:"wc",grp:1,name:"월드컵·알파인",price:{4:50000,6:60000},hook:[]},
 {id:"ham",grp:1,name:"해머데크·상급 데모",price:{4:40000,6:50000},hook:[]},
 {id:"inl",grp:1,name:"인라인스키",price:{4:30000,6:40000},hook:[]},
 {id:"short",grp:1,name:"숏스키",price:{4:30000,6:40000},hook:[]},
 {id:"helmet",grp:2,name:"헬멧",tag:"안전 필수",img:"assets/it0.webp",price:{4:5000,6:5000}},
 {id:"goggle",grp:2,name:"고글",tag:"눈부심·눈바람 차단",img:"assets/it1.webp",price:{4:5000,6:5000}},
 {id:"guard",grp:2,name:"보호대",tag:"엉덩이·무릎 보호",img:"assets/it2.webp",price:{4:5000,6:5000}},
 {id:"visor",grp:2,name:"바이저헬멧",tag:"고글 일체형",img:"assets/it3.webp",price:{4:20000,6:20000}},
 {id:"chg",grp:2,name:"캐릭터 보호대",tag:"인생샷 필수템",hot:"인기",img:"assets/x-gd5.webp",price:{4:10000,6:10000}}];
// shortcut: 26/27 시즌 공휴일만, 다음 시즌 갱신
const HOL=["2026-12-25","2027-01-01","2027-02-06","2027-02-07","2027-02-08","2027-02-09","2027-03-01"];
const dow=s=>new Date(s+"T00:00:00Z").getUTCDay();
const weekend=s=>{const w=dow(s);return w==0||w==6||HOL.includes(s)};
const nightOk=s=>{const w=dow(s),n=new Date(Date.parse(s+"T00:00:00Z")+864e5).toISOString().slice(0,10);return w>=1&&w<=4&&!HOL.includes(s)&&!HOL.includes(n)};

// 서버에서 장바구니 금액을 다시 계산 (홈페이지 계산과 같은 규칙)
function quote(c){
 const hours=c.h==6?6:4,night=!!c.n,d=String(c.d||"");
 if(!/^\d{4}-\d{2}-\d{2}$/.test(d))return null;
 if(night&&!nightOk(d))return null;
 const we=weekend(d);let sum=0;
 for(const [id,q] of Object.entries(c.q||{})){
  const i=ITEMS.find(x=>x.id==id),n=Math.floor(+q);if(!i||!(n>0&&n<=30))return null;
  const u=i.pk?PK[i.pk][night?"n":we?"we":"wd"][hours]:i.price[hours];if(!u)return null;sum+=u*n}
 return sum>0?sum:null}
const P={LIFT,RENT,PK,ITEMS,HOL,dow,weekend,nightOk,quote};
if(typeof module!=="undefined")module.exports=P;else g.PRICE=P;
})(typeof window!=="undefined"?window:globalThis);
