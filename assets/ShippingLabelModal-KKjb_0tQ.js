import{r as A,w as Ue,a as At,c as w,o as Bt,f as u,e as c,h as s,d as It,g as h,t as o,l as $,j as E,v as de,i as b,F as ce,k as Me,m as C,D as dt,M as zt,u as je,s as Lt}from"./vendor-vue-LWr2ccO3.js";import{u as Ke,r as _e,d as Tt}from"./vendor-firebase-CxqPJO3V.js";import{_ as Ft,d as xe}from"./swalConfig-Bdr5WrMs.js";import{b0 as qe,b2 as Dt,b1 as Ve,ap as ue,au as Pt,al as I,aL as Nt,aC as ct,aK as Et,b5 as Ot,ax as Rt,b6 as Ut,aw as Mt}from"./customer-y65QToeh.js";import{g as jt,s as Kt,p as qt,a as Vt}from"./specialShippingFeePrompt-9gyWx5pg.js";import Wt from"./CustomerAddressModal-Dwy-nG0a.js";import{S as _}from"./vendor-sweetalert-DE6NlnlT.js";import"./thaiDateUtils-Lnwpd_nn.js";function We(y){return JSON.stringify([y.name,y.deliveryDate,y.lastDoneId,y.selectedAddressId,y.recipientName,y.phone,y.address,y.postalCode,y.paymentType,y.contactChannel,y.specialShippingFee])}function Ht(y,D,p){if(!(!y||y.status==="done"||We(y)!==We(D)))return{...y,labelPrinted:!0,labelPrintedAt:p}}const Yt={class:"slm-modal"},Jt={class:"slm-header no-print"},Zt={class:"slm-title"},Gt={class:"slm-count-badge"},Qt={class:"slm-controls no-print"},Xt={class:"slm-filter-group"},en={class:"slm-customer-selector"},tn={class:"slm-selector-header"},nn={class:"slm-search-box"},sn={class:"slm-quick-select-btns"},an={class:"slm-chips-scroll"},ln=["onClick","title"],on={class:"chip-checkbox"},rn={class:"chip-name"},dn={key:0,class:"chip-items"},cn=["onClick","title"],un={key:0,class:"chip-active-lbl"},pn=["onClick","title"],fn=["onClick","title"],mn={key:2,class:"chip-warn-tag",title:"ยังไม่มีที่อยู่"},vn=["onClick","title"],gn=["title"],hn={key:0,class:"slm-no-chips"},bn={class:"slm-options-row"},yn={class:"slm-select-wrap"},Cn={class:"slm-orient-tabs"},kn={class:"slm-select-wrap"},wn={class:"slm-select-wrap"},$n={style:{display:"flex",gap:"8px","flex-wrap":"wrap","align-items":"center"}},_n=["title"],xn=["disabled","title"],Sn={key:0,class:"slm-sender-box"},An={class:"slm-sender-grid"},Bn=["placeholder"],In={class:"slm-select-bar"},zn={style:{display:"flex","align-items":"center",gap:"12px","flex-wrap":"wrap"}},Ln={class:"slm-check-all"},Tn=["checked"],Fn={key:0,class:"slm-addr-counter"},Dn={class:"cnt-item has"},Pn={key:0,class:"cnt-item missing"},Nn=["title"],En=["title"],On={style:{display:"flex",gap:"8px"}},Rn=["disabled"],Un={key:0,class:"slm-empty-state no-print"},Mn=["onClick"],jn={class:"banner-text"},Kn={class:"highlight-label"},qn=["onClick"],Vn={class:"lsf-header"},Wn={class:"lsf-zone-title"},Hn={key:0,class:"lsf-custom-pill"},Yn=["onClick"],Jn={class:"lsf-controls"},Zn={class:"lsf-presets"},Gn=["onClick","title"],Qn={class:"lsf-input-wrap",title:"พิมพ์ค่าจัดส่งพื้นที่พิเศษของคนนี้แล้วกด Enter"},Xn=["value","onChange","onKeydown"],es=["onClick","title"],ts={key:2,class:"label-special-review-banner no-print"},ns={class:"banner-text"},ss={key:0},as={key:1},is=["onClick"],ls={key:3,class:"label-main-grid"},os={class:"ls-sender-col"},rs={class:"ls-sender-info"},ds={class:"ls-sender-name"},cs={class:"ls-sender-addr",style:{"white-space":"pre-line"}},us={class:"ls-sender-phone"},ps={class:"ls-bottom-left"},fs=["title"],ms=["onClick"],vs=["onClick"],gs=["onClick","title"],hs={class:"ls-receiver-col"},bs={class:"ls-receiver-info"},ys={class:"ls-receiver-name"},Cs={class:"ls-receiver-addr"},ks={key:0,class:"ls-receiver-zip"},ws={class:"zip-big"},$s={class:"ls-receiver-phone"},_s={key:4,class:"label-portrait-body"},xs={class:"label-sender-block"},Ss={class:"sender-body"},As={class:"sender-name-line"},Bs={class:"sender-addr-line",style:{"white-space":"pre-line"}},Is={class:"sender-phone-line"},zs={class:"label-receiver-block"},Ls={class:"receiver-body"},Ts={class:"receiver-name"},Fs={class:"receiver-address"},Ds={key:0,class:"receiver-zipcode"},Ps={class:"zip-num"},Ns={class:"receiver-phone"},Es={class:"portrait-meta-bottom"},Os=["title"],Rs=["onClick"],Us=["onClick"],Ms=["onClick","title"],js={class:"label-thankyou-footer"},Ks={__name:"ShippingLabelModal",props:{customers:{type:Array,default:()=>[]},addressBook:{type:Object,default:()=>({})},initialSelectedId:{type:String,default:null}},emits:["close"],setup(y){let D=null;const p=y,z=A("unprinted"),O=A("landscape"),G=A("thermal-76x130"),Q=A(localStorage.getItem("manowzab_label_font_scale")||"preview"),me=A(!1),k=A([]),R=A(""),K=A(null),Se=A(jt()),q=A(!1),X=A(localStorage.getItem("manowzab_flash_include_tourism")!=="false"),ve=A(localStorage.getItem("manowzab_special_area_label")||qe),Ae=A({}),V=w(()=>Rt(Se.value)),ut=w(()=>{const t=V.value.counts;return X.value?t.total:t.upcountry}),W=w(()=>String(ve.value||"").trim()||qe),pt=w(()=>{const t=Se.value,e=V.value.counts,n=Ut(t),a=t?.lastDiff&&(t.lastDiff.addedCount>0||t.lastDiff.removedCount>0)?` • ล่าสุดเปลี่ยน +${t.lastDiff.addedCount}/-${t.lastDiff.removedCount}`:"";return`ข้อมูลทางการ Flash Express: พื้นที่ห่างไกล ${e.upcountry} ตำบล (${e.upcountryZips} รหัส) + ท่องเที่ยวพิเศษ ${e.tourism} ตำบล (${e.tourismZips} รหัส) • ตรวจล่าสุด ${n}${a} — อัปเดตอัตโนมัติทุก 24 ชม. (คลิกเพื่อตรวจตอนนี้)`});Ue(ve,t=>{localStorage.setItem("manowzab_special_area_label",String(t||"").trim())});function ft(){localStorage.setItem("manowzab_flash_include_tourism",X.value?"true":"false")}async function He({force:t=!1}={}){if(!q.value){q.value=!0;try{const e=await Kt({force:t});if(Z)return;if(e?.dataset&&(Se.value=e.dataset),e?.changed&&e?.diff)_.fire({icon:"info",title:`อัปเดตพื้นที่พิเศษ Flash Express (+${e.diff.addedCount} เพิ่ม, -${e.diff.removedCount} ลบ)`,toast:!0,position:"top-end",timer:3500,showConfirmButton:!1});else if(t)if(e?.status==="fallback")_.fire({icon:"warning",title:"เชื่อมต่อ Flash Express ไม่ได้ชั่วคราว — ใช้ข้อมูลสำรองล่าสุดอยู่",toast:!0,position:"top-end",timer:2800,showConfirmButton:!1});else{const n=X.value?V.value.counts.total:V.value.counts.upcountry;_.fire({icon:"success",title:`พื้นที่พิเศษ Flash Express เป็นปัจจุบันแล้ว (${n} ตำบล)`,toast:!0,position:"top-end",timer:2200,showConfirmButton:!1})}}catch(e){console.warn("[ShippingLabelModal] Flash special areas sync warning:",e)}finally{Z||(q.value=!1)}}}function mt(){He({force:!0})}function vt(){localStorage.setItem("manowzab_label_font_scale",Q.value)}const Ye=w(()=>K.value?p.customers.find(t=>t.id===K.value.id)||K.value:null),m=A({name:localStorage.getItem("manowzab_sender_name")||"มะนาวแซ่บ",phone:localStorage.getItem("manowzab_sender_phone")||"095-155-5706",address:localStorage.getItem("manowzab_sender_address")||"191 หมู่3 ต.ขามใหญ่ อ.เมือง จ.อุบลราชธานี 34000",thankYouText:localStorage.getItem("manowzab_sender_thankyou")||"🙏 ขอบคุณที่อุดหนุนนะคะ ❤️"});Ue(m,t=>{localStorage.setItem("manowzab_sender_name",t.name||""),localStorage.setItem("manowzab_sender_phone",t.phone||""),localStorage.setItem("manowzab_sender_address",t.address||""),localStorage.setItem("manowzab_sender_thankyou",t.thankYouText||"")},{deep:!0});function ee(t){if(!t)return 1/0;const e=new Date;e.setHours(0,0,0,0);const n=new Date(t);return n.setHours(0,0,0,0),Math.ceil((n-e)/(1e3*60*60*24))}const F=w(()=>[...p.customers.filter(e=>p.initialSelectedId&&e.id===p.initialSelectedId?!0:e&&e.status!=="done"&&e.deliveryDate&&typeof e.deliveryDate=="string"&&e.deliveryDate.trim()!=="")].sort((e,n)=>{const a=ee(e.deliveryDate),l=ee(n.deliveryDate);return a!==l?a-l:(e.deliveryDate||"").localeCompare(n.deliveryDate||"")})),gt=w(()=>F.value.filter(t=>!t.labelPrinted).length),Je=w(()=>F.value.filter(t=>ee(t.deliveryDate)===0).length),Ze=w(()=>F.value.filter(t=>ee(t.deliveryDate)===1).length),ht=w(()=>F.value.length),L=w(()=>{let t=F.value;if(z.value==="unprinted"?t=F.value.filter(e=>!e.labelPrinted):z.value==="today"?t=F.value.filter(e=>ee(e.deliveryDate)===0):z.value==="pack-tonight"&&(t=F.value.filter(e=>ee(e.deliveryDate)===1)),p.initialSelectedId){const e=F.value.find(n=>n.id===p.initialSelectedId);e&&!t.some(n=>n.id===p.initialSelectedId)&&(t=[e,...t])}if(R.value.trim()){const e=R.value.trim().toLowerCase();t=t.filter(n=>{const a=(n.name||"").toLowerCase(),l=(n.recipientName||"").toLowerCase(),i=(J(n)||"").toLowerCase();return a.includes(e)||l.includes(e)||i.includes(e)})}return t}),x=w(()=>L.value.filter(t=>k.value.includes(t.id))),Ge=w(()=>x.value.filter(t=>!!J(t)).length),Qe=w(()=>x.value.length-Ge.value),bt=w(()=>{const t=Object.create(null),e=V.value,n=X.value;for(const a of F.value){if(!a?.id)continue;const l=M(a);t[a.id]=Mt(e,{address:l.address||"",postalCode:l.postalCode||""},{includeTourism:n})}return t});function B(t){return t?.id?bt.value[t.id]||{isSpecial:!1,needsReview:!1,reason:"",category:null,categoryLabel:""}:{isSpecial:!1,needsReview:!1,reason:"",category:null,categoryLabel:""}}function Xe(t){if(!t?.id)return"";const e=M(t);return`${t.id}::${(e.postalCode||"").trim()}::${(e.address||"").trim()}`}function ge(t){const e=Xe(t);return e?Ae.value[e]:void 0}function Be(t){return ge(t)!==void 0}function P(t){if(!t?.id)return!1;const e=ge(t);return e!==void 0?!!e:!!B(t).isSpecial}function U(t){return Pt(t,p.addressBook)}function pe(t){return U(t)??Ve(W.value)}function H(t){return Et({template:W.value,feeBaht:U(t)})}function yt(t){const e=B(t);if(ge(t)===!0&&!e.isSpecial)return"เปิดป้ายพื้นที่พิเศษด้วยตนเอง";const n=Nt(e,{labelText:W.value,labelFeeBaht:U(t)??void 0});return n?.surchargeText?`${n.zoneTypeLabel} (Flash ${n.surchargeText})`:e.categoryLabel||"พื้นที่พิเศษ"}function Ie(t){const e=B(t),n=U(t),a=n!==null?` • กำหนดค่าส่งเฉพาะคนนี้ ${n} บาท`:` • ค่าส่งเริ่มต้น ${pe(t)} บาท`;return ge(t)===!0&&!e.isSpecial?`เปิดป้าย ${H(t)} ด้วยตนเอง${a}`:`${e.reason||H(t)}${a}`}async function he(t,e){if(!t?.id)return;const n=e===null||e==="",a=n?null:ct(e);if(!n&&a===null){_.fire({icon:"warning",title:"กรุณากรอกค่าจัดส่ง 1 - 9,999 บาท",toast:!0,position:"top-end",timer:2e3,showConfirmButton:!1});return}const l=await Vt(t,a,p.addressBook);if(!l.ok){_.fire({icon:"error",title:"บันทึกค่าจัดส่งพื้นที่พิเศษไม่สำเร็จ",toast:!0,position:"top-end",timer:2200,showConfirmButton:!1});return}const i=Ve(W.value);_.fire({icon:"success",title:l.fee!==null?`ตั้งค่าส่ง "${t.name}" เป็น ${l.fee}฿ แล้ว`:`รีเซ็ตค่าส่ง "${t.name}" เป็นค่าเริ่มต้น (${i}฿) แล้ว`,toast:!0,position:"top-end",timer:1800,showConfirmButton:!1})}function et(t,e){const n=String(e?.target?.value??"").trim();if(!n){he(t,null);return}const a=ct(n);if(a===null){e?.target&&(e.target.value=String(pe(t))),_.fire({icon:"warning",title:"กรุณากรอกค่าจัดส่งเป็นตัวเลข 1 - 9,999 บาท",toast:!0,position:"top-end",timer:2e3,showConfirmButton:!1});return}a!==U(t)&&he(t,a)}async function ze(t){t?.id&&await qt({customer:t,addressBook:p.addressBook,specialInfo:B(t),templateLabel:W.value})}function tt(t){const e=Xe(t);if(!e)return;const n=!P(t),a=!!B(t).isSpecial,l={...Ae.value};n===a?delete l[e]:l[e]=n,Ae.value=l}const Le=w(()=>x.value.filter(t=>P(t)).length),Te=w(()=>x.value.filter(t=>B(t).needsReview&&!Be(t)).length),Ct=w(()=>L.value.length>0&&k.value.length===L.value.length);Ue(()=>p.initialSelectedId,t=>{t?(z.value="all-requested",k.value=[t],R.value=""):(z.value="all-requested",k.value=L.value.map(e=>e.id))},{immediate:!0}),At(()=>{p.initialSelectedId?(z.value="all-requested",k.value=[p.initialSelectedId],R.value=""):Je.value>0?Y("today"):Ze.value>0?Y("pack-tonight"):Y("all-requested"),He({force:!1})});function Y(t){z.value=t,k.value=L.value.map(e=>e.id)}function kt(t){t?k.value=L.value.map(e=>e.id):k.value=[]}function wt(t){const e=k.value.indexOf(t);e>-1?k.value.splice(e,1):k.value.push(t)}async function $t(t){const e=!t.labelPrinted;try{await Ke(_e(xe,`delivery_customers/${t.id}`),{labelPrinted:e,labelPrintedAt:e?Date.now():null}),_.fire({icon:"success",title:e?`ทำเครื่องหมาย "${t.name}" พิมพ์แล้ว`:`ยกเลิกสถานะพิมพ์แล้วของ "${t.name}"`,toast:!0,position:"top-end",timer:1500,showConfirmButton:!1})}catch(n){console.error("Error updating printed status:",n)}}function te(t){if(!t)return[];const e=t.ambiguousName?"":ue(t.name).replace(/[.#$[\]/]/g,"_"),n=t.addresses,a=p.addressBook&&p.addressBook[e]?.addresses,l=n||a;let i=[];if(Array.isArray(l)?i=l.filter(Boolean):l&&typeof l=="object"&&(i=Object.values(l).filter(Boolean)),i.length>0)return i;if(t.address&&t.address.trim()){const d=M(t);return d&&d.address?[d]:[]}return[]}function fe(t){return te(t).length}function be(t){if(!t)return"";const e=te(t);if(!e||e.length===0)return"";if(t.selectedAddressId){const n=e.find(a=>a.id===t.selectedAddressId);if(n)return n.label||(n.recipientName?`${n.recipientName}`:"")}if(t.address&&t.address.trim()){const n=t.address.trim(),a=e.find(l=>l.address&&l.address.trim()===n);if(a)return a.label||(a.recipientName?`${a.recipientName}`:"")}return e[0]?.label||""}function M(t){if(t.address)return{recipientName:t.recipientName||"",phone:t.phone||"",address:t.address||"",postalCode:t.postalCode||""};const e=t.ambiguousName?"":ue(t.name).replace(/[.#$[\]/]/g,"_");return p.addressBook&&p.addressBook[e]?p.addressBook[e]:{recipientName:"",phone:"",address:"",postalCode:""}}function ne(t){if(t.recipientName&&t.recipientName.trim())return t.recipientName.trim();const e=M(t);return e&&e.recipientName&&e.recipientName.trim()?e.recipientName.trim():t.name}function se(t){return M(t).phone}function J(t){return M(t).address}function j(t){const e=M(t);if(e.postalCode)return e.postalCode;const n=(e.address||"").match(/\b[1-9]\d{4}\b(?!\/|\d)/);return n?n[0]:""}function Fe(t){return Ot({rawAddress:J(t)||"",recipientName:ne(t),phone:se(t),postalCode:j(t)})}function De(t,e=15){const n=(t?.name||"-").trim();return n.length<=e?n:n.slice(0,e).trim()+"…"}function ae(t){if(!t)return"";if(t.paymentType){const r=String(t.paymentType).trim().toLowerCase();if(r==="cod"||r==="ปลายทาง"||r==="เก็บเงินปลายทาง"||r==="เก็บปลายทาง")return"cod";if(r==="transfer"||r==="โอน"||r==="โอนเงิน")return"transfer"}const e=t.ambiguousName?"":ue(t.name).replace(/[.#$[\]/]/g,"_"),n=p.addressBook&&e?p.addressBook[e]:null;if(n&&n.paymentType){const r=String(n.paymentType).trim().toLowerCase();if(r==="cod"||r==="ปลายทาง"||r==="เก็บเงินปลายทาง"||r==="เก็บปลายทาง")return"cod";if(r==="transfer"||r==="โอน"||r==="โอนเงิน")return"transfer"}const a=te(t),l=t.selectedAddressId?a.find(r=>r.id===t.selectedAddressId):a[0];if(l&&l.paymentType){const r=String(l.paymentType).trim().toLowerCase();if(r==="cod"||r==="ปลายทาง"||r==="เก็บเงินปลายทาง"||r==="เก็บปลายทาง")return"cod";if(r==="transfer"||r==="โอน"||r==="โอนเงิน")return"transfer"}const i=(t.note||"").toLowerCase(),d=(t.address||"").toLowerCase();return i.includes("cod")||i.includes("ปลายทาง")||i.includes("เก็บเงิน")||d.includes("cod")||d.includes("ปลายทาง")?"cod":""}function ie(t){const e=ae(t);if(e==="cod"){const n=(t?.note||"").match(/(?:cod|ปลายทาง)\s*[:=]?\s*(\d+)/i);return n&&n[1]?`COD (${n[1]}฿)`:"COD"}return e==="transfer"?"โอน":"ยังไม่ระบุ"}async function Pe(t){if(!t)return;const e=ae(t),n=e==="cod"?"transfer":e==="transfer"?"cod":"transfer";t.paymentType=n;const a=Date.now(),l=t.ambiguousName?"":ue(t.name).replace(/[.#$[\]/]/g,"_"),i={[`delivery_customers/${t.id}/paymentType`]:n,[`delivery_customers/${t.id}/updatedAt`]:a,[`delivery_customers/${t.id}/labelPrinted`]:!1,[`delivery_customers/${t.id}/labelPrintedAt`]:null};l&&(i[`address_book/${l}/paymentType`]=n,i[`address_book/${l}/name`]=t.name.trim(),i[`address_book/${l}/updatedAt`]=a,p.addressBook&&p.addressBook[l]&&(p.addressBook[l].paymentType=n));const d=te(t);if(d.length>0){const r=d.map(f=>({...f,paymentType:t.selectedAddressId&&f.id===t.selectedAddressId||d.length===1?n:f.paymentType||n}));i[`delivery_customers/${t.id}/addresses`]=r,l&&(i[`address_book/${l}/addresses`]=r)}try{await Ke(_e(xe),i),_.fire({icon:"success",title:`บันทึกรูปแบบ "${t.name}" เป็น "${n==="cod"?"COD":"โอน"}" ไว้ในประวัติลูกค้าแล้ว`,toast:!0,position:"top-end",timer:1500,showConfirmButton:!1})}catch(r){console.error("Error toggling paymentType:",r)}}function nt(t){if(!t)return"";if(t.contactChannel){const i=String(t.contactChannel).trim().toLowerCase();if(i==="lineoa"||i==="line_oa"||i==="line-oa")return"lineoa";if(i==="phone"||i==="tel"||i==="โทร"||i==="โทรศัพท์")return"phone";if(i==="line")return"line"}const e=t.ambiguousName?"":ue(t.name).replace(/[.#$[\]/]/g,"_"),n=p.addressBook&&e?p.addressBook[e]:null;if(n&&n.contactChannel){const i=String(n.contactChannel).trim().toLowerCase();if(i==="lineoa"||i==="line_oa"||i==="line-oa")return"lineoa";if(i==="phone"||i==="tel"||i==="โทร"||i==="โทรศัพท์")return"phone";if(i==="line")return"line"}const a=te(t),l=t.selectedAddressId?a.find(i=>i.id===t.selectedAddressId):a[0];if(l&&l.contactChannel){const i=String(l.contactChannel).trim().toLowerCase();if(i==="lineoa"||i==="line_oa"||i==="line-oa")return"lineoa";if(i==="phone"||i==="tel"||i==="โทร"||i==="โทรศัพท์")return"phone";if(i==="line")return"line"}return""}function ye(t){const e=nt(t);return e==="lineoa"?"LineOA":e==="phone"?"โทร":e==="line"?"Line":"-"}async function st(t){if(!t)return;const e=nt(t),n=e==="line"?"lineoa":e==="lineoa"?"phone":"line";t.contactChannel=n;const a=Date.now(),l=t.ambiguousName?"":ue(t.name).replace(/[.#$[\]/]/g,"_"),i={[`delivery_customers/${t.id}/contactChannel`]:n,[`delivery_customers/${t.id}/updatedAt`]:a,[`delivery_customers/${t.id}/labelPrinted`]:!1,[`delivery_customers/${t.id}/labelPrintedAt`]:null};l&&(i[`address_book/${l}/contactChannel`]=n,i[`address_book/${l}/name`]=t.name.trim(),i[`address_book/${l}/updatedAt`]=a,p.addressBook&&p.addressBook[l]&&(p.addressBook[l].contactChannel=n));const d=te(t);if(d.length>0){const r=d.map(f=>({...f,contactChannel:t.selectedAddressId&&f.id===t.selectedAddressId||d.length===1?n:f.contactChannel||n}));i[`delivery_customers/${t.id}/addresses`]=r,l&&(i[`address_book/${l}/addresses`]=r)}try{await Ke(_e(xe),i);const r=n==="lineoa"?"LineOA":n==="phone"?"โทรศัพท์":"Line";_.fire({icon:"success",title:`บันทึกช่องทางติดต่อ "${t.name}" เป็น "${r}" เรียบร้อย`,toast:!0,position:"top-end",timer:1500,showConfirmButton:!1})}catch(r){console.error("Error toggling contactChannel:",r)}}function _t(){if(x.value.length===0)return;const t=document.getElementById("manowzab-label-print-frame");t&&t.remove();const e=O.value==="landscape";let n=76,a=130;G.value==="thermal-100x150"?(n=100,a=150):G.value==="thermal-80x100"&&(n=80,a=100);const l=e?`${a}mm`:`${n}mm`,i=e?`${n}mm`:`${a}mm`,d=document.createElement("iframe");d.id="manowzab-label-print-frame",d.style.position="fixed",d.style.left="-9999px",d.style.top="0",d.style.width=l,d.style.height=i,d.style.border="0",d.style.visibility="hidden",d.style.pointerEvents="none",d.style.zIndex="-9999",document.body.appendChild(d);const r=I(m.value.name||"มะนาวแซ่บ"),f=I(m.value.phone||"095-155-5706"),Ce=I(m.value.address||"191 หมู่3 ต.ขามใหญ่ อ.เมือง จ.อุบลราชธานี 34000").replace(/\n/g,"<br>"),ke=I(m.value.thankYouText||"🙏 ขอบคุณที่อุดหนุนนะคะ ❤️"),Ne=Q.value==="compact"?.9:Q.value==="large"?1.2:1,g=v=>`${(v*Ne).toFixed(1)}pt`,le=JSON.parse(JSON.stringify(x.value)),we=v=>JSON.stringify([We(v),M(v).address,se(v),ne(v),j(v),ie(v),ye(v),P(v),H(v)]),Ee=le.map(we),St=le.map(v=>{const Oe=ne(v),oe=Fe(v)||"⚠️ ยังไม่มีที่อยู่จัดส่ง",S=I(Oe),T=I(oe),N=I(j(v)),Re=I(se(v)||"-"),re=I(ie(v)),at=I(De(v)),it=I(ye(v)),lt=P(v)?`<div class="meta-special-area">${I(H(v))}</div>`:"",ot=Oe.length>26?"name-long":"",rt=oe.length>130?"addr-xlong":oe.length>85?"addr-long":"";return e?`
          <div class="print-page">
            <div class="print-card landscape">
              <div class="card-grid">
                <!-- Left: Sender + Bottom-Left System Info -->
                <div class="ls-sender">
                  <div class="sender-top-info">
                    <div class="sender-name">${r}</div>
                    <div class="sender-addr">${Ce}</div>
                    <div class="sender-phone">โทร. ${f}</div>
                  </div>

                  <!-- 📌 Bottom-Left Meta on Printed Label (Plain Text) -->
                  <div class="ls-meta-bottom">
                    <div class="meta-system-name">${at} (${it})</div>
                    <div class="meta-payment-row">${re}</div>
                    ${lt}
                  </div>
                </div>

                <!-- Right: Top-Right Item Count Note + Receiver -->
                <div class="ls-receiver">
                  <div class="item-count-note"><span>สินค้า</span><span class="item-count-blank"></span><span>ชิ้น</span></div>
                  <div class="receiver-info-wrap">
                    <div class="receiver-name ${ot}">${S}</div>
                    <div class="receiver-addr ${rt}">${T}</div>
                    ${N?`<div class="receiver-zip">${N}</div>`:""}
                    <div class="receiver-phone">โทร ${Re}</div>
                  </div>
                </div>
              </div>

              <!-- Thank you footer -->
              <div class="card-footer">${ke}</div>
            </div>
          </div>
        `:`
          <div class="print-page">
            <div class="print-card portrait">
              <div class="port-sender">
                <div class="sender-name">${r}</div>
                <div class="sender-addr">${Ce}</div>
                <div class="sender-phone">โทร. ${f}</div>
              </div>

              <div class="port-receiver">
                <div class="item-count-note"><span>สินค้า</span><span class="item-count-blank"></span><span>ชิ้น</span></div>
                <div class="receiver-info-wrap">
                  <div class="receiver-name ${ot}">${S}</div>
                  <div class="receiver-addr ${rt}">${T}</div>
                  ${N?`<div class="receiver-zip">${N}</div>`:""}
                  <div class="receiver-phone">โทร ${Re}</div>
                </div>
              </div>

              <!-- Portrait Bottom-Left Meta (Plain Text) -->
              <div class="port-meta-bottom">
                <div class="meta-system-name">${at} (${it})</div>
                <div class="meta-payment-row">${re}</div>
                ${lt}
              </div>

              <div class="card-footer">${ke}</div>
            </div>
          </div>
        `}).join(""),$e=d.contentWindow.document;$e.open(),$e.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <title>พิมพ์ใบปะหน้าพัสดุ - ${r}</title>
        <link id="label-font-link" href="https://fonts.googleapis.com/css2?family=Kanit:wght@400;500;600;700&family=Sarabun:wght@500;600;700;800&display=swap" rel="stylesheet">
        <style>
          @page {
            size: ${l} ${i};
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
            height: ${i};
            max-width: ${l};
            max-height: ${i};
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
            font-size: ${g(8.5)};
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
            font-size: ${g(10)};
            font-weight: 700;
            margin-bottom: 2px;
            line-height: 1.25;
          }
          .sender-addr {
            font-size: ${g(8.5)};
            font-weight: 500;
            margin-top: 2px;
            line-height: 1.35;
          }
          .sender-phone {
            font-size: ${g(8.5)};
            font-weight: 600;
            margin-top: 3px;
          }
          .ls-meta-bottom {
            margin-top: auto;
            padding-top: 1.5mm;
            display: flex;
            flex-direction: column;
            gap: 0.5mm;
            font-size: ${g(9)};
            line-height: 1.25;
          }
          .meta-system-name {
            font-size: ${g(9)};
            color: #000000;
            font-weight: 700;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            max-width: 39mm;
          }
          .meta-payment-row {
            font-size: ${g(9.5)};
            color: #000000;
            font-weight: 800;
            letter-spacing: 0.3px;
          }
          .meta-special-area {
            display: inline-block;
            width: fit-content;
            margin-top: 0.7mm;
            padding: 0.4mm 1.3mm;
            font-size: ${g(7.6)};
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
            font-size: ${g(10.5)};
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
            font-size: ${g(8.5)};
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
            font-size: ${g(9)};
            line-height: 1.25;
          }
          .port-meta-bottom .meta-system-name {
            max-width: 64mm;
          }
          .receiver-name {
            font-size: ${g(13.5)};
            font-weight: 700;
            line-height: 1.25;
            margin-bottom: 3px;
          }
          .receiver-name.name-long {
            font-size: ${g(11.5)};
          }
          .receiver-addr {
            font-size: ${g(11)};
            line-height: 1.38;
            font-weight: 600;
          }
          .receiver-addr.addr-long {
            font-size: ${g(9.8)};
            line-height: 1.34;
          }
          .receiver-addr.addr-xlong {
            font-size: ${g(8.8)};
            line-height: 1.3;
          }
          .receiver-zip {
            margin-top: 3px;
            font-size: ${g(14)};
            font-weight: 800;
            letter-spacing: 2px;
            line-height: 1.15;
          }
          .receiver-phone {
            font-size: ${g(11)};
            font-weight: 700;
            margin-top: 3px;
            line-height: 1.25;
          }
          .card-footer {
            text-align: center;
            font-size: ${g(9)};
            font-weight: 600;
            margin-top: auto;
            padding-top: 0;
            padding-bottom: 0.5mm;
          }
        </style>
      </head>
      <body>
        ${St}
      </body>
    </html>
  `),$e.close(),D&&clearTimeout(D),D=setTimeout(async()=>{try{if(Z||!d.isConnected||!d.contentWindow)return;const S=$e.getElementById("label-font-link");if(S&&!S.sheet&&await Promise.race([new Promise(T=>{S.addEventListener("load",T,{once:!0}),S.addEventListener("error",T,{once:!0})}),new Promise(T=>setTimeout(T,800))]),Z||!d.isConnected||!d.contentWindow)return;d.contentWindow.document?.fonts&&await Promise.race([d.contentWindow.document.fonts.ready,new Promise(T=>setTimeout(T,800))])}catch{}if(Z||!d.isConnected||!d.contentWindow||(d.contentWindow.focus(),d.contentWindow.print(),!(await _.fire({title:"ได้รับฉลากครบแล้วหรือไม่",text:`ยืนยันเมื่อพิมพ์สำเร็จครบ ${le.length} ใบเท่านั้น`,showCancelButton:!0,confirmButtonText:"ครบแล้ว บันทึกว่าพิมพ์แล้ว",cancelButtonText:"ยังไม่บันทึก"})).isConfirmed||Z))return;const oe=(await Promise.allSettled(le.map(async(S,T)=>{const N=p.customers.find(re=>re.id===S.id);return!N?.id||!J(N)||Ee[T]!==we(N)?!1:(await Tt(_e(xe,`delivery_customers/${N.id}`),re=>Ht(re,S,Date.now()))).committed}))).filter(S=>S.status!=="fulfilled"||!S.value).length;oe&&_.fire({icon:"warning",title:`ยังไม่ได้บันทึก ${oe} ใบ`,text:"กรุณาตรวจสอบที่อยู่และสถานะล่าสุด"}),D=null},150)}let Z=!1;Bt(()=>{Z=!0,D&&(clearTimeout(D),D=null);const t=document.getElementById("manowzab-label-print-frame");t&&t.remove(),typeof _<"u"&&_.isVisible()&&_.close()});function xt(){if(x.value.length===0){_.fire({icon:"warning",title:"ไม่มีรายการที่เลือก",text:"กรุณาเลือกรายการลูกค้าที่ต้องการส่งออกก่อนครับ"});return}const t=f=>`"${String(f??"").replace(/"/g,'""')}"`,e=[["ลำดับ","ชื่อผู้รับ (พิมพ์บนกล่อง)","ชื่อในระบบ (CF)","รูปแบบการส่ง","เบอร์โทร","ที่อยู่","รหัสไปรษณีย์","จำนวนสินค้า","รอบส่ง","โน้ต","ผู้ส่ง","เบอร์ผู้ส่ง","ที่อยู่ผู้ส่ง","พื้นที่พิเศษ"]];x.value.forEach((f,Ce)=>{const ke=ne(f)||"",Ne=se(f)||"",g=J(f)||"",le=j(f)||"",we=ie(f),Ee=P(f)?H(f):"";e.push([Ce+1,t(ke),t(f.name||""),t(we),t(Ne),t(g),t(le),f.itemCount||0,t(f.deliveryDate||""),t(f.note||""),t(m.value.name||""),t(m.value.phone||""),t(m.value.address||""),t(Ee)])});const n="\uFEFF"+e.map(f=>f.join(",")).join(`
`),a=new Blob([n],{type:"text/csv;charset=utf-8;"}),l=URL.createObjectURL(a),i=document.createElement("a"),d=new Date,r=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;i.setAttribute("href",l),i.setAttribute("download",`รายการที่อยู่จัดส่ง_130x76_${r}.csv`),document.body.appendChild(i),i.click(),document.body.removeChild(i),setTimeout(()=>URL.revokeObjectURL(l),1e3),_.fire({icon:"success",title:"ส่งออกไฟล์สำเร็จ!",html:`
      <div style="text-align: left; font-size: 0.9em; line-height: 1.6;">
        ดาวน์โหลดไฟล์ <b>.csv</b> เรียบร้อยแล้ว<br>
        สามารถนำไฟล์นี้ไปกดเปิดในแอปเครื่องพิมพ์ (ปุ่ม <b>Excel</b>) เพื่อพิมพ์สติ๊กเกอร์รวดเดียวได้เลยครับ!
      </div>
    `,confirmButtonColor:"#3b82f6"})}return(t,e)=>(c(),u("div",{class:"slm-overlay",onClick:e[25]||(e[25]=C(n=>t.$emit("close"),["self"]))},[s("div",Yt,[s("div",Jt,[s("div",Zt,[e[26]||(e[26]=s("span",null,"🏷️ ใบปะหน้าพัสดุ 130x76 mm (แนวนอน)",-1)),s("span",Gt,o(x.value.length)+" รายการ",1)]),s("button",{class:"slm-close-btn",onClick:e[0]||(e[0]=n=>t.$emit("close")),title:"ปิด"},[...e[27]||(e[27]=[s("i",{class:"fa-solid fa-xmark"},null,-1)])])]),s("div",Qt,[s("div",Xt,[s("button",{class:$(["slm-filter-btn",{active:z.value==="unprinted"}]),onClick:e[1]||(e[1]=n=>Y("unprinted"))}," ⏳ ยังไม่พิมพ์ ("+o(gt.value)+") ",3),s("button",{class:$(["slm-filter-btn",{active:z.value==="today"}]),onClick:e[2]||(e[2]=n=>Y("today"))}," 🚨 ส่งวันนี้ ("+o(Je.value)+") ",3),s("button",{class:$(["slm-filter-btn",{active:z.value==="pack-tonight"}]),onClick:e[3]||(e[3]=n=>Y("pack-tonight"))}," 📦 แพ็คคืนนี้ ("+o(Ze.value)+") ",3),s("button",{class:$(["slm-filter-btn",{active:z.value==="all-requested"}]),onClick:e[4]||(e[4]=n=>Y("all-requested"))}," 🌐 ทั้งหมดที่รอส่ง ("+o(ht.value)+") ",3)]),s("div",en,[s("div",tn,[s("div",nn,[e[28]||(e[28]=s("i",{class:"fa-solid fa-magnifying-glass slm-search-icon"},null,-1)),E(s("input",{type:"text","onUpdate:modelValue":e[5]||(e[5]=n=>R.value=n),class:"slm-search-input",placeholder:"🔍 ค้นหาชื่อลูกค้า / ผู้รับ (เช่น หนิง, ปิยะวาท)..."},null,512),[[de,R.value]]),R.value?(c(),u("button",{key:0,class:"slm-clear-search",onClick:e[6]||(e[6]=n=>R.value="")},"✕")):h("",!0)]),s("div",sn,[s("button",{class:"slm-mini-btn",onClick:e[7]||(e[7]=n=>k.value=L.value.map(a=>a.id))},[...e[29]||(e[29]=[s("i",{class:"fa-solid fa-check-double"},null,-1),b(" เลือกทั้งหมด ",-1)])]),s("button",{class:"slm-mini-btn",onClick:e[8]||(e[8]=n=>k.value=[])},[...e[30]||(e[30]=[s("i",{class:"fa-solid fa-xmark"},null,-1),b(" ยกเลิกทั้งหมด ",-1)])]),s("button",{class:"slm-mini-btn highlight",onClick:e[9]||(e[9]=n=>k.value=L.value.filter(a=>!a.labelPrinted).map(a=>a.id))},[...e[31]||(e[31]=[s("i",{class:"fa-solid fa-filter"},null,-1),b(" เฉพาะที่ยังไม่พิมพ์ ",-1)])])])]),s("div",an,[(c(!0),u(ce,null,Me(L.value,n=>(c(),u("div",{key:n.id,class:$(["slm-cust-chip",{selected:k.value.includes(n.id),printed:n.labelPrinted,"no-address":!J(n)}]),onClick:a=>wt(n.id),title:`คลิกเพื่อ ${k.value.includes(n.id)?"ยกเลิก":"เลือก"} ${n.name}`},[s("span",on,[s("i",{class:$(["fa-solid",k.value.includes(n.id)?"fa-square-check":"fa-square"])},null,2)]),s("span",rn,o(n.name),1),n.itemCount?(c(),u("span",dn,"("+o(n.itemCount)+" ชิ้น)",1)):h("",!0),fe(n)>1?(c(),u("span",{key:1,class:"chip-multi-addr-tag",onClick:C(a=>K.value=n,["stop"]),title:`ลูกค้ารายนี้มี ${fe(n)} ที่อยู่ (เลือก: ${be(n)||"ที่อยู่นี้"}) — คลิกเพื่อเปลี่ยนที่อยู่จัดส่ง`},[e[32]||(e[32]=s("i",{class:"fa-solid fa-layer-group"},null,-1)),s("span",null,o(fe(n))+" ที่อยู่",1),be(n)?(c(),u("span",un,": "+o(be(n)),1)):h("",!0)],8,cn)):h("",!0),s("span",{class:$(["chip-payment-tag",ae(n)==="cod"?"is-cod":ae(n)==="transfer"?"is-transfer":"is-unspecified"]),onClick:C(a=>Pe(n),["stop"]),title:`รูปแบบจัดส่ง: ${ie(n)} (คลิกเพื่อสลับระหว่าง โอน / COD)`},[ae(n)==="cod"?(c(),u(ce,{key:0},[b("💵 COD")],64)):ae(n)==="transfer"?(c(),u(ce,{key:1},[b("💳 โอน")],64)):(c(),u(ce,{key:2},[b("❓ ยังไม่ระบุ")],64))],10,pn),s("span",{class:$(["chip-status-tag",n.labelPrinted?"is-printed":"is-unprinted"]),onClick:C(a=>$t(n),["stop"]),title:n.labelPrinted?"พิมพ์แล้ว (คลิกเพื่อเปลี่ยนเป็นยังไม่พิมพ์)":"ยังไม่พิมพ์ (คลิกเพื่อเปลี่ยนเป็นพิมพ์แล้ว)"},[s("i",{class:$(n.labelPrinted?"fa-solid fa-circle-check":"fa-solid fa-print")},null,2),b(" "+o(n.labelPrinted?"พิมพ์แล้ว":"ยังไม่พิมพ์"),1)],10,fn),J(n)?P(n)?(c(),u("span",{key:3,class:$(["chip-special-tag",{"has-custom-fee":U(n)!==null}]),onClick:C(a=>ze(n),["stop"]),title:`${Ie(n)} — คลิกเพื่อระบุค่าจัดส่งของคนนี้`}," 🏝️ พื้นที่พิเศษ "+o(pe(n))+"฿ ",11,vn)):B(n).needsReview?(c(),u("span",{key:4,class:"chip-review-tag",title:B(n).reason}," ⚠️ เช็กตำบล ",8,gn)):h("",!0):(c(),u("span",mn," ⚠️ รอที่อยู่ "))],10,ln))),128)),L.value.length===0?(c(),u("div",hn," ไม่พบรายชื่อในหมวดนี้ ")):h("",!0)])]),s("div",bn,[s("div",yn,[e[33]||(e[33]=s("label",null,[s("i",{class:"fa-solid fa-rotate"}),b(" ทิศทาง:")],-1)),s("div",Cn,[s("button",{class:$(["slm-orient-btn",{active:O.value==="landscape"}]),onClick:e[10]||(e[10]=n=>O.value="landscape")}," 🔄 แนวนอน (130x76mm) ",2),s("button",{class:$(["slm-orient-btn",{active:O.value==="portrait"}]),onClick:e[11]||(e[11]=n=>O.value="portrait")}," ↕️ แนวตั้ง (76x130mm) ",2)])]),s("div",kn,[e[35]||(e[35]=s("label",null,[s("i",{class:"fa-solid fa-scroll"}),b(" ขนาดฉลาก:")],-1)),E(s("select",{"onUpdate:modelValue":e[12]||(e[12]=n=>G.value=n),class:"slm-select"},[...e[34]||(e[34]=[s("option",{value:"thermal-76x130"},"สติ๊กเกอร์ 76 x 130 mm (มาตรฐานของคุณ)",-1),s("option",{value:"thermal-100x150"},'สติ๊กเกอร์ 100 x 150 mm (4x6")',-1),s("option",{value:"thermal-80x100"},"สติ๊กเกอร์ 80 x 100 mm",-1),s("option",{value:"a4-grid"},"กระดาษ A4 (สติ๊กเกอร์ 2 คอลัมน์)",-1)])],512),[[dt,G.value]])]),s("div",wn,[e[37]||(e[37]=s("label",null,[s("i",{class:"fa-solid fa-text-height"}),b(" ขนาดตัวหนังสือ:")],-1)),E(s("select",{"onUpdate:modelValue":e[13]||(e[13]=n=>Q.value=n),class:"slm-select",onChange:vt},[...e[36]||(e[36]=[s("option",{value:"preview"},"พอดีตามพรีวิว (แนะนำ)",-1),s("option",{value:"compact"},"กะทัดรัด (ย่อ -10%)",-1),s("option",{value:"large"},"ตัวใหญ่ (+20%)",-1)])],544),[[dt,Q.value]])]),s("div",$n,[s("label",{class:"slm-tourism-toggle",title:`ตรวจรวมพื้นที่ท่องเที่ยวพิเศษของ Flash Express (${V.value.counts.tourism} ตำบล เช่น ภูเก็ต สมุย กระบี่ พัทยา เกาะช้าง — มีค่าส่งเพิ่ม +30฿ ขึ้นไป)`},[E(s("input",{type:"checkbox","onUpdate:modelValue":e[14]||(e[14]=n=>X.value=n),onChange:ft},null,544),[[zt,X.value]]),s("span",null,"รวมท่องเที่ยวพิเศษ ("+o(V.value.counts.tourism)+")",1)],8,_n),s("button",{type:"button",class:$(["slm-sync-flash-btn",{syncing:q.value}]),disabled:q.value,onClick:mt,title:pt.value},[s("i",{class:$(["fa-solid fa-rotate",{"slm-spin":q.value}])},null,2),s("span",null,o(q.value?"กำลังอัปเดต...":`อัปเดตพื้นที่ Flash (${ut.value})`),1)],10,xn),s("button",{class:"slm-export-excel-btn",onClick:xt,title:"ส่งออกไฟล์เพื่อนำเข้าไปเปิดในแอปเครื่องพิมพ์"},[...e[38]||(e[38]=[s("i",{class:"fa-solid fa-file-excel"},null,-1),b(" ส่งออก Excel เข้าแอปปริ้นเตอร์ ",-1)])]),s("button",{class:"slm-toggle-sender-btn",onClick:e[15]||(e[15]=n=>me.value=!me.value)},[e[39]||(e[39]=s("i",{class:"fa-solid fa-store"},null,-1)),b(" "+o(me.value?"ซ่อนข้อมูลร้าน":"แก้ไขข้อมูลร้านผู้ส่ง"),1)])])]),me.value?(c(),u("div",Sn,[e[40]||(e[40]=s("div",{class:"slm-sender-title"},"🏠 ข้อมูลผู้ส่งและข้อความขอบคุณ (บันทึกจำไว้ในเครื่องอัตโนมัติ)",-1)),s("div",An,[E(s("input",{type:"text","onUpdate:modelValue":e[16]||(e[16]=n=>m.value.name=n),class:"slm-input",placeholder:"ชื่อร้าน (เช่น มะนาวแซ่บ)"},null,512),[[de,m.value.name]]),E(s("input",{type:"text","onUpdate:modelValue":e[17]||(e[17]=n=>m.value.phone=n),class:"slm-input",placeholder:"เบอร์โทรผู้ส่ง"},null,512),[[de,m.value.phone]]),E(s("input",{type:"text","onUpdate:modelValue":e[18]||(e[18]=n=>m.value.address=n),class:"slm-input slm-col-span",placeholder:"ที่อยู่ผู้ส่ง (บ้านเลขที่ ตำบล อำเภอ จังหวัด รหัสไปรษณีย์)"},null,512),[[de,m.value.address]]),E(s("input",{type:"text","onUpdate:modelValue":e[19]||(e[19]=n=>m.value.thankYouText=n),class:"slm-input slm-col-span",placeholder:"ข้อความขอบคุณท้ายใบปะหน้า (เช่น 🙏 ขอบคุณที่อุดหนุนนะคะ ❤️)"},null,512),[[de,m.value.thankYouText]]),E(s("input",{type:"text","onUpdate:modelValue":e[20]||(e[20]=n=>ve.value=n),class:"slm-input slm-col-span",placeholder:`ข้อความพื้นที่พิเศษมุมล่างซ้าย (ค่าเริ่มต้น: ${je(qe)})`},null,8,Bn),[[de,ve.value]])])])):h("",!0),s("div",In,[s("div",zn,[s("label",Ln,[s("input",{type:"checkbox",checked:Ct.value,onChange:e[21]||(e[21]=n=>kt(n.target.checked))},null,40,Tn),s("span",null,"เลือก "+o(k.value.length)+" จาก "+o(L.value.length)+" คน",1)]),x.value.length>0?(c(),u("span",Fn,[s("span",Dn,[e[41]||(e[41]=s("i",{class:"fa-solid fa-circle-check"},null,-1)),b(" มีที่อยู่ "+o(Ge.value),1)]),Qe.value>0?(c(),u("span",Pn,[e[42]||(e[42]=s("i",{class:"fa-solid fa-circle-exclamation"},null,-1)),b(" รอที่อยู่ "+o(Qe.value),1)])):h("",!0),Le.value>0?(c(),u("span",{key:1,class:"cnt-item special",title:`พบ ${Le.value} ใบปะหน้าที่อยู่ในพื้นที่พิเศษ Flash Express (จะพิมพ์ ${W.value} ที่มุมล่างซ้าย)`},[e[43]||(e[43]=s("i",{class:"fa-solid fa-triangle-exclamation"},null,-1)),b(" พื้นที่พิเศษ "+o(Le.value),1)],8,Nn)):h("",!0),Te.value>0?(c(),u("span",{key:2,class:"cnt-item review",title:`มี ${Te.value} รายการที่รหัสไปรษณีย์มีบางตำบลเป็นพื้นที่พิเศษ แต่ที่อยู่ยังไม่ระบุตำบล`},[e[44]||(e[44]=s("i",{class:"fa-solid fa-magnifying-glass-location"},null,-1)),b(" เช็กตำบล "+o(Te.value),1)],8,En)):h("",!0)])):h("",!0)]),s("div",On,[s("button",{class:"btn btn-primary slm-print-btn",onClick:_t,disabled:x.value.length===0},[e[45]||(e[45]=s("i",{class:"fa-solid fa-print"},null,-1)),b(" สั่งพิมพ์ใบปะหน้า ("+o(x.value.length)+" ใบ) ",1)],8,Rn)])])]),s("div",{class:$(["slm-preview-area",["paper-"+G.value,"mode-"+O.value]])},[x.value.length===0?(c(),u("div",Un,[...e[46]||(e[46]=[s("i",{class:"fa-solid fa-box-open slm-empty-icon"},null,-1),s("div",null,"ไม่มีรายการที่เลือกพิมพ์ (กรุณาคลิกเลือกรายชื่อลูกค้าด้านบน)",-1)])])):h("",!0),(c(!0),u(ce,null,Me(x.value,n=>(c(),u("div",{key:n.id,class:$(["shipping-label-card",["label-"+G.value,O.value==="landscape"?"layout-landscape":"layout-portrait","font-scale-"+Q.value]])},[fe(n)>1?(c(),u("div",{key:0,class:"label-multi-addr-banner no-print",onClick:a=>K.value=n,title:"คลิกเพื่อสลับหรือเลือกที่อยู่จัดส่ง"},[s("div",jn,[e[49]||(e[49]=s("i",{class:"fa-solid fa-layer-group"},null,-1)),s("span",null,[e[47]||(e[47]=b("มี ",-1)),s("b",null,o(fe(n))+" ที่อยู่",1),e[48]||(e[48]=b(" • กำลังเลือกส่งที่: ",-1)),s("b",Kn,o(be(n)||"ที่อยู่นี้"),1)])]),s("button",{class:"banner-switch-btn",type:"button",onClick:C(a=>K.value=n,["stop"])},[...e[50]||(e[50]=[s("i",{class:"fa-solid fa-arrow-right-arrow-left"},null,-1),b(" สลับ/เลือกที่อยู่ ",-1)])],8,qn)],8,Mn)):h("",!0),P(n)?(c(),u("div",{key:1,class:"label-special-fee-banner no-print",onClick:e[23]||(e[23]=C(()=>{},["stop"]))},[s("div",Vn,[s("div",Wn,[e[51]||(e[51]=s("i",{class:"fa-solid fa-triangle-exclamation"},null,-1)),s("span",null,o(yt(n)),1),U(n)!==null?(c(),u("span",Hn," กำหนดเอง ")):h("",!0)]),s("button",{class:"lsf-hide-btn",type:"button",onClick:C(a=>tt(n),["stop"]),title:"ซ่อนป้ายพื้นที่พิเศษเฉพาะใบนี้"}," ซ่อนป้ายนี้ ",8,Yn)]),s("div",Jn,[e[53]||(e[53]=s("span",{class:"lsf-label"},"ค่าส่งใบนี้:",-1)),s("div",Zn,[(c(!0),u(ce,null,Me(je(Dt),a=>(c(),u("button",{key:a,type:"button",class:$(["lsf-preset-btn",{active:pe(n)===a}]),onClick:C(l=>he(n,a),["stop"]),title:`ตั้งค่าส่งพื้นที่พิเศษของ ${n.name} เป็น ${a} บาท`},o(a)+"฿ ",11,Gn))),128))]),s("label",Qn,[s("input",{type:"number",inputmode:"numeric",min:"1",max:"9999",step:"5",class:"lsf-fee-input",value:pe(n),onChange:a=>et(n,a),onKeydown:Lt(C(a=>et(n,a),["prevent"]),["enter"]),onClick:e[22]||(e[22]=C(()=>{},["stop"]))},null,40,Xn),e[52]||(e[52]=s("span",{class:"lsf-unit"},"฿",-1))]),U(n)!==null?(c(),u("button",{key:0,type:"button",class:"lsf-reset-btn",onClick:C(a=>he(n,null),["stop"]),title:`รีเซ็ตกลับเป็นค่าเริ่มต้น (${je(Ve)(W.value)}฿)`}," ↺ ค่าเริ่มต้น ",8,es)):h("",!0)])])):B(n).needsReview||Be(n)?(c(),u("div",ts,[s("div",ns,[e[54]||(e[54]=s("i",{class:"fa-solid fa-magnifying-glass-location"},null,-1)),B(n).needsReview&&!Be(n)?(c(),u("span",ss,o(B(n).reason),1)):(c(),u("span",as," ซ่อนป้ายพื้นที่พิเศษชั่วคราวสำหรับใบนี้ ("+o(B(n).reason)+") ",1))]),s("button",{class:"banner-special-btn",type:"button",onClick:C(a=>tt(n),["stop"])}," ใส่ป้ายพื้นที่พิเศษ ",8,is)])):h("",!0),O.value==="landscape"?(c(),u("div",ls,[s("div",os,[s("div",rs,[s("div",ds,o(m.value.name||"มะนาวแซ่บ"),1),s("div",cs,o(m.value.address||"191 หมู่3 ต.ขามใหญ่ อ.เมือง จ.อุบลราชธานี 34000"),1),s("div",us,"โทร. "+o(m.value.phone||"095-155-5706"),1)]),s("div",ps,[s("div",{class:"ls-meta-text system-name",title:`ชื่อลูกค้าในระบบ: ${n.name}`},[s("span",null,o(De(n)),1),s("span",{class:"ls-contact-tag",onClick:C(a=>st(n),["stop"]),title:"คลิกเพื่อสลับช่องทางติดต่อ (Line / LineOA / โทร)"}," ("+o(ye(n))+") ",9,ms)],8,fs),s("div",{class:"ls-meta-text payment-text",onClick:C(a=>Pe(n),["stop"]),title:"คลิกเพื่อสลับ โอน / COD"},o(ie(n)),9,vs),P(n)?(c(),u("div",{key:0,class:"ls-special-area-tag",onClick:C(a=>ze(n),["stop"]),title:`${Ie(n)} (คลิกเพื่อระบุค่าจัดส่งพื้นที่พิเศษของคนนี้)`},o(H(n)),9,gs)):h("",!0)])]),s("div",hs,[e[55]||(e[55]=s("div",{class:"ls-item-count-note"},[s("span",null,"สินค้า"),s("span",{class:"item-count-blank"}),s("span",null,"ชิ้น")],-1)),s("div",bs,[s("div",ys,o(ne(n)),1),s("div",Cs,o(Fe(n)||"⚠️ ยังไม่มีที่อยู่จัดส่ง (กรุณานำเข้าจาก Note หรือพิมพ์เพิ่ม)"),1),j(n)?(c(),u("div",ks,[s("span",ws,o(j(n)),1)])):h("",!0),s("div",$s," โทร "+o(se(n)||"-"),1)])])])):(c(),u("div",_s,[s("div",xs,[s("div",Ss,[s("div",As,o(m.value.name||"มะนาวแซ่บ"),1),s("div",Bs,o(m.value.address||"191 หมู่3 ต.ขามใหญ่ อ.เมือง จ.อุบลราชธานี 34000"),1),s("div",Is,"โทร. "+o(m.value.phone||"095-155-5706"),1)])]),s("div",zs,[e[56]||(e[56]=s("div",{class:"ls-item-count-note portrait-item-count"},[s("span",null,"สินค้า"),s("span",{class:"item-count-blank"}),s("span",null,"ชิ้น")],-1)),s("div",Ls,[s("div",Ts,o(ne(n)),1),s("div",Fs,o(Fe(n)||"⚠️ ยังไม่มีที่อยู่จัดส่ง (กรุณานำเข้าจาก Note หรือพิมพ์เพิ่ม)"),1),j(n)?(c(),u("div",Ds,[s("span",Ps,o(j(n)),1)])):h("",!0),s("div",Ns," โทร "+o(se(n)||"-"),1)])]),s("div",Es,[s("div",{class:"ls-meta-text system-name",title:`ชื่อลูกค้าในระบบ: ${n.name}`},[s("span",null,o(De(n)),1),s("span",{class:"ls-contact-tag",onClick:C(a=>st(n),["stop"]),title:"คลิกเพื่อสลับช่องทางติดต่อ (Line / LineOA / โทร)"}," ("+o(ye(n))+") ",9,Rs)],8,Os),s("div",{class:"ls-meta-text payment-text",onClick:C(a=>Pe(n),["stop"]),title:"คลิกเพื่อสลับ โอน / COD"},o(ie(n)),9,Us),P(n)?(c(),u("div",{key:0,class:"ls-special-area-tag",onClick:C(a=>ze(n),["stop"]),title:`${Ie(n)} (คลิกเพื่อระบุค่าจัดส่งพื้นที่พิเศษของคนนี้)`},o(H(n)),9,Ms)):h("",!0)])])),s("div",js,o(m.value.thankYouText||"🙏 ขอบคุณที่อุดหนุนนะคะ ❤️"),1)],2))),128))],2)]),Ye.value?(c(),It(Wt,{key:0,customer:Ye.value,addressBook:y.addressBook,onClose:e[24]||(e[24]=n=>K.value=null)},null,8,["customer","addressBook"])):h("",!0)]))}},Xs=Ft(Ks,[["__scopeId","data-v-c48f2946"]]);export{Xs as default};
