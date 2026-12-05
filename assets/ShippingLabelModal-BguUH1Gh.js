import{r as z,p as Ue,a as Tt,c as T,o as Lt,f,e as u,h as s,d as It,g as S,t as o,k as L,w as Q,v as ue,i as k,F as be,j as ot,l as R,D as rt,M as Dt,u as Ft}from"./vendor-vue-D3ZJo7D7.js";import{g as zt,r as se,u as ke,s as Et}from"./vendor-firebase-BGywcYca.js";import{d as ae,_ as Bt}from"./swalConfig-BuZq58DA.js";import{aF as Pt,aP as Rt,aQ as Ot,aR as pt,aS as dt,aT as Ve,aU as Mt,aV as ft,aW as ct,aX as Nt,aY as Ut,aZ as He,ag as pe,ad as O,a_ as Ht,aE as jt,a$ as Vt,aI as Wt}from"./customer-DBGb1o7X.js";import Yt from"./CustomerAddressModal-B4tbmIjW.js";import{S as j}from"./vendor-sweetalert-DE6NlnlT.js";const qt=Mt,je="manowzab_flash_special_areas_last_err",mt=8e3;let we=null,_e=null;function vt(r){if(r)return r;try{return typeof localStorage<"u"?localStorage:null}catch{return null}}function ut(r,m=null){const p=vt(m);if(!(!p||!r))try{const b=ht(r);p.setItem(qt,JSON.stringify(b))}catch(b){console.warn("[FlashSpecialAreas] localStorage save skipped:",b?.message||b)}}function ht(r){return{version:1,source:r.source||ft,origin:r.origin||"flash-api",updatedAt:r.updatedAt,checkedAt:r.checkedAt,contentHash:r.contentHash,upcountryCount:r.upcountry.length,tourismCount:r.tourism.length,upcountryText:ct(r.upcountry),tourismText:ct(r.tourism),lastDiff:r.lastDiff||null}}function gt(r,m){return r?m?m.updatedAtMs!==r.updatedAtMs?m.updatedAtMs>r.updatedAtMs?m:r:m.checkedAtMs>r.checkedAtMs?m:r:r:m||null}function yt(r=null){const m=Pt(r);return r?m:(_e=gt(_e,m),_e)}async function Kt({fetchFn:r=typeof fetch=="function"?fetch:null,timeoutMs:m=mt,nowFn:p=()=>Date.now()}={}){if(typeof r!="function")throw new Error("fetch_unavailable");const b=async(h,E)=>{const I=typeof AbortController<"u"?new AbortController:null,Z=I?setTimeout(()=>I.abort(),m):null;try{const $=await r(h,{method:"GET",cache:"no-store",...I?{signal:I.signal}:{}});if(!$||!$.ok)throw new Error(`${E}: HTTP ${$?.status||"unknown"}`);const _=await $.json();if(!_||Number(_.code)!==1||!Array.isArray(_.data))throw new Error(`${E}: invalid payload code=${_?.code}`);return _.data}finally{Z&&clearTimeout(Z)}},[B,V]=await Promise.all([b(Nt,"upcountry"),b(Ut,"tourism")]),M=new Date(p()).toISOString(),G=pt({source:ft,origin:"flash-api",updatedAt:M,checkedAt:M,upcountry:B,tourism:V});if(!G)throw new Error("sanity_check_failed");return G}async function Gt(){return(await zt(se(ae,Ve))).val()}async function Zt(r,m=!1){if(m){await ke(se(ae,Ve),{checkedAt:r.checkedAt});return}await Et(se(ae,Ve),r)}async function Qt(r={}){const m=!r.fetchFn&&!r.storage&&!r.firebaseRead&&!r.firebaseWrite&&!r.nowFn;if(m&&we)return we;const p=async()=>{const{force:b=!1,ttlMs:B=Rt,errorBackoffMs:V=Ot,timeoutMs:M=mt,fetchFn:G=typeof fetch=="function"?fetch:null,storage:h=null,firebaseRead:E=Gt,firebaseWrite:I=Zt,nowFn:Z=()=>Date.now()}=r,$=Z(),_=vt(h);let A=yt(h);const fe=A;let P=!1,me=null;try{const w=await E(),x=pt(w?{...w,origin:w.origin||"firebase"}:null);if(x){me=x.contentHash;const W=gt(A,x);W===x&&x.contentHash!==A.contentHash&&(P=!0),A=W,ut(A,_),m&&(_e=A)}}catch(w){console.warn("[FlashSpecialAreas] Firebase cache read skipped:",w?.message||w)}const N=$-(A.checkedAtMs||0);if(!b&&N>=0&&N<B){const w=P?dt(fe,A):null;return{dataset:A,status:P?"firebase-updated":"cached",changed:!!w?.changed,diff:w}}if(!b&&_)try{const w=Number(_.getItem(je)||0);if(w>0&&$-w<V)return{dataset:A,status:P?"firebase-updated":"cached",changed:!1,diff:null}}catch{}try{const w=await Kt({fetchFn:G,timeoutMs:M,nowFn:Z}),x=dt(A,w),W=new Date($).toISOString(),J=x.changed?{...w,updatedAt:W,updatedAtMs:$,checkedAt:W,checkedAtMs:$,lastDiff:{at:W,addedCount:x.addedCount,removedCount:x.removedCount,sampleAdded:[...x.upcountryAdded,...x.tourismAdded].slice(0,10).map(D=>`${D.postalCode} ต.${D.district} จ.${D.province}`),sampleRemoved:[...x.upcountryRemoved,...x.tourismRemoved].slice(0,10).map(D=>`${D.postalCode} ต.${D.district} จ.${D.province}`)}}:{...A,origin:A.origin==="bundled"?"flash-api":A.origin,checkedAt:W,checkedAtMs:$};if(ut(J,_),_)try{_.removeItem(je)}catch{}m&&(_e=J);try{const D=ht(J),Ce=x.changed||!me||me!==J.contentHash;await I(D,!Ce)}catch(D){console.warn("[FlashSpecialAreas] Firebase cache write skipped:",D?.message||D)}return{dataset:J,status:x.changed?"updated":"up-to-date",changed:x.changed,diff:x}}catch(w){if(_)try{_.setItem(je,String($))}catch{}return console.warn("[FlashSpecialAreas] Live update fallback:",w?.message||w),{dataset:A,status:"fallback",changed:!1,diff:null,error:w?.message||String(w)}}};return m?(we=p().finally(()=>{we=null}),we):p()}const Jt={class:"slm-modal"},Xt={class:"slm-header no-print"},en={class:"slm-title"},tn={class:"slm-count-badge"},nn={class:"slm-controls no-print"},sn={class:"slm-filter-group"},an={class:"slm-customer-selector"},ln={class:"slm-selector-header"},on={class:"slm-search-box"},rn={class:"slm-quick-select-btns"},dn={class:"slm-chips-scroll"},cn=["onClick","title"],un={class:"chip-checkbox"},pn={class:"chip-name"},fn={key:0,class:"chip-items"},mn=["onClick","title"],vn={key:0,class:"chip-active-lbl"},hn=["onClick","title"],gn=["onClick","title"],yn={key:2,class:"chip-warn-tag",title:"ยังไม่มีที่อยู่"},bn=["title"],wn=["title"],kn={key:0,class:"slm-no-chips"},_n={class:"slm-options-row"},Cn={class:"slm-select-wrap"},$n={class:"slm-orient-tabs"},An={class:"slm-select-wrap"},xn={class:"slm-select-wrap"},Sn={style:{display:"flex",gap:"8px","flex-wrap":"wrap","align-items":"center"}},Tn=["title"],Ln=["disabled","title"],In={key:0,class:"slm-sender-box"},Dn={class:"slm-sender-grid"},Fn=["placeholder"],zn={class:"slm-select-bar"},En={style:{display:"flex","align-items":"center",gap:"12px","flex-wrap":"wrap"}},Bn={class:"slm-check-all"},Pn=["checked"],Rn={key:0,class:"slm-addr-counter"},On={class:"cnt-item has"},Mn={key:0,class:"cnt-item missing"},Nn=["title"],Un=["title"],Hn={style:{display:"flex",gap:"8px"}},jn=["disabled"],Vn={key:0,class:"slm-empty-state no-print"},Wn=["onClick"],Yn={class:"banner-text"},qn={class:"highlight-label"},Kn=["onClick"],Gn={class:"banner-text"},Zn={key:0},Qn={key:1},Jn={key:2},Xn=["onClick"],es={key:2,class:"label-main-grid"},ts={class:"ls-sender-col"},ns={class:"ls-sender-info"},ss={class:"ls-sender-name"},as={class:"ls-sender-addr",style:{"white-space":"pre-line"}},is={class:"ls-sender-phone"},ls={class:"ls-bottom-left"},os=["title"],rs=["onClick"],ds=["onClick"],cs=["onClick","title"],us={class:"ls-receiver-col"},ps={class:"ls-receiver-info"},fs={class:"ls-receiver-name"},ms={class:"ls-receiver-addr"},vs={key:0,class:"ls-receiver-zip"},hs={class:"zip-big"},gs={class:"ls-receiver-phone"},ys={key:3,class:"label-portrait-body"},bs={class:"label-sender-block"},ws={class:"sender-body"},ks={class:"sender-name-line"},_s={class:"sender-addr-line",style:{"white-space":"pre-line"}},Cs={class:"sender-phone-line"},$s={class:"label-receiver-block"},As={class:"receiver-body"},xs={class:"receiver-name"},Ss={class:"receiver-address"},Ts={key:0,class:"receiver-zipcode"},Ls={class:"zip-num"},Is={class:"receiver-phone"},Ds={class:"portrait-meta-bottom"},Fs=["title"],zs=["onClick"],Es=["onClick"],Bs=["onClick","title"],Ps={class:"label-thankyou-footer"},Rs={__name:"ShippingLabelModal",props:{customers:{type:Array,default:()=>[]},addressBook:{type:Object,default:()=>({})},initialSelectedId:{type:String,default:null}},emits:["close"],setup(r){let m=null;const p=r,b=z("unprinted"),B=z("landscape"),V=z("thermal-76x130"),M=z(localStorage.getItem("manowzab_label_font_scale")||"preview"),G=z(!1),h=z([]),E=z(""),I=z(null),Z=z(yt()),$=z(!1),_=z(localStorage.getItem("manowzab_flash_include_tourism")!=="false"),A=z(localStorage.getItem("manowzab_special_area_label")||He),fe=z({}),P=T(()=>jt(Z.value)),me=T(()=>{const t=P.value.counts;return _.value?t.total:t.upcountry}),N=T(()=>String(A.value||"").trim()||He),w=T(()=>{const t=Z.value,e=P.value.counts,n=Vt(t),i=t?.lastDiff&&(t.lastDiff.addedCount>0||t.lastDiff.removedCount>0)?` • ล่าสุดเปลี่ยน +${t.lastDiff.addedCount}/-${t.lastDiff.removedCount}`:"";return`ข้อมูลทางการ Flash Express: พื้นที่ห่างไกล ${e.upcountry} ตำบล (${e.upcountryZips} รหัส) + ท่องเที่ยวพิเศษ ${e.tourism} ตำบล (${e.tourismZips} รหัส) • ตรวจล่าสุด ${n}${i} — อัปเดตอัตโนมัติทุก 24 ชม. (คลิกเพื่อตรวจตอนนี้)`});Ue(A,t=>{localStorage.setItem("manowzab_special_area_label",String(t||"").trim())});function x(){localStorage.setItem("manowzab_flash_include_tourism",_.value?"true":"false")}async function W({force:t=!1}={}){if(!$.value){$.value=!0;try{const e=await Qt({force:t});if(de)return;if(e?.dataset&&(Z.value=e.dataset),e?.changed&&e?.diff)j.fire({icon:"info",title:`อัปเดตพื้นที่พิเศษ Flash Express (+${e.diff.addedCount} เพิ่ม, -${e.diff.removedCount} ลบ)`,toast:!0,position:"top-end",timer:3500,showConfirmButton:!1});else if(t)if(e?.status==="fallback")j.fire({icon:"warning",title:"เชื่อมต่อ Flash Express ไม่ได้ชั่วคราว — ใช้ข้อมูลสำรองล่าสุดอยู่",toast:!0,position:"top-end",timer:2800,showConfirmButton:!1});else{const n=_.value?P.value.counts.total:P.value.counts.upcountry;j.fire({icon:"success",title:`พื้นที่พิเศษ Flash Express เป็นปัจจุบันแล้ว (${n} ตำบล)`,toast:!0,position:"top-end",timer:2200,showConfirmButton:!1})}}catch(e){console.warn("[ShippingLabelModal] Flash special areas sync warning:",e)}finally{de||($.value=!1)}}}function J(){W({force:!0})}function D(){localStorage.setItem("manowzab_label_font_scale",M.value)}const Ce=T(()=>I.value?p.customers.find(t=>t.id===I.value.id)||I.value:null),g=z({name:localStorage.getItem("manowzab_sender_name")||"มะนาวแซ่บ",phone:localStorage.getItem("manowzab_sender_phone")||"095-155-5706",address:localStorage.getItem("manowzab_sender_address")||"191 หมู่3 ต.ขามใหญ่ อ.เมือง จ.อุบลราชธานี 34000",thankYouText:localStorage.getItem("manowzab_sender_thankyou")||"🙏 ขอบคุณที่อุดหนุนนะคะ ❤️"});Ue(g,t=>{localStorage.setItem("manowzab_sender_name",t.name||""),localStorage.setItem("manowzab_sender_phone",t.phone||""),localStorage.setItem("manowzab_sender_address",t.address||""),localStorage.setItem("manowzab_sender_thankyou",t.thankYouText||"")},{deep:!0});function ie(t){if(!t)return 1/0;const e=new Date;e.setHours(0,0,0,0);const n=new Date(t);return n.setHours(0,0,0,0),Math.ceil((n-e)/(1e3*60*60*24))}const Y=T(()=>[...p.customers.filter(e=>p.initialSelectedId&&e.id===p.initialSelectedId?!0:e&&e.status!=="done"&&e.deliveryDate&&typeof e.deliveryDate=="string"&&e.deliveryDate.trim()!=="")].sort((e,n)=>{const i=ie(e.deliveryDate),l=ie(n.deliveryDate);return i!==l?i-l:(e.deliveryDate||"").localeCompare(n.deliveryDate||"")})),bt=T(()=>Y.value.filter(t=>!t.labelPrinted).length),We=T(()=>Y.value.filter(t=>ie(t.deliveryDate)===0).length),Ye=T(()=>Y.value.filter(t=>ie(t.deliveryDate)===1).length),wt=T(()=>Y.value.length),U=T(()=>{let t=Y.value;if(b.value==="unprinted"?t=Y.value.filter(e=>!e.labelPrinted):b.value==="today"?t=Y.value.filter(e=>ie(e.deliveryDate)===0):b.value==="pack-tonight"&&(t=Y.value.filter(e=>ie(e.deliveryDate)===1)),p.initialSelectedId){const e=Y.value.find(n=>n.id===p.initialSelectedId);e&&!t.some(n=>n.id===p.initialSelectedId)&&(t=[e,...t])}if(E.value.trim()){const e=E.value.trim().toLowerCase();t=t.filter(n=>{const i=(n.name||"").toLowerCase(),l=(n.recipientName||"").toLowerCase(),a=(oe(n)||"").toLowerCase();return i.includes(e)||l.includes(e)||a.includes(e)})}return t}),F=T(()=>U.value.filter(t=>h.value.includes(t.id))),qe=T(()=>F.value.filter(t=>!!oe(t)).length),Ke=T(()=>F.value.length-qe.value),kt=T(()=>{const t=Object.create(null),e=P.value,n=_.value;for(const i of Y.value){if(!i?.id)continue;const l=ee(i);t[i.id]=Wt(e,{address:l.address||"",postalCode:l.postalCode||""},{includeTourism:n})}return t});function q(t){return t?.id?kt.value[t.id]||{isSpecial:!1,needsReview:!1,reason:"",category:null,categoryLabel:""}:{isSpecial:!1,needsReview:!1,reason:"",category:null,categoryLabel:""}}function Ge(t){if(!t?.id)return"";const e=ee(t);return`${t.id}::${(e.postalCode||"").trim()}::${(e.address||"").trim()}`}function $e(t){const e=Ge(t);return e?fe.value[e]:void 0}function Ie(t){return $e(t)!==void 0}function K(t){if(!t?.id)return!1;const e=$e(t);return e!==void 0?!!e:!!q(t).isSpecial}function De(t){const e=q(t);return $e(t)===!0&&!e.isSpecial?`เปิดป้าย ${N.value} ด้วยตนเอง`:e.reason||N.value}function Fe(t){const e=Ge(t);if(!e)return;const n=!K(t),i=!!q(t).isSpecial,l={...fe.value};n===i?delete l[e]:l[e]=n,fe.value=l}const ze=T(()=>F.value.filter(t=>K(t)).length),Ee=T(()=>F.value.filter(t=>q(t).needsReview&&!Ie(t)).length),_t=T(()=>U.value.length>0&&h.value.length===U.value.length);Ue(()=>p.initialSelectedId,t=>{t?(b.value="all-requested",h.value=[t],E.value=""):(b.value="all-requested",h.value=U.value.map(e=>e.id))},{immediate:!0}),Tt(()=>{p.initialSelectedId?(b.value="all-requested",h.value=[p.initialSelectedId],E.value=""):We.value>0?X("today"):Ye.value>0?X("pack-tonight"):X("all-requested"),W({force:!1})});function X(t){b.value=t,h.value=U.value.map(e=>e.id)}function Ct(t){t?h.value=U.value.map(e=>e.id):h.value=[]}function $t(t){const e=h.value.indexOf(t);e>-1?h.value.splice(e,1):h.value.push(t)}async function At(t){const e=!t.labelPrinted;try{await ke(se(ae,`delivery_customers/${t.id}`),{labelPrinted:e,labelPrintedAt:e?Date.now():null}),j.fire({icon:"success",title:e?`ทำเครื่องหมาย "${t.name}" พิมพ์แล้ว`:`ยกเลิกสถานะพิมพ์แล้วของ "${t.name}"`,toast:!0,position:"top-end",timer:1500,showConfirmButton:!1})}catch(n){console.error("Error updating printed status:",n)}}function le(t){if(!t)return[];const e=pe(t.name).replace(/[.#$[\]/]/g,"_"),n=t.addresses,i=p.addressBook&&p.addressBook[e]?.addresses,l=n||i;let a=[];if(Array.isArray(l)?a=l.filter(Boolean):l&&typeof l=="object"&&(a=Object.values(l).filter(Boolean)),a.length>0)return a;if(t.address&&t.address.trim()){const c=ee(t);return c&&c.address?[c]:[]}return[]}function ve(t){return le(t).length}function Ae(t){if(!t)return"";const e=le(t);if(!e||e.length===0)return"";if(t.selectedAddressId){const n=e.find(i=>i.id===t.selectedAddressId);if(n)return n.label||(n.recipientName?`${n.recipientName}`:"")}if(t.address&&t.address.trim()){const n=t.address.trim(),i=e.find(l=>l.address&&l.address.trim()===n);if(i)return i.label||(i.recipientName?`${i.recipientName}`:"")}return e[0]?.label||""}function ee(t){if(t.address)return{recipientName:t.recipientName||"",phone:t.phone||"",address:t.address||"",postalCode:t.postalCode||""};const e=pe(t.name).replace(/[.#$[\]/]/g,"_");return p.addressBook&&p.addressBook[e]?p.addressBook[e]:{recipientName:"",phone:"",address:"",postalCode:""}}function he(t){if(t.recipientName&&t.recipientName.trim())return t.recipientName.trim();const e=ee(t);return e&&e.recipientName&&e.recipientName.trim()?e.recipientName.trim():t.name}function ge(t){return ee(t).phone}function oe(t){return ee(t).address}function te(t){const e=ee(t);if(e.postalCode)return e.postalCode;const n=(e.address||"").match(/\b[1-9]\d{4}\b(?!\/|\d)/);return n?n[0]:""}function Be(t){return Ht({rawAddress:oe(t)||"",recipientName:he(t),phone:ge(t),postalCode:te(t)})}function Pe(t,e=15){const n=(t?.name||"-").trim();return n.length<=e?n:n.slice(0,e).trim()+"…"}function re(t){if(!t)return"";if(t.paymentType){const d=String(t.paymentType).trim().toLowerCase();if(d==="cod"||d==="ปลายทาง"||d==="เก็บเงินปลายทาง"||d==="เก็บปลายทาง")return"cod";if(d==="transfer"||d==="โอน"||d==="โอนเงิน")return"transfer"}const e=pe(t.name).replace(/[.#$[\]/]/g,"_"),n=p.addressBook&&e?p.addressBook[e]:null;if(n&&n.paymentType){const d=String(n.paymentType).trim().toLowerCase();if(d==="cod"||d==="ปลายทาง"||d==="เก็บเงินปลายทาง"||d==="เก็บปลายทาง")return"cod";if(d==="transfer"||d==="โอน"||d==="โอนเงิน")return"transfer"}const i=le(t),l=t.selectedAddressId?i.find(d=>d.id===t.selectedAddressId):i[0];if(l&&l.paymentType){const d=String(l.paymentType).trim().toLowerCase();if(d==="cod"||d==="ปลายทาง"||d==="เก็บเงินปลายทาง"||d==="เก็บปลายทาง")return"cod";if(d==="transfer"||d==="โอน"||d==="โอนเงิน")return"transfer"}const a=(t.note||"").toLowerCase(),c=(t.address||"").toLowerCase();return a.includes("cod")||a.includes("ปลายทาง")||a.includes("เก็บเงิน")||c.includes("cod")||c.includes("ปลายทาง")?"cod":""}function ye(t){const e=re(t);if(e==="cod"){const n=(t?.note||"").match(/(?:cod|ปลายทาง)\s*[:=]?\s*(\d+)/i);return n&&n[1]?`COD (${n[1]}฿)`:"COD"}return e==="transfer"?"โอน":"ยังไม่ระบุ"}async function Re(t){if(!t)return;const e=re(t),n=e==="cod"?"transfer":e==="transfer"?"cod":"transfer";t.paymentType=n;const i=Date.now(),l=pe(t.name).replace(/[.#$[\]/]/g,"_"),a={[`delivery_customers/${t.id}/paymentType`]:n,[`delivery_customers/${t.id}/updatedAt`]:i};l&&(a[`address_book/${l}/paymentType`]=n,a[`address_book/${l}/name`]=t.name.trim(),a[`address_book/${l}/updatedAt`]=i,p.addressBook&&p.addressBook[l]&&(p.addressBook[l].paymentType=n));const c=le(t);if(c.length>0){const d=c.map(v=>({...v,paymentType:t.selectedAddressId&&v.id===t.selectedAddressId||c.length===1?n:v.paymentType||n}));a[`delivery_customers/${t.id}/addresses`]=d,l&&(a[`address_book/${l}/addresses`]=d)}try{await ke(se(ae),a),j.fire({icon:"success",title:`บันทึกรูปแบบ "${t.name}" เป็น "${n==="cod"?"COD":"โอน"}" ไว้ในประวัติลูกค้าแล้ว`,toast:!0,position:"top-end",timer:1500,showConfirmButton:!1})}catch(d){console.error("Error toggling paymentType:",d)}}function Ze(t){if(!t)return"";if(t.contactChannel){const a=String(t.contactChannel).trim().toLowerCase();if(a==="lineoa"||a==="line_oa"||a==="line-oa")return"lineoa";if(a==="phone"||a==="tel"||a==="โทร"||a==="โทรศัพท์")return"phone";if(a==="line")return"line"}const e=pe(t.name).replace(/[.#$[\]/]/g,"_"),n=p.addressBook&&e?p.addressBook[e]:null;if(n&&n.contactChannel){const a=String(n.contactChannel).trim().toLowerCase();if(a==="lineoa"||a==="line_oa"||a==="line-oa")return"lineoa";if(a==="phone"||a==="tel"||a==="โทร"||a==="โทรศัพท์")return"phone";if(a==="line")return"line"}const i=le(t),l=t.selectedAddressId?i.find(a=>a.id===t.selectedAddressId):i[0];if(l&&l.contactChannel){const a=String(l.contactChannel).trim().toLowerCase();if(a==="lineoa"||a==="line_oa"||a==="line-oa")return"lineoa";if(a==="phone"||a==="tel"||a==="โทร"||a==="โทรศัพท์")return"phone";if(a==="line")return"line"}return""}function Oe(t){const e=Ze(t);return e==="lineoa"?"LineOA":e==="phone"?"โทร":e==="line"?"Line":"-"}async function Qe(t){if(!t)return;const e=Ze(t),n=e==="line"?"lineoa":e==="lineoa"?"phone":"line";t.contactChannel=n;const i=Date.now(),l=pe(t.name).replace(/[.#$[\]/]/g,"_"),a={[`delivery_customers/${t.id}/contactChannel`]:n,[`delivery_customers/${t.id}/updatedAt`]:i};l&&(a[`address_book/${l}/contactChannel`]=n,a[`address_book/${l}/name`]=t.name.trim(),a[`address_book/${l}/updatedAt`]=i,p.addressBook&&p.addressBook[l]&&(p.addressBook[l].contactChannel=n));const c=le(t);if(c.length>0){const d=c.map(v=>({...v,contactChannel:t.selectedAddressId&&v.id===t.selectedAddressId||c.length===1?n:v.contactChannel||n}));a[`delivery_customers/${t.id}/addresses`]=d,l&&(a[`address_book/${l}/addresses`]=d)}try{await ke(se(ae),a);const d=n==="lineoa"?"LineOA":n==="phone"?"โทรศัพท์":"Line";j.fire({icon:"success",title:`บันทึกช่องทางติดต่อ "${t.name}" เป็น "${d}" เรียบร้อย`,toast:!0,position:"top-end",timer:1500,showConfirmButton:!1})}catch(d){console.error("Error toggling contactChannel:",d)}}function xt(){if(F.value.length===0)return;const t=document.getElementById("manowzab-label-print-frame");t&&t.remove();const e=B.value==="landscape";let n=76,i=130;V.value==="thermal-100x150"?(n=100,i=150):V.value==="thermal-80x100"&&(n=80,i=100);const l=e?`${i}mm`:`${n}mm`,a=e?`${n}mm`:`${i}mm`,c=document.createElement("iframe");c.id="manowzab-label-print-frame",c.style.position="fixed",c.style.left="-9999px",c.style.top="0",c.style.width=l,c.style.height=a,c.style.border="0",c.style.visibility="hidden",c.style.pointerEvents="none",c.style.zIndex="-9999",document.body.appendChild(c);const d=O(g.value.name||"มะนาวแซ่บ"),v=O(g.value.phone||"095-155-5706"),xe=O(g.value.address||"191 หมู่3 ต.ขามใหญ่ อ.เมือง จ.อุบลราชธานี 34000").replace(/\n/g,"<br>"),Se=O(g.value.thankYouText||"🙏 ขอบคุณที่อุดหนุนนะคะ ❤️"),Me=M.value==="compact"?.9:M.value==="large"?1.2:1,C=y=>`${(y*Me).toFixed(1)}pt`,Te=[...F.value],Ne=Te.map(y=>{const H=he(y),ne=Be(y)||"⚠️ ยังไม่มีที่อยู่จัดส่ง",Je=O(H),Xe=O(ne),Le=O(te(y)),et=O(ge(y)||"-"),tt=O(ye(y)),nt=O(Pe(y)),st=O(Oe(y)),at=K(y)?`<div class="meta-special-area">${O(N.value)}</div>`:"",it=H.length>26?"name-long":"",lt=ne.length>130?"addr-xlong":ne.length>85?"addr-long":"";return e?`
          <div class="print-page">
            <div class="print-card landscape">
              <div class="card-grid">
                <!-- Left: Sender + Bottom-Left System Info -->
                <div class="ls-sender">
                  <div class="sender-top-info">
                    <div class="sender-name">${d}</div>
                    <div class="sender-addr">${xe}</div>
                    <div class="sender-phone">โทร. ${v}</div>
                  </div>

                  <!-- 📌 Bottom-Left Meta on Printed Label (Plain Text) -->
                  <div class="ls-meta-bottom">
                    <div class="meta-system-name">${nt} (${st})</div>
                    <div class="meta-payment-row">${tt}</div>
                    ${at}
                  </div>
                </div>

                <!-- Right: Top-Right Item Count Note + Receiver -->
                <div class="ls-receiver">
                  <div class="item-count-note"><span>สินค้า</span><span class="item-count-blank"></span><span>ชิ้น</span></div>
                  <div class="receiver-info-wrap">
                    <div class="receiver-name ${it}">${Je}</div>
                    <div class="receiver-addr ${lt}">${Xe}</div>
                    ${Le?`<div class="receiver-zip">${Le}</div>`:""}
                    <div class="receiver-phone">โทร ${et}</div>
                  </div>
                </div>
              </div>

              <!-- Thank you footer -->
              <div class="card-footer">${Se}</div>
            </div>
          </div>
        `:`
          <div class="print-page">
            <div class="print-card portrait">
              <div class="port-sender">
                <div class="sender-name">${d}</div>
                <div class="sender-addr">${xe}</div>
                <div class="sender-phone">โทร. ${v}</div>
              </div>

              <div class="port-receiver">
                <div class="item-count-note"><span>สินค้า</span><span class="item-count-blank"></span><span>ชิ้น</span></div>
                <div class="receiver-info-wrap">
                  <div class="receiver-name ${it}">${Je}</div>
                  <div class="receiver-addr ${lt}">${Xe}</div>
                  ${Le?`<div class="receiver-zip">${Le}</div>`:""}
                  <div class="receiver-phone">โทร ${et}</div>
                </div>
              </div>

              <!-- Portrait Bottom-Left Meta (Plain Text) -->
              <div class="port-meta-bottom">
                <div class="meta-system-name">${nt} (${st})</div>
                <div class="meta-payment-row">${tt}</div>
                ${at}
              </div>

              <div class="card-footer">${Se}</div>
            </div>
          </div>
        `}).join(""),ce=c.contentWindow.document;ce.open(),ce.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <title>พิมพ์ใบปะหน้าพัสดุ - ${d}</title>
        <link id="label-font-link" href="https://fonts.googleapis.com/css2?family=Kanit:wght@400;500;600;700&family=Sarabun:wght@500;600;700;800&display=swap" rel="stylesheet">
        <style>
          @page {
            size: ${l} ${a};
            margin: 0mm;
          }
          * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
          }
          html, body {
            width: ${l};
            margin: 0;
            padding: 0;
            background: #ffffff;
            font-family: 'Sarabun', 'Kanit', 'Leelawadee UI', 'Tahoma', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
            text-rendering: optimizeLegibility;
            -webkit-font-smoothing: antialiased;
          }
          .print-page {
            width: ${l};
            height: ${a};
            max-width: ${l};
            max-height: ${a};
            page-break-after: always;
            break-after: page;
            page-break-inside: avoid;
            break-inside: avoid;
            padding: 0;
            margin: 0;
            box-sizing: border-box;
            display: block;
            overflow: hidden;
          }
          .print-page:last-child {
            page-break-after: auto;
            break-after: auto;
          }
          .print-card {
            width: 100%;
            height: 100%;
            border: none;
            border-radius: 0;
            padding: 3.5mm 5.5mm 1.2mm 5.5mm;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            background: #ffffff;
            color: #000000;
            box-sizing: border-box;
            overflow: hidden;
          }
          .card-grid {
            display: flex;
            width: 100%;
            gap: 4.5mm;
            flex: 1;
            min-height: 0;
          }
          .ls-sender {
            width: 33%;
            font-size: ${C(8.5)};
            line-height: 1.35;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            padding-top: 0.5mm;
            padding-bottom: 1.5mm;
          }
          .sender-top-info {
            display: flex;
            flex-direction: column;
          }
          .sender-name {
            font-size: ${C(10)};
            font-weight: 700;
            margin-bottom: 2px;
            line-height: 1.25;
          }
          .sender-addr {
            font-size: ${C(8.5)};
            font-weight: 500;
            margin-top: 2px;
            line-height: 1.35;
          }
          .sender-phone {
            font-size: ${C(8.5)};
            font-weight: 600;
            margin-top: 3px;
          }
          .ls-meta-bottom {
            margin-top: auto;
            padding-top: 1.5mm;
            display: flex;
            flex-direction: column;
            gap: 0.5mm;
            font-size: ${C(9)};
            line-height: 1.25;
          }
          .meta-system-name {
            font-size: ${C(9)};
            color: #000000;
            font-weight: 700;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            max-width: 39mm;
          }
          .meta-payment-row {
            font-size: ${C(9.5)};
            color: #000000;
            font-weight: 800;
            letter-spacing: 0.3px;
          }
          .meta-special-area {
            display: inline-block;
            width: fit-content;
            margin-top: 0.7mm;
            padding: 0.4mm 1.3mm;
            font-size: ${C(7.6)};
            font-weight: 800;
            line-height: 1.2;
            color: #000000;
            background: #ffffff;
            border: 1.2px solid #000000;
            border-radius: 0.8mm;
            white-space: nowrap;
            letter-spacing: 0;
          }
          .ls-receiver {
            flex: 1;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            padding-bottom: 5.5mm;
            padding-top: 0.5mm;
            padding-left: 0;
            word-break: break-word;
            overflow-wrap: break-word;
            min-width: 0;
          }
          .item-count-note {
            display: flex;
            align-items: baseline;
            justify-content: flex-end;
            font-size: ${C(10.5)};
            font-weight: 700;
            color: #000000;
            line-height: 1.25;
            white-space: nowrap;
            margin-bottom: 2mm;
          }
          .item-count-blank {
            display: inline-block;
            min-width: 18mm;
          }
          .receiver-info-wrap {
            margin-top: auto;
          }
          .port-sender {
            font-size: ${C(8.5)};
            line-height: 1.35;
          }
          .port-receiver {
            flex: 1;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            padding-bottom: 7mm;
            padding-top: 1.5mm;
            word-break: break-word;
            overflow-wrap: break-word;
          }
          .port-meta-bottom {
            margin-top: auto;
            padding-top: 1.5mm;
            padding-bottom: 1.5mm;
            display: flex;
            flex-direction: column;
            gap: 0.5mm;
            font-size: ${C(9)};
            line-height: 1.25;
          }
          .port-meta-bottom .meta-system-name {
            max-width: 64mm;
          }
          .receiver-name {
            font-size: ${C(13.5)};
            font-weight: 700;
            line-height: 1.25;
            margin-bottom: 3px;
          }
          .receiver-name.name-long {
            font-size: ${C(11.5)};
          }
          .receiver-addr {
            font-size: ${C(11)};
            line-height: 1.38;
            font-weight: 600;
          }
          .receiver-addr.addr-long {
            font-size: ${C(9.8)};
            line-height: 1.34;
          }
          .receiver-addr.addr-xlong {
            font-size: ${C(8.8)};
            line-height: 1.3;
          }
          .receiver-zip {
            margin-top: 3px;
            font-size: ${C(14)};
            font-weight: 800;
            letter-spacing: 2px;
            line-height: 1.15;
          }
          .receiver-phone {
            font-size: ${C(11)};
            font-weight: 700;
            margin-top: 3px;
            line-height: 1.25;
          }
          .card-footer {
            text-align: center;
            font-size: ${C(9)};
            font-weight: 600;
            margin-top: auto;
            padding-top: 0;
            padding-bottom: 0.5mm;
          }
        </style>
      </head>
      <body>
        ${Ne}
      </body>
    </html>
  `),ce.close(),m&&clearTimeout(m),m=setTimeout(async()=>{try{if(de||!c.isConnected||!c.contentWindow)return;const y=ce.getElementById("label-font-link");if(y&&!y.sheet&&await Promise.race([new Promise(H=>{y.addEventListener("load",H,{once:!0}),y.addEventListener("error",H,{once:!0})}),new Promise(H=>setTimeout(H,800))]),de||!c.isConnected||!c.contentWindow)return;c.contentWindow.document?.fonts&&await Promise.race([c.contentWindow.document.fonts.ready,new Promise(H=>setTimeout(H,800))])}catch{}if(!(de||!c.isConnected||!c.contentWindow)){c.contentWindow.focus(),c.contentWindow.print();try{const y={},H=Date.now();Te.forEach(ne=>{ne?.id&&(y[`delivery_customers/${ne.id}/labelPrinted`]=!0,y[`delivery_customers/${ne.id}/labelPrintedAt`]=H)}),Object.keys(y).length>0&&await ke(se(ae),y)}catch(y){console.error("Error auto-updating labelPrinted status:",y)}m=null}},150)}let de=!1;Lt(()=>{de=!0,m&&(clearTimeout(m),m=null);const t=document.getElementById("manowzab-label-print-frame");t&&t.remove(),typeof j<"u"&&j.isVisible()&&j.close()});function St(){if(F.value.length===0){j.fire({icon:"warning",title:"ไม่มีรายการที่เลือก",text:"กรุณาเลือกรายการลูกค้าที่ต้องการส่งออกก่อนครับ"});return}const t=v=>`"${String(v??"").replace(/"/g,'""')}"`,e=[["ลำดับ","ชื่อผู้รับ (พิมพ์บนกล่อง)","ชื่อในระบบ (CF)","รูปแบบการส่ง","เบอร์โทร","ที่อยู่","รหัสไปรษณีย์","จำนวนสินค้า","รอบส่ง","โน้ต","ผู้ส่ง","เบอร์ผู้ส่ง","ที่อยู่ผู้ส่ง","พื้นที่พิเศษ"]];F.value.forEach((v,xe)=>{const Se=he(v)||"",Me=ge(v)||"",C=oe(v)||"",Te=te(v)||"",Ne=ye(v),ce=K(v)?N.value:"";e.push([xe+1,t(Se),t(v.name||""),t(Ne),t(Me),t(C),t(Te),v.itemCount||0,t(v.deliveryDate||""),t(v.note||""),t(g.value.name||""),t(g.value.phone||""),t(g.value.address||""),t(ce)])});const n="\uFEFF"+e.map(v=>v.join(",")).join(`
`),i=new Blob([n],{type:"text/csv;charset=utf-8;"}),l=URL.createObjectURL(i),a=document.createElement("a"),c=new Date,d=`${c.getFullYear()}-${String(c.getMonth()+1).padStart(2,"0")}-${String(c.getDate()).padStart(2,"0")}`;a.setAttribute("href",l),a.setAttribute("download",`รายการที่อยู่จัดส่ง_130x76_${d}.csv`),document.body.appendChild(a),a.click(),document.body.removeChild(a),setTimeout(()=>URL.revokeObjectURL(l),1e3),j.fire({icon:"success",title:"ส่งออกไฟล์สำเร็จ!",html:`
      <div style="text-align: left; font-size: 0.9em; line-height: 1.6;">
        ดาวน์โหลดไฟล์ <b>.csv</b> เรียบร้อยแล้ว<br>
        สามารถนำไฟล์นี้ไปกดเปิดในแอปเครื่องพิมพ์ (ปุ่ม <b>Excel</b>) เพื่อพิมพ์สติ๊กเกอร์รวดเดียวได้เลยครับ!
      </div>
    `,confirmButtonColor:"#3b82f6"})}return(t,e)=>(u(),f("div",{class:"slm-overlay",onClick:e[23]||(e[23]=R(n=>t.$emit("close"),["self"]))},[s("div",Jt,[s("div",Xt,[s("div",en,[e[24]||(e[24]=s("span",null,"🏷️ ใบปะหน้าพัสดุ 130x76 mm (แนวนอน)",-1)),s("span",tn,o(F.value.length)+" รายการ",1)]),s("button",{class:"slm-close-btn",onClick:e[0]||(e[0]=n=>t.$emit("close")),title:"ปิด"},[...e[25]||(e[25]=[s("i",{class:"fa-solid fa-xmark"},null,-1)])])]),s("div",nn,[s("div",sn,[s("button",{class:L(["slm-filter-btn",{active:b.value==="unprinted"}]),onClick:e[1]||(e[1]=n=>X("unprinted"))}," ⏳ ยังไม่พิมพ์ ("+o(bt.value)+") ",3),s("button",{class:L(["slm-filter-btn",{active:b.value==="today"}]),onClick:e[2]||(e[2]=n=>X("today"))}," 🚨 ส่งวันนี้ ("+o(We.value)+") ",3),s("button",{class:L(["slm-filter-btn",{active:b.value==="pack-tonight"}]),onClick:e[3]||(e[3]=n=>X("pack-tonight"))}," 📦 แพ็คคืนนี้ ("+o(Ye.value)+") ",3),s("button",{class:L(["slm-filter-btn",{active:b.value==="all-requested"}]),onClick:e[4]||(e[4]=n=>X("all-requested"))}," 🌐 ทั้งหมดที่รอส่ง ("+o(wt.value)+") ",3)]),s("div",an,[s("div",ln,[s("div",on,[e[26]||(e[26]=s("i",{class:"fa-solid fa-magnifying-glass slm-search-icon"},null,-1)),Q(s("input",{type:"text","onUpdate:modelValue":e[5]||(e[5]=n=>E.value=n),class:"slm-search-input",placeholder:"🔍 ค้นหาชื่อลูกค้า / ผู้รับ (เช่น หนิง, ปิยะวาท)..."},null,512),[[ue,E.value]]),E.value?(u(),f("button",{key:0,class:"slm-clear-search",onClick:e[6]||(e[6]=n=>E.value="")},"✕")):S("",!0)]),s("div",rn,[s("button",{class:"slm-mini-btn",onClick:e[7]||(e[7]=n=>h.value=U.value.map(i=>i.id))},[...e[27]||(e[27]=[s("i",{class:"fa-solid fa-check-double"},null,-1),k(" เลือกทั้งหมด ",-1)])]),s("button",{class:"slm-mini-btn",onClick:e[8]||(e[8]=n=>h.value=[])},[...e[28]||(e[28]=[s("i",{class:"fa-solid fa-xmark"},null,-1),k(" ยกเลิกทั้งหมด ",-1)])]),s("button",{class:"slm-mini-btn highlight",onClick:e[9]||(e[9]=n=>h.value=U.value.filter(i=>!i.labelPrinted).map(i=>i.id))},[...e[29]||(e[29]=[s("i",{class:"fa-solid fa-filter"},null,-1),k(" เฉพาะที่ยังไม่พิมพ์ ",-1)])])])]),s("div",dn,[(u(!0),f(be,null,ot(U.value,n=>(u(),f("div",{key:n.id,class:L(["slm-cust-chip",{selected:h.value.includes(n.id),printed:n.labelPrinted,"no-address":!oe(n)}]),onClick:i=>$t(n.id),title:`คลิกเพื่อ ${h.value.includes(n.id)?"ยกเลิก":"เลือก"} ${n.name}`},[s("span",un,[s("i",{class:L(["fa-solid",h.value.includes(n.id)?"fa-square-check":"fa-square"])},null,2)]),s("span",pn,o(n.name),1),n.itemCount?(u(),f("span",fn,"("+o(n.itemCount)+" ชิ้น)",1)):S("",!0),ve(n)>1?(u(),f("span",{key:1,class:"chip-multi-addr-tag",onClick:R(i=>I.value=n,["stop"]),title:`ลูกค้ารายนี้มี ${ve(n)} ที่อยู่ (เลือก: ${Ae(n)||"ที่อยู่นี้"}) — คลิกเพื่อเปลี่ยนที่อยู่จัดส่ง`},[e[30]||(e[30]=s("i",{class:"fa-solid fa-layer-group"},null,-1)),s("span",null,o(ve(n))+" ที่อยู่",1),Ae(n)?(u(),f("span",vn,": "+o(Ae(n)),1)):S("",!0)],8,mn)):S("",!0),s("span",{class:L(["chip-payment-tag",re(n)==="cod"?"is-cod":re(n)==="transfer"?"is-transfer":"is-unspecified"]),onClick:R(i=>Re(n),["stop"]),title:`รูปแบบจัดส่ง: ${ye(n)} (คลิกเพื่อสลับระหว่าง โอน / COD)`},[re(n)==="cod"?(u(),f(be,{key:0},[k("💵 COD")],64)):re(n)==="transfer"?(u(),f(be,{key:1},[k("💳 โอน")],64)):(u(),f(be,{key:2},[k("❓ ยังไม่ระบุ")],64))],10,hn),s("span",{class:L(["chip-status-tag",n.labelPrinted?"is-printed":"is-unprinted"]),onClick:R(i=>At(n),["stop"]),title:n.labelPrinted?"พิมพ์แล้ว (คลิกเพื่อเปลี่ยนเป็นยังไม่พิมพ์)":"ยังไม่พิมพ์ (คลิกเพื่อเปลี่ยนเป็นพิมพ์แล้ว)"},[s("i",{class:L(n.labelPrinted?"fa-solid fa-circle-check":"fa-solid fa-print")},null,2),k(" "+o(n.labelPrinted?"พิมพ์แล้ว":"ยังไม่พิมพ์"),1)],10,gn),oe(n)?K(n)?(u(),f("span",{key:3,class:"chip-special-tag",title:De(n)}," 🏝️ พื้นที่พิเศษ ",8,bn)):q(n).needsReview?(u(),f("span",{key:4,class:"chip-review-tag",title:q(n).reason}," ⚠️ เช็กตำบล ",8,wn)):S("",!0):(u(),f("span",yn," ⚠️ รอที่อยู่ "))],10,cn))),128)),U.value.length===0?(u(),f("div",kn," ไม่พบรายชื่อในหมวดนี้ ")):S("",!0)])]),s("div",_n,[s("div",Cn,[e[31]||(e[31]=s("label",null,[s("i",{class:"fa-solid fa-rotate"}),k(" ทิศทาง:")],-1)),s("div",$n,[s("button",{class:L(["slm-orient-btn",{active:B.value==="landscape"}]),onClick:e[10]||(e[10]=n=>B.value="landscape")}," 🔄 แนวนอน (130x76mm) ",2),s("button",{class:L(["slm-orient-btn",{active:B.value==="portrait"}]),onClick:e[11]||(e[11]=n=>B.value="portrait")}," ↕️ แนวตั้ง (76x130mm) ",2)])]),s("div",An,[e[33]||(e[33]=s("label",null,[s("i",{class:"fa-solid fa-scroll"}),k(" ขนาดฉลาก:")],-1)),Q(s("select",{"onUpdate:modelValue":e[12]||(e[12]=n=>V.value=n),class:"slm-select"},[...e[32]||(e[32]=[s("option",{value:"thermal-76x130"},"สติ๊กเกอร์ 76 x 130 mm (มาตรฐานของคุณ)",-1),s("option",{value:"thermal-100x150"},'สติ๊กเกอร์ 100 x 150 mm (4x6")',-1),s("option",{value:"thermal-80x100"},"สติ๊กเกอร์ 80 x 100 mm",-1),s("option",{value:"a4-grid"},"กระดาษ A4 (สติ๊กเกอร์ 2 คอลัมน์)",-1)])],512),[[rt,V.value]])]),s("div",xn,[e[35]||(e[35]=s("label",null,[s("i",{class:"fa-solid fa-text-height"}),k(" ขนาดตัวหนังสือ:")],-1)),Q(s("select",{"onUpdate:modelValue":e[13]||(e[13]=n=>M.value=n),class:"slm-select",onChange:D},[...e[34]||(e[34]=[s("option",{value:"preview"},"พอดีตามพรีวิว (แนะนำ)",-1),s("option",{value:"compact"},"กะทัดรัด (ย่อ -10%)",-1),s("option",{value:"large"},"ตัวใหญ่ (+20%)",-1)])],544),[[rt,M.value]])]),s("div",Sn,[s("label",{class:"slm-tourism-toggle",title:`ตรวจรวมพื้นที่ท่องเที่ยวพิเศษของ Flash Express (${P.value.counts.tourism} ตำบล เช่น ภูเก็ต สมุย กระบี่ พัทยา เกาะช้าง — มีค่าส่งเพิ่ม +30฿ ขึ้นไป)`},[Q(s("input",{type:"checkbox","onUpdate:modelValue":e[14]||(e[14]=n=>_.value=n),onChange:x},null,544),[[Dt,_.value]]),s("span",null,"รวมท่องเที่ยวพิเศษ ("+o(P.value.counts.tourism)+")",1)],8,Tn),s("button",{type:"button",class:L(["slm-sync-flash-btn",{syncing:$.value}]),disabled:$.value,onClick:J,title:w.value},[s("i",{class:L(["fa-solid fa-rotate",{"slm-spin":$.value}])},null,2),s("span",null,o($.value?"กำลังอัปเดต...":`อัปเดตพื้นที่ Flash (${me.value})`),1)],10,Ln),s("button",{class:"slm-export-excel-btn",onClick:St,title:"ส่งออกไฟล์เพื่อนำเข้าไปเปิดในแอปเครื่องพิมพ์"},[...e[36]||(e[36]=[s("i",{class:"fa-solid fa-file-excel"},null,-1),k(" ส่งออก Excel เข้าแอปปริ้นเตอร์ ",-1)])]),s("button",{class:"slm-toggle-sender-btn",onClick:e[15]||(e[15]=n=>G.value=!G.value)},[e[37]||(e[37]=s("i",{class:"fa-solid fa-store"},null,-1)),k(" "+o(G.value?"ซ่อนข้อมูลร้าน":"แก้ไขข้อมูลร้านผู้ส่ง"),1)])])]),G.value?(u(),f("div",In,[e[38]||(e[38]=s("div",{class:"slm-sender-title"},"🏠 ข้อมูลผู้ส่งและข้อความขอบคุณ (บันทึกจำไว้ในเครื่องอัตโนมัติ)",-1)),s("div",Dn,[Q(s("input",{type:"text","onUpdate:modelValue":e[16]||(e[16]=n=>g.value.name=n),class:"slm-input",placeholder:"ชื่อร้าน (เช่น มะนาวแซ่บ)"},null,512),[[ue,g.value.name]]),Q(s("input",{type:"text","onUpdate:modelValue":e[17]||(e[17]=n=>g.value.phone=n),class:"slm-input",placeholder:"เบอร์โทรผู้ส่ง"},null,512),[[ue,g.value.phone]]),Q(s("input",{type:"text","onUpdate:modelValue":e[18]||(e[18]=n=>g.value.address=n),class:"slm-input slm-col-span",placeholder:"ที่อยู่ผู้ส่ง (บ้านเลขที่ ตำบล อำเภอ จังหวัด รหัสไปรษณีย์)"},null,512),[[ue,g.value.address]]),Q(s("input",{type:"text","onUpdate:modelValue":e[19]||(e[19]=n=>g.value.thankYouText=n),class:"slm-input slm-col-span",placeholder:"ข้อความขอบคุณท้ายใบปะหน้า (เช่น 🙏 ขอบคุณที่อุดหนุนนะคะ ❤️)"},null,512),[[ue,g.value.thankYouText]]),Q(s("input",{type:"text","onUpdate:modelValue":e[20]||(e[20]=n=>A.value=n),class:"slm-input slm-col-span",placeholder:`ข้อความพื้นที่พิเศษมุมล่างซ้าย (ค่าเริ่มต้น: ${Ft(He)})`},null,8,Fn),[[ue,A.value]])])])):S("",!0),s("div",zn,[s("div",En,[s("label",Bn,[s("input",{type:"checkbox",checked:_t.value,onChange:e[21]||(e[21]=n=>Ct(n.target.checked))},null,40,Pn),s("span",null,"เลือก "+o(h.value.length)+" จาก "+o(U.value.length)+" คน",1)]),F.value.length>0?(u(),f("span",Rn,[s("span",On,[e[39]||(e[39]=s("i",{class:"fa-solid fa-circle-check"},null,-1)),k(" มีที่อยู่ "+o(qe.value),1)]),Ke.value>0?(u(),f("span",Mn,[e[40]||(e[40]=s("i",{class:"fa-solid fa-circle-exclamation"},null,-1)),k(" รอที่อยู่ "+o(Ke.value),1)])):S("",!0),ze.value>0?(u(),f("span",{key:1,class:"cnt-item special",title:`พบ ${ze.value} ใบปะหน้าที่อยู่ในพื้นที่พิเศษ Flash Express (จะพิมพ์ ${N.value} ที่มุมล่างซ้าย)`},[e[41]||(e[41]=s("i",{class:"fa-solid fa-triangle-exclamation"},null,-1)),k(" พื้นที่พิเศษ "+o(ze.value),1)],8,Nn)):S("",!0),Ee.value>0?(u(),f("span",{key:2,class:"cnt-item review",title:`มี ${Ee.value} รายการที่รหัสไปรษณีย์มีบางตำบลเป็นพื้นที่พิเศษ แต่ที่อยู่ยังไม่ระบุตำบล`},[e[42]||(e[42]=s("i",{class:"fa-solid fa-magnifying-glass-location"},null,-1)),k(" เช็กตำบล "+o(Ee.value),1)],8,Un)):S("",!0)])):S("",!0)]),s("div",Hn,[s("button",{class:"btn btn-primary slm-print-btn",onClick:xt,disabled:F.value.length===0},[e[43]||(e[43]=s("i",{class:"fa-solid fa-print"},null,-1)),k(" สั่งพิมพ์ใบปะหน้า ("+o(F.value.length)+" ใบ) ",1)],8,jn)])])]),s("div",{class:L(["slm-preview-area",["paper-"+V.value,"mode-"+B.value]])},[F.value.length===0?(u(),f("div",Vn,[...e[44]||(e[44]=[s("i",{class:"fa-solid fa-box-open slm-empty-icon"},null,-1),s("div",null,"ไม่มีรายการที่เลือกพิมพ์ (กรุณาคลิกเลือกรายชื่อลูกค้าด้านบน)",-1)])])):S("",!0),(u(!0),f(be,null,ot(F.value,n=>(u(),f("div",{key:n.id,class:L(["shipping-label-card",["label-"+V.value,B.value==="landscape"?"layout-landscape":"layout-portrait","font-scale-"+M.value]])},[ve(n)>1?(u(),f("div",{key:0,class:"label-multi-addr-banner no-print",onClick:i=>I.value=n,title:"คลิกเพื่อสลับหรือเลือกที่อยู่จัดส่ง"},[s("div",Yn,[e[47]||(e[47]=s("i",{class:"fa-solid fa-layer-group"},null,-1)),s("span",null,[e[45]||(e[45]=k("มี ",-1)),s("b",null,o(ve(n))+" ที่อยู่",1),e[46]||(e[46]=k(" • กำลังเลือกส่งที่: ",-1)),s("b",qn,o(Ae(n)||"ที่อยู่นี้"),1)])]),s("button",{class:"banner-switch-btn",type:"button",onClick:R(i=>I.value=n,["stop"])},[...e[48]||(e[48]=[s("i",{class:"fa-solid fa-arrow-right-arrow-left"},null,-1),k(" สลับ/เลือกที่อยู่ ",-1)])],8,Kn)],8,Wn)):S("",!0),q(n).needsReview||Ie(n)?(u(),f("div",{key:1,class:L(["label-special-review-banner no-print",{"is-active":K(n)}])},[s("div",Gn,[s("i",{class:L(["fa-solid",K(n)?"fa-triangle-exclamation":"fa-magnifying-glass-location"])},null,2),q(n).needsReview&&!Ie(n)?(u(),f("span",Zn,o(q(n).reason),1)):$e(n)===!0?(u(),f("span",Qn,[e[49]||(e[49]=k(" เปิดป้าย ",-1)),s("b",null,o(N.value),1),e[50]||(e[50]=k(" ด้วยตนเองสำหรับใบนี้ ",-1))])):(u(),f("span",Jn," ซ่อนป้ายพื้นที่พิเศษชั่วคราวสำหรับใบนี้ ("+o(q(n).reason)+") ",1))]),s("button",{class:"banner-special-btn",type:"button",onClick:R(i=>Fe(n),["stop"])},o(K(n)?"ซ่อนป้ายนี้":"ใส่ป้ายพื้นที่พิเศษ"),9,Xn)],2)):S("",!0),B.value==="landscape"?(u(),f("div",es,[s("div",ts,[s("div",ns,[s("div",ss,o(g.value.name||"มะนาวแซ่บ"),1),s("div",as,o(g.value.address||"191 หมู่3 ต.ขามใหญ่ อ.เมือง จ.อุบลราชธานี 34000"),1),s("div",is,"โทร. "+o(g.value.phone||"095-155-5706"),1)]),s("div",ls,[s("div",{class:"ls-meta-text system-name",title:`ชื่อลูกค้าในระบบ: ${n.name}`},[s("span",null,o(Pe(n)),1),s("span",{class:"ls-contact-tag",onClick:R(i=>Qe(n),["stop"]),title:"คลิกเพื่อสลับช่องทางติดต่อ (Line / LineOA / โทร)"}," ("+o(Oe(n))+") ",9,rs)],8,os),s("div",{class:"ls-meta-text payment-text",onClick:R(i=>Re(n),["stop"]),title:"คลิกเพื่อสลับ โอน / COD"},o(ye(n)),9,ds),K(n)?(u(),f("div",{key:0,class:"ls-special-area-tag",onClick:R(i=>Fe(n),["stop"]),title:`${De(n)} (คลิกเพื่อซ่อน/สลับเฉพาะใบนี้)`},o(N.value),9,cs)):S("",!0)])]),s("div",us,[e[51]||(e[51]=s("div",{class:"ls-item-count-note"},[s("span",null,"สินค้า"),s("span",{class:"item-count-blank"}),s("span",null,"ชิ้น")],-1)),s("div",ps,[s("div",fs,o(he(n)),1),s("div",ms,o(Be(n)||"⚠️ ยังไม่มีที่อยู่จัดส่ง (กรุณานำเข้าจาก Note หรือพิมพ์เพิ่ม)"),1),te(n)?(u(),f("div",vs,[s("span",hs,o(te(n)),1)])):S("",!0),s("div",gs," โทร "+o(ge(n)||"-"),1)])])])):(u(),f("div",ys,[s("div",bs,[s("div",ws,[s("div",ks,o(g.value.name||"มะนาวแซ่บ"),1),s("div",_s,o(g.value.address||"191 หมู่3 ต.ขามใหญ่ อ.เมือง จ.อุบลราชธานี 34000"),1),s("div",Cs,"โทร. "+o(g.value.phone||"095-155-5706"),1)])]),s("div",$s,[e[52]||(e[52]=s("div",{class:"ls-item-count-note portrait-item-count"},[s("span",null,"สินค้า"),s("span",{class:"item-count-blank"}),s("span",null,"ชิ้น")],-1)),s("div",As,[s("div",xs,o(he(n)),1),s("div",Ss,o(Be(n)||"⚠️ ยังไม่มีที่อยู่จัดส่ง (กรุณานำเข้าจาก Note หรือพิมพ์เพิ่ม)"),1),te(n)?(u(),f("div",Ts,[s("span",Ls,o(te(n)),1)])):S("",!0),s("div",Is," โทร "+o(ge(n)||"-"),1)])]),s("div",Ds,[s("div",{class:"ls-meta-text system-name",title:`ชื่อลูกค้าในระบบ: ${n.name}`},[s("span",null,o(Pe(n)),1),s("span",{class:"ls-contact-tag",onClick:R(i=>Qe(n),["stop"]),title:"คลิกเพื่อสลับช่องทางติดต่อ (Line / LineOA / โทร)"}," ("+o(Oe(n))+") ",9,zs)],8,Fs),s("div",{class:"ls-meta-text payment-text",onClick:R(i=>Re(n),["stop"]),title:"คลิกเพื่อสลับ โอน / COD"},o(ye(n)),9,Es),K(n)?(u(),f("div",{key:0,class:"ls-special-area-tag",onClick:R(i=>Fe(n),["stop"]),title:`${De(n)} (คลิกเพื่อซ่อน/สลับเฉพาะใบนี้)`},o(N.value),9,Bs)):S("",!0)])])),s("div",Ps,o(g.value.thankYouText||"🙏 ขอบคุณที่อุดหนุนนะคะ ❤️"),1)],2))),128))],2)]),Ce.value?(u(),It(Yt,{key:0,customer:Ce.value,addressBook:r.addressBook,onClose:e[22]||(e[22]=n=>I.value=null)},null,8,["customer","addressBook"])):S("",!0)]))}},Ws=Bt(Rs,[["__scopeId","data-v-e63dcf25"]]);export{Ws as default};
