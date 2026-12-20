// Reads "we're 4, two kids, grill, nothing spicy, about 200 dinars" without any AI.
// Used when the waiter is off or busy, and for the staff list of what guests ask for.
export const MOODS=['breakfast','grill','sea','italian','light','cafe'],NO=['fish','veg','spicy','red'],CHANGE=['cheaper','richer','new'];
const blank=()=>({mood:null,people:null,kids:null,total:null,each:null,no:[],side:null,drink:null,sweet:null,change:null,allergy:false});

export const plain=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/[\u064b-\u0652\u0640\u200e\u200f]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه')
 .replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[’`]/g,"'").replace(/[^\p{L}\p{N}']+/gu,' ').trim().slice(0,200);
const word=(p,pre='(?:و|ف|ب|ل|لل)?(?:ال)?')=>new RegExp(`(?<![\\p{L}\\p{N}])${pre}(?:${p})(?![\\p{L}\\p{N}])`,'gu');
const NUM=[['زوز|اثنين|اتنين|two',2],['واحد|one',1],['ثلاثه|تلاته|three',3],['اربعه|four',4],['خمسه|five',5],['سته|six',6],['سبعه|seven',7],['ثمانيه|تمنيه|eight',8],['تسعه|nine',9],['عشره|ten',10]];
const ALLERGY=/حساسي|سيلياك|جلوتين|غلوتين|allerg|coeliac|celiac|gluten|lactose|لاكتوز/;
const THING={veg:'لحم ولا سمك|لحم و ?لا سمك|لحم وسمك|سمك ولحم|سمك ولا لحم|meat or fish|meat and fish|fish or meat|لحم|لحوم|meat',red:'لحم احمر|لحم حمر|لحمه حمراء|red meat|beef|lamb|خروف',fish:'سمك|حوت|بحريات|بحري|اسماك|جمبري|fish|seafood|shrimp',spicy:'حار|حاره|حراره|هريسه|فلفل حار|spicy|spice|hot food|heat',
 drink:'مشروبات|مشروب|عصير|عصاير|drinks?|juices?',side:'مقبلات|سلاطه|starters?|sides?|salads?',sweet:'حلو|حلويات|حلوه|desserts?|sweets?'};
const NOT='من غير|من دون|بدون|بلا|ما ناكلوش|ما ناكلش|ما نحبوش|ما نبوش|ما نبيش|شيلوا|نحوا|no|without|nothing|not|avoid|skip|remove|we don\'t eat|i don\'t eat|don\'t want';
const MOOD={cafe:'قهوه و ?حلو|قهوه وحلويات|قهوه|كافي|coffee and (?:cake|dessert)|coffee|cake',breakfast:'فطور|نفطروا|نفطر|breakfast|brunch',grill:'مشاوي|مشوي|شواء|كباب|شيش|اسياخ|grills?|grilled|kebabs?|bbq|barbecue',sea:'بحريات|سمك|حوت|اسماك|جمبري|fish|seafood|shrimp',italian:'بيتزا|باستا|مكرونه|ايطالي|pizzas?|pastas?|italian',light:'شي خفيف|حاجه خفيفه|خفيف|سندويتش|سندويتشات|برجر|برقر|something light|light|sandwich(?:es)?|burgers?'};
const FILL='احني|احنا|نحن|انا|نبوا|نبي|نبو|نحبوا|نحب|نبوها|عندنا|معانا|معاي|معاه|معاها|مع|في|من|علي|شي|شويه|شن|حاجه|حاجات|اكل|ناكلوا|عشاء|غداء|نتعشوا|نتغدوا|طاوله|طاولتنا|ميزانيه|ميزانيتنا|حوالي|تقريبا|لحد|حد|كلنا|كل|خاطرنا|خاطري|زيدوا|زيد|خلوها|خلوه|اشوي|شوي|لو سمحتوا|please|we\'re|we\'ll|we\'d|we|are|i\'m|i\'d|i|am|like|want|would|something|some|a|an|the|for|of|us|with|and|or|any|to|eat|have|make|it|table|dinner|lunch|budget|about|around|under|up|max|total|is|our|my|just|add|bit|there|food|و|ولا|او|ف|ال';

const P='(?:ا?شخاص|شخص|انفار|نفر|افراد|فرد|ناس|people|persons?|guests|pax|of us)',K='(?:صغار|اطفال|عيال|اولاد|kids?|children|child)',D='(?:دينار|دنانير|د ل|دل|جني|جنيه|lyd|ld|dinars?)',end='(?![\\p{L}\\p{N}])';
const ANY=Object.values(THING).join('|'),PAIR=[THING.red,THING.fish,THING.spicy,'لحم|لحوم|meat',THING.drink,THING.side,THING.sweet].join('|');

// `rest` is whatever was not understood.
export function readWords(text){
 const w=blank();let s=` ${plain(text)} `;
 const eat=(re,f=()=>{},to=' ')=>{s=s.replace(re,(...a)=>{f(a);return to;}).replace(/ +/g,' ');};
 w.allergy=ALLERGY.test(s);
 eat(word('للشخص|للواحد|لكل واحد|لكل شخص|للنفر|per person|a person|each|per head','و?'),()=>{},' @ ');
 eat(word('طاوله ثانيه|حاجه ثانيه|شي ثاني|غيروها|غيرها|something else|another one|another table|another'),()=>w.change='new');
 for(const [p,n] of NUM)eat(word(p),()=>{},` ${n} `);
 // "no fish or meat", "بدون حار ولا سمك"
 eat(word(`(?:${NOT}) (?:اي |any |شي )?(?:ال)?(?:${ANY})(?: (?:(?:ولا|او|or|and|no) )?(?:ولا|و)?(?:ال)?(?:${PAIR}))*`,'و?'),([m])=>{
  const has=p=>word(p,'(?:ولا|و)?(?:ال)?').test(m),red=has(THING.red);
  if(!red&&has('لحم|لحوم|meat'))w.no.push('veg');
  if(red)w.no.push('red');if(has(THING.fish))w.no.push('fish');if(has(THING.spicy))w.no.push('spicy');
  for(const k of ['drink','side','sweet'])if(has(THING[k]))w[k]=false;
 });
 eat(word('نباتي|نباتيين|نباتيه|vegetarians?|veggie|vegan'),()=>w.no.push('veg'));
 eat(word('ارخص|اقل سعر|سعر اقل|cheaper|less expensive'),()=>w.change='cheaper');
 eat(word('افخم|اغلي|fancier|more expensive'),()=>w.change='richer');
 eat(word('شخصين|نفرين|couple'),()=>w.people=2);eat(word('بروحي|لوحدي|just me|alone|by myself'),()=>w.people=1);
 eat(word('طفلين|ولدين'),()=>w.kids=2);eat(word('طفل|طفله|a kid|a child'),()=>w.kids=1);
 eat(new RegExp(`(\\d+) ?(?:${D})? ?@|@ ?(\\d+) ?(?:${D})?`,'gu'),a=>w.each=+(a[1]||a[2]));
 eat(new RegExp(`(\\d+) ?${D}${end}`,'gu'),a=>w.total=+a[1]);
 eat(new RegExp(`(\\d+) ?${K}${end}`,'gu'),a=>w.kids=+a[1]);
 eat(new RegExp(`(\\d+) ?(?:كبار|adults?)${end}`,'gu'),a=>w.people=+a[1]+(w.kids||0));
 eat(new RegExp(`(\\d+) ?${P}${end}`,'gu'),a=>w.people=+a[1]);
 // A bare number: small is people, large is the budget.
 eat(/(?<![\p{L}\p{N}])(\d+)(?![\p{L}\p{N}])/gu,a=>{const n=+a[1];if(n>20)w.total??=n;else if(n)w.people??=n;});
 for(const m of ['cafe','breakfast','grill','sea','italian','light'])eat(word(MOOD[m]),()=>w.mood??=m);
 for(const k of ['drink','side','sweet'])eat(word(THING[k]),()=>w[k]??=true);
 if(w.people!=null&&w.kids>w.people)w.people=w.kids+1;
 const {allergy,...c}=clean(w);
 return {...c,allergy:w.allergy,rest:s.replace(/ /g,'  ').replace(word(FILL,'و?'),' ').replace(/\s+/g,' ').trim()};
}

const int=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b?v:null,bool=v=>typeof v==='boolean'?v:null;
// Whatever comes back, only known settings in range get through.
export function clean(o){
 const w=blank();if(!o||typeof o!=='object')return w;
 w.mood=MOODS.includes(o.mood)?o.mood:null;w.change=CHANGE.includes(o.change)?o.change:null;
 w.people=int(o.people,1,20);w.kids=int(o.kids,0,20);w.total=int(o.total,10,9999);w.each=int(o.each,5,999);
 w.no=NO.filter(x=>Array.isArray(o.no)&&o.no.includes(x));for(const k of ['side','drink','sweet'])w[k]=bool(o[k]);
 w.allergy=o.allergy===true;return w;
}
export const says=w=>!!(w.mood||w.change||w.people||w.kids||w.total||w.each||w.no.length||w.allergy||[w.side,w.drink,w.sweet].some(x=>x!==null));
