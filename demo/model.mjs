export const vendors = [
 {id:"v1",name:"Juniper Hall",category:"Venue",city:"Kolkata",cost:45000,description:"Flexible reception space with indoor seating."},
 {id:"v2",name:"Saffron Table",category:"Catering",city:"Kolkata",cost:28000,description:"Seasonal buffet and vegetarian menu options."},
 {id:"v3",name:"Frame & Field",category:"Photography",city:"Howrah",cost:18000,description:"Documentary photography and curated digital gallery."},
 {id:"v4",name:"Moss & Marble",category:"Decor",city:"Kolkata",cost:15000,description:"Modular floral and reception styling."},
 {id:"v5",name:"Soundline Studio",category:"Entertainment",city:"Kolkata",cost:12000,description:"Music coordination, microphones and stage audio."},
 {id:"v6",name:"Papertrail Co.",category:"Stationery",city:"Howrah",cost:4500,description:"Invitations, signs and printed event schedules."}
];
export function seed(){return {event:{name:"Aarav & Mira reception",date:"2027-03-14",city:"Kolkata",guests:120,target:150000},tasks:[{id:"t1",text:"Confirm guest count",done:true},{id:"t2",text:"Shortlist venue",done:true},{id:"t3",text:"Review catering quotation",done:false},{id:"t4",text:"Finalize event timeline",done:false},{id:"t5",text:"Send invitations",done:false}],budget:[{id:"b1",name:"Venue",amount:45000},{id:"b2",name:"Catering",amount:28000},{id:"b3",name:"Photography",amount:18000}],saved:["v1","v2"],notes:[{id:"n1",text:"Confirm accessibility and parking with the venue before the next review."}],inquiries:[]}}
export function total(items){return items.reduce((s,item)=>s+item.amount,0)}
export function filterVendors(query,category){const q=query.trim().toLowerCase();return vendors.filter(v=>(!category||v.category===category)&&[v.name,v.city,v.description,v.category].join(" ").toLowerCase().includes(q))}
export function money(value){return new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:0}).format(value)}
export function textValue(value,max=180){const s=String(value??"").trim();if(!s||s.length>max)throw new Error("Enter text within the displayed limit.");return s}
export function amountValue(value){if(String(value).trim()==="")throw new Error("Enter an amount.");const n=Number(value);if(!Number.isInteger(n)||n<1||n>10000000)throw new Error("Enter a whole amount from 1 to 10,000,000.");return n}
export function readState(storage){try{const s=JSON.parse(storage.getItem("event-sphere-demo-v1"));if(s&&s.event&&["tasks","budget","notes","saved","inquiries"].every(k=>Array.isArray(s[k]))&&s.budget.every(b=>Number.isInteger(b.amount)&&b.amount>0))return s}catch{}return seed()}
