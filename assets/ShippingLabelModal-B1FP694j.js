import{r as x,p as Pe,a as _t,c as C,o as xt,f as u,e as c,h as s,d as St,g,t as o,k as w,w as T,v as ne,i as b,F as se,j as Ee,l as y,D as ot,M as At,u as Ne,s as zt}from"./vendor-vue-D3ZJo7D7.js";import{u as ye,r as ke}from"./vendor-firebase-BGywcYca.js";import{_ as Bt,d as Ce}from"./swalConfig-Dqob0_vK.js";import{b0 as Oe,b2 as It,b1 as Re,al as ae,ar as Lt,aj as A,aK as Tt,aB as rt,aJ as Ft,b6 as Dt,ax as Pt,b7 as Et,aw as Nt}from"./customer-BzRfgE_q.js";import{g as Ot,s as Rt,p as Ut,a as jt}from"./specialShippingFeePrompt-Balz5QnF.js";import Mt from"./CustomerAddressModal-nr1G5DX6.js";import{S as $}from"./vendor-sweetalert-DE6NlnlT.js";const qt={class:"slm-modal"},Vt={class:"slm-header no-print"},Wt={class:"slm-title"},Ht={class:"slm-count-badge"},Kt={class:"slm-controls no-print"},Yt={class:"slm-filter-group"},Zt={class:"slm-customer-selector"},Gt={class:"slm-selector-header"},Jt={class:"slm-search-box"},Qt={class:"slm-quick-select-btns"},Xt={class:"slm-chips-scroll"},en=["onClick","title"],tn={class:"chip-checkbox"},nn={class:"chip-name"},sn={key:0,class:"chip-items"},an=["onClick","title"],ln={key:0,class:"chip-active-lbl"},on=["onClick","title"],rn=["onClick","title"],dn={key:2,class:"chip-warn-tag",title:"ยังไม่มีที่อยู่"},cn=["onClick","title"],un=["title"],pn={key:0,class:"slm-no-chips"},fn={class:"slm-options-row"},vn={class:"slm-select-wrap"},mn={class:"slm-orient-tabs"},hn={class:"slm-select-wrap"},gn={class:"slm-select-wrap"},bn={style:{display:"flex",gap:"8px","flex-wrap":"wrap","align-items":"center"}},yn=["title"],kn=["disabled","title"],Cn={key:0,class:"slm-sender-box"},wn={class:"slm-sender-grid"},$n=["placeholder"],_n={class:"slm-select-bar"},xn={style:{display:"flex","align-items":"center",gap:"12px","flex-wrap":"wrap"}},Sn={class:"slm-check-all"},An=["checked"],zn={key:0,class:"slm-addr-counter"},Bn={class:"cnt-item has"},In={key:0,class:"cnt-item missing"},Ln=["title"],Tn=["title"],Fn={style:{display:"flex",gap:"8px"}},Dn=["disabled"],Pn={key:0,class:"slm-empty-state no-print"},En=["onClick"],Nn={class:"banner-text"},On={class:"highlight-label"},Rn=["onClick"],Un={class:"lsf-header"},jn={class:"lsf-zone-title"},Mn={key:0,class:"lsf-custom-pill"},qn=["onClick"],Vn={class:"lsf-controls"},Wn={class:"lsf-presets"},Hn=["onClick","title"],Kn={class:"lsf-input-wrap",title:"พิมพ์ค่าจัดส่งพื้นที่พิเศษของคนนี้แล้วกด Enter"},Yn=["value","onChange","onKeydown"],Zn=["onClick","title"],Gn={key:2,class:"label-special-review-banner no-print"},Jn={class:"banner-text"},Qn={key:0},Xn={key:1},es=["onClick"],ts={key:3,class:"label-main-grid"},ns={class:"ls-sender-col"},ss={class:"ls-sender-info"},as={class:"ls-sender-name"},is={class:"ls-sender-addr",style:{"white-space":"pre-line"}},ls={class:"ls-sender-phone"},os={class:"ls-bottom-left"},rs=["title"],ds=["onClick"],cs=["onClick"],us=["onClick","title"],ps={class:"ls-receiver-col"},fs={class:"ls-receiver-info"},vs={class:"ls-receiver-name"},ms={class:"ls-receiver-addr"},hs={key:0,class:"ls-receiver-zip"},gs={class:"zip-big"},bs={class:"ls-receiver-phone"},ys={key:4,class:"label-portrait-body"},ks={class:"label-sender-block"},Cs={class:"sender-body"},ws={class:"sender-name-line"},$s={class:"sender-addr-line",style:{"white-space":"pre-line"}},_s={class:"sender-phone-line"},xs={class:"label-receiver-block"},Ss={class:"receiver-body"},As={class:"receiver-name"},zs={class:"receiver-address"},Bs={key:0,class:"receiver-zipcode"},Is={class:"zip-num"},Ls={class:"receiver-phone"},Ts={class:"portrait-meta-bottom"},Fs=["title"],Ds=["onClick"],Ps=["onClick"],Es=["onClick","title"],Ns={class:"label-thankyou-footer"},Os={__name:"ShippingLabelModal",props:{customers:{type:Array,default:()=>[]},addressBook:{type:Object,default:()=>({})},initialSelectedId:{type:String,default:null}},emits:["close"],setup(Ue){let N=null;const p=Ue,z=x("unprinted"),F=x("landscape"),H=x("thermal-76x130"),K=x(localStorage.getItem("manowzab_label_font_scale")||"preview"),ce=x(!1),k=x([]),D=x(""),O=x(null),we=x(Ot()),R=x(!1),Y=x(localStorage.getItem("manowzab_flash_include_tourism")!=="false"),ue=x(localStorage.getItem("manowzab_special_area_label")||Oe),$e=x({}),U=C(()=>Pt(we.value)),dt=C(()=>{const t=U.value.counts;return Y.value?t.total:t.upcountry}),j=C(()=>String(ue.value||"").trim()||Oe),ct=C(()=>{const t=we.value,e=U.value.counts,n=Et(t),a=t?.lastDiff&&(t.lastDiff.addedCount>0||t.lastDiff.removedCount>0)?` • ล่าสุดเปลี่ยน +${t.lastDiff.addedCount}/-${t.lastDiff.removedCount}`:"";return`ข้อมูลทางการ Flash Express: พื้นที่ห่างไกล ${e.upcountry} ตำบล (${e.upcountryZips} รหัส) + ท่องเที่ยวพิเศษ ${e.tourism} ตำบล (${e.tourismZips} รหัส) • ตรวจล่าสุด ${n}${a} — อัปเดตอัตโนมัติทุก 24 ชม. (คลิกเพื่อตรวจตอนนี้)`});Pe(ue,t=>{localStorage.setItem("manowzab_special_area_label",String(t||"").trim())});function ut(){localStorage.setItem("manowzab_flash_include_tourism",Y.value?"true":"false")}async function je({force:t=!1}={}){if(!R.value){R.value=!0;try{const e=await Rt({force:t});if(ee)return;if(e?.dataset&&(we.value=e.dataset),e?.changed&&e?.diff)$.fire({icon:"info",title:`อัปเดตพื้นที่พิเศษ Flash Express (+${e.diff.addedCount} เพิ่ม, -${e.diff.removedCount} ลบ)`,toast:!0,position:"top-end",timer:3500,showConfirmButton:!1});else if(t)if(e?.status==="fallback")$.fire({icon:"warning",title:"เชื่อมต่อ Flash Express ไม่ได้ชั่วคราว — ใช้ข้อมูลสำรองล่าสุดอยู่",toast:!0,position:"top-end",timer:2800,showConfirmButton:!1});else{const n=Y.value?U.value.counts.total:U.value.counts.upcountry;$.fire({icon:"success",title:`พื้นที่พิเศษ Flash Express เป็นปัจจุบันแล้ว (${n} ตำบล)`,toast:!0,position:"top-end",timer:2200,showConfirmButton:!1})}}catch(e){console.warn("[ShippingLabelModal] Flash special areas sync warning:",e)}finally{ee||(R.value=!1)}}}function pt(){je({force:!0})}function ft(){localStorage.setItem("manowzab_label_font_scale",K.value)}const Me=C(()=>O.value?p.customers.find(t=>t.id===O.value.id)||O.value:null),m=x({name:localStorage.getItem("manowzab_sender_name")||"มะนาวแซ่บ",phone:localStorage.getItem("manowzab_sender_phone")||"095-155-5706",address:localStorage.getItem("manowzab_sender_address")||"191 หมู่3 ต.ขามใหญ่ อ.เมือง จ.อุบลราชธานี 34000",thankYouText:localStorage.getItem("manowzab_sender_thankyou")||"🙏 ขอบคุณที่อุดหนุนนะคะ ❤️"});Pe(m,t=>{localStorage.setItem("manowzab_sender_name",t.name||""),localStorage.setItem("manowzab_sender_phone",t.phone||""),localStorage.setItem("manowzab_sender_address",t.address||""),localStorage.setItem("manowzab_sender_thankyou",t.thankYouText||"")},{deep:!0});function Z(t){if(!t)return 1/0;const e=new Date;e.setHours(0,0,0,0);const n=new Date(t);return n.setHours(0,0,0,0),Math.ceil((n-e)/(1e3*60*60*24))}const L=C(()=>[...p.customers.filter(e=>p.initialSelectedId&&e.id===p.initialSelectedId?!0:e&&e.status!=="done"&&e.deliveryDate&&typeof e.deliveryDate=="string"&&e.deliveryDate.trim()!=="")].sort((e,n)=>{const a=Z(e.deliveryDate),l=Z(n.deliveryDate);return a!==l?a-l:(e.deliveryDate||"").localeCompare(n.deliveryDate||"")})),vt=C(()=>L.value.filter(t=>!t.labelPrinted).length),qe=C(()=>L.value.filter(t=>Z(t.deliveryDate)===0).length),Ve=C(()=>L.value.filter(t=>Z(t.deliveryDate)===1).length),mt=C(()=>L.value.length),B=C(()=>{let t=L.value;if(z.value==="unprinted"?t=L.value.filter(e=>!e.labelPrinted):z.value==="today"?t=L.value.filter(e=>Z(e.deliveryDate)===0):z.value==="pack-tonight"&&(t=L.value.filter(e=>Z(e.deliveryDate)===1)),p.initialSelectedId){const e=L.value.find(n=>n.id===p.initialSelectedId);e&&!t.some(n=>n.id===p.initialSelectedId)&&(t=[e,...t])}if(D.value.trim()){const e=D.value.trim().toLowerCase();t=t.filter(n=>{const a=(n.name||"").toLowerCase(),l=(n.recipientName||"").toLowerCase(),i=(Q(n)||"").toLowerCase();return a.includes(e)||l.includes(e)||i.includes(e)})}return t}),_=C(()=>B.value.filter(t=>k.value.includes(t.id))),We=C(()=>_.value.filter(t=>!!Q(t)).length),He=C(()=>_.value.length-We.value),ht=C(()=>{const t=Object.create(null),e=U.value,n=Y.value;for(const a of L.value){if(!a?.id)continue;const l=q(a);t[a.id]=Nt(e,{address:l.address||"",postalCode:l.postalCode||""},{includeTourism:n})}return t});function S(t){return t?.id?ht.value[t.id]||{isSpecial:!1,needsReview:!1,reason:"",category:null,categoryLabel:""}:{isSpecial:!1,needsReview:!1,reason:"",category:null,categoryLabel:""}}function Ke(t){if(!t?.id)return"";const e=q(t);return`${t.id}::${(e.postalCode||"").trim()}::${(e.address||"").trim()}`}function pe(t){const e=Ke(t);return e?$e.value[e]:void 0}function _e(t){return pe(t)!==void 0}function P(t){if(!t?.id)return!1;const e=pe(t);return e!==void 0?!!e:!!S(t).isSpecial}function E(t){return Lt(t,p.addressBook)}function ie(t){return E(t)??Re(j.value)}function G(t){return Ft({template:j.value,feeBaht:E(t)})}function gt(t){const e=S(t);if(pe(t)===!0&&!e.isSpecial)return"เปิดป้ายพื้นที่พิเศษด้วยตนเอง";const n=Tt(e,{labelText:j.value,labelFeeBaht:E(t)??void 0});return n?.surchargeText?`${n.zoneTypeLabel} (Flash ${n.surchargeText})`:e.categoryLabel||"พื้นที่พิเศษ"}function xe(t){const e=S(t),n=E(t),a=n!==null?` • กำหนดค่าส่งเฉพาะคนนี้ ${n} บาท`:` • ค่าส่งเริ่มต้น ${ie(t)} บาท`;return pe(t)===!0&&!e.isSpecial?`เปิดป้าย ${G(t)} ด้วยตนเอง${a}`:`${e.reason||G(t)}${a}`}async function fe(t,e){if(!t?.id)return;const n=e===null||e==="",a=n?null:rt(e);if(!n&&a===null){$.fire({icon:"warning",title:"กรุณากรอกค่าจัดส่ง 1 - 9,999 บาท",toast:!0,position:"top-end",timer:2e3,showConfirmButton:!1});return}const l=await jt(t,a,p.addressBook);if(!l.ok){$.fire({icon:"error",title:"บันทึกค่าจัดส่งพื้นที่พิเศษไม่สำเร็จ",toast:!0,position:"top-end",timer:2200,showConfirmButton:!1});return}const i=Re(j.value);$.fire({icon:"success",title:l.fee!==null?`ตั้งค่าส่ง "${t.name}" เป็น ${l.fee}฿ แล้ว`:`รีเซ็ตค่าส่ง "${t.name}" เป็นค่าเริ่มต้น (${i}฿) แล้ว`,toast:!0,position:"top-end",timer:1800,showConfirmButton:!1})}function Ye(t,e){const n=String(e?.target?.value??"").trim();if(!n){fe(t,null);return}const a=rt(n);if(a===null){e?.target&&(e.target.value=String(ie(t))),$.fire({icon:"warning",title:"กรุณากรอกค่าจัดส่งเป็นตัวเลข 1 - 9,999 บาท",toast:!0,position:"top-end",timer:2e3,showConfirmButton:!1});return}a!==E(t)&&fe(t,a)}async function Se(t){t?.id&&await Ut({customer:t,addressBook:p.addressBook,specialInfo:S(t),templateLabel:j.value})}function Ze(t){const e=Ke(t);if(!e)return;const n=!P(t),a=!!S(t).isSpecial,l={...$e.value};n===a?delete l[e]:l[e]=n,$e.value=l}const Ae=C(()=>_.value.filter(t=>P(t)).length),ze=C(()=>_.value.filter(t=>S(t).needsReview&&!_e(t)).length),bt=C(()=>B.value.length>0&&k.value.length===B.value.length);Pe(()=>p.initialSelectedId,t=>{t?(z.value="all-requested",k.value=[t],D.value=""):(z.value="all-requested",k.value=B.value.map(e=>e.id))},{immediate:!0}),_t(()=>{p.initialSelectedId?(z.value="all-requested",k.value=[p.initialSelectedId],D.value=""):qe.value>0?M("today"):Ve.value>0?M("pack-tonight"):M("all-requested"),je({force:!1})});function M(t){z.value=t,k.value=B.value.map(e=>e.id)}function yt(t){t?k.value=B.value.map(e=>e.id):k.value=[]}function kt(t){const e=k.value.indexOf(t);e>-1?k.value.splice(e,1):k.value.push(t)}async function Ct(t){const e=!t.labelPrinted;try{await ye(ke(Ce,`delivery_customers/${t.id}`),{labelPrinted:e,labelPrintedAt:e?Date.now():null}),$.fire({icon:"success",title:e?`ทำเครื่องหมาย "${t.name}" พิมพ์แล้ว`:`ยกเลิกสถานะพิมพ์แล้วของ "${t.name}"`,toast:!0,position:"top-end",timer:1500,showConfirmButton:!1})}catch(n){console.error("Error updating printed status:",n)}}function J(t){if(!t)return[];const e=ae(t.name).replace(/[.#$[\]/]/g,"_"),n=t.addresses,a=p.addressBook&&p.addressBook[e]?.addresses,l=n||a;let i=[];if(Array.isArray(l)?i=l.filter(Boolean):l&&typeof l=="object"&&(i=Object.values(l).filter(Boolean)),i.length>0)return i;if(t.address&&t.address.trim()){const d=q(t);return d&&d.address?[d]:[]}return[]}function le(t){return J(t).length}function ve(t){if(!t)return"";const e=J(t);if(!e||e.length===0)return"";if(t.selectedAddressId){const n=e.find(a=>a.id===t.selectedAddressId);if(n)return n.label||(n.recipientName?`${n.recipientName}`:"")}if(t.address&&t.address.trim()){const n=t.address.trim(),a=e.find(l=>l.address&&l.address.trim()===n);if(a)return a.label||(a.recipientName?`${a.recipientName}`:"")}return e[0]?.label||""}function q(t){if(t.address)return{recipientName:t.recipientName||"",phone:t.phone||"",address:t.address||"",postalCode:t.postalCode||""};const e=ae(t.name).replace(/[.#$[\]/]/g,"_");return p.addressBook&&p.addressBook[e]?p.addressBook[e]:{recipientName:"",phone:"",address:"",postalCode:""}}function oe(t){if(t.recipientName&&t.recipientName.trim())return t.recipientName.trim();const e=q(t);return e&&e.recipientName&&e.recipientName.trim()?e.recipientName.trim():t.name}function re(t){return q(t).phone}function Q(t){return q(t).address}function V(t){const e=q(t);if(e.postalCode)return e.postalCode;const n=(e.address||"").match(/\b[1-9]\d{4}\b(?!\/|\d)/);return n?n[0]:""}function Be(t){return Dt({rawAddress:Q(t)||"",recipientName:oe(t),phone:re(t),postalCode:V(t)})}function Ie(t,e=15){const n=(t?.name||"-").trim();return n.length<=e?n:n.slice(0,e).trim()+"…"}function X(t){if(!t)return"";if(t.paymentType){const r=String(t.paymentType).trim().toLowerCase();if(r==="cod"||r==="ปลายทาง"||r==="เก็บเงินปลายทาง"||r==="เก็บปลายทาง")return"cod";if(r==="transfer"||r==="โอน"||r==="โอนเงิน")return"transfer"}const e=ae(t.name).replace(/[.#$[\]/]/g,"_"),n=p.addressBook&&e?p.addressBook[e]:null;if(n&&n.paymentType){const r=String(n.paymentType).trim().toLowerCase();if(r==="cod"||r==="ปลายทาง"||r==="เก็บเงินปลายทาง"||r==="เก็บปลายทาง")return"cod";if(r==="transfer"||r==="โอน"||r==="โอนเงิน")return"transfer"}const a=J(t),l=t.selectedAddressId?a.find(r=>r.id===t.selectedAddressId):a[0];if(l&&l.paymentType){const r=String(l.paymentType).trim().toLowerCase();if(r==="cod"||r==="ปลายทาง"||r==="เก็บเงินปลายทาง"||r==="เก็บปลายทาง")return"cod";if(r==="transfer"||r==="โอน"||r==="โอนเงิน")return"transfer"}const i=(t.note||"").toLowerCase(),d=(t.address||"").toLowerCase();return i.includes("cod")||i.includes("ปลายทาง")||i.includes("เก็บเงิน")||d.includes("cod")||d.includes("ปลายทาง")?"cod":""}function de(t){const e=X(t);if(e==="cod"){const n=(t?.note||"").match(/(?:cod|ปลายทาง)\s*[:=]?\s*(\d+)/i);return n&&n[1]?`COD (${n[1]}฿)`:"COD"}return e==="transfer"?"โอน":"ยังไม่ระบุ"}async function Le(t){if(!t)return;const e=X(t),n=e==="cod"?"transfer":e==="transfer"?"cod":"transfer";t.paymentType=n;const a=Date.now(),l=ae(t.name).replace(/[.#$[\]/]/g,"_"),i={[`delivery_customers/${t.id}/paymentType`]:n,[`delivery_customers/${t.id}/updatedAt`]:a};l&&(i[`address_book/${l}/paymentType`]=n,i[`address_book/${l}/name`]=t.name.trim(),i[`address_book/${l}/updatedAt`]=a,p.addressBook&&p.addressBook[l]&&(p.addressBook[l].paymentType=n));const d=J(t);if(d.length>0){const r=d.map(f=>({...f,paymentType:t.selectedAddressId&&f.id===t.selectedAddressId||d.length===1?n:f.paymentType||n}));i[`delivery_customers/${t.id}/addresses`]=r,l&&(i[`address_book/${l}/addresses`]=r)}try{await ye(ke(Ce),i),$.fire({icon:"success",title:`บันทึกรูปแบบ "${t.name}" เป็น "${n==="cod"?"COD":"โอน"}" ไว้ในประวัติลูกค้าแล้ว`,toast:!0,position:"top-end",timer:1500,showConfirmButton:!1})}catch(r){console.error("Error toggling paymentType:",r)}}function Ge(t){if(!t)return"";if(t.contactChannel){const i=String(t.contactChannel).trim().toLowerCase();if(i==="lineoa"||i==="line_oa"||i==="line-oa")return"lineoa";if(i==="phone"||i==="tel"||i==="โทร"||i==="โทรศัพท์")return"phone";if(i==="line")return"line"}const e=ae(t.name).replace(/[.#$[\]/]/g,"_"),n=p.addressBook&&e?p.addressBook[e]:null;if(n&&n.contactChannel){const i=String(n.contactChannel).trim().toLowerCase();if(i==="lineoa"||i==="line_oa"||i==="line-oa")return"lineoa";if(i==="phone"||i==="tel"||i==="โทร"||i==="โทรศัพท์")return"phone";if(i==="line")return"line"}const a=J(t),l=t.selectedAddressId?a.find(i=>i.id===t.selectedAddressId):a[0];if(l&&l.contactChannel){const i=String(l.contactChannel).trim().toLowerCase();if(i==="lineoa"||i==="line_oa"||i==="line-oa")return"lineoa";if(i==="phone"||i==="tel"||i==="โทร"||i==="โทรศัพท์")return"phone";if(i==="line")return"line"}return""}function Te(t){const e=Ge(t);return e==="lineoa"?"LineOA":e==="phone"?"โทร":e==="line"?"Line":"-"}async function Je(t){if(!t)return;const e=Ge(t),n=e==="line"?"lineoa":e==="lineoa"?"phone":"line";t.contactChannel=n;const a=Date.now(),l=ae(t.name).replace(/[.#$[\]/]/g,"_"),i={[`delivery_customers/${t.id}/contactChannel`]:n,[`delivery_customers/${t.id}/updatedAt`]:a};l&&(i[`address_book/${l}/contactChannel`]=n,i[`address_book/${l}/name`]=t.name.trim(),i[`address_book/${l}/updatedAt`]=a,p.addressBook&&p.addressBook[l]&&(p.addressBook[l].contactChannel=n));const d=J(t);if(d.length>0){const r=d.map(f=>({...f,contactChannel:t.selectedAddressId&&f.id===t.selectedAddressId||d.length===1?n:f.contactChannel||n}));i[`delivery_customers/${t.id}/addresses`]=r,l&&(i[`address_book/${l}/addresses`]=r)}try{await ye(ke(Ce),i);const r=n==="lineoa"?"LineOA":n==="phone"?"โทรศัพท์":"Line";$.fire({icon:"success",title:`บันทึกช่องทางติดต่อ "${t.name}" เป็น "${r}" เรียบร้อย`,toast:!0,position:"top-end",timer:1500,showConfirmButton:!1})}catch(r){console.error("Error toggling contactChannel:",r)}}function wt(){if(_.value.length===0)return;const t=document.getElementById("manowzab-label-print-frame");t&&t.remove();const e=F.value==="landscape";let n=76,a=130;H.value==="thermal-100x150"?(n=100,a=150):H.value==="thermal-80x100"&&(n=80,a=100);const l=e?`${a}mm`:`${n}mm`,i=e?`${n}mm`:`${a}mm`,d=document.createElement("iframe");d.id="manowzab-label-print-frame",d.style.position="fixed",d.style.left="-9999px",d.style.top="0",d.style.width=l,d.style.height=i,d.style.border="0",d.style.visibility="hidden",d.style.pointerEvents="none",d.style.zIndex="-9999",document.body.appendChild(d);const r=A(m.value.name||"มะนาวแซ่บ"),f=A(m.value.phone||"095-155-5706"),me=A(m.value.address||"191 หมู่3 ต.ขามใหญ่ อ.เมือง จ.อุบลราชธานี 34000").replace(/\n/g,"<br>"),he=A(m.value.thankYouText||"🙏 ขอบคุณที่อุดหนุนนะคะ ❤️"),Fe=K.value==="compact"?.9:K.value==="large"?1.2:1,h=v=>`${(v*Fe).toFixed(1)}pt`,ge=[..._.value],De=ge.map(v=>{const I=oe(v),W=Be(v)||"⚠️ ยังไม่มีที่อยู่จัดส่ง",Qe=A(I),Xe=A(W),be=A(V(v)),et=A(re(v)||"-"),tt=A(de(v)),nt=A(Ie(v)),st=A(Te(v)),at=P(v)?`<div class="meta-special-area">${A(G(v))}</div>`:"",it=I.length>26?"name-long":"",lt=W.length>130?"addr-xlong":W.length>85?"addr-long":"";return e?`
          <div class="print-page">
            <div class="print-card landscape">
              <div class="card-grid">
                <!-- Left: Sender + Bottom-Left System Info -->
                <div class="ls-sender">
                  <div class="sender-top-info">
                    <div class="sender-name">${r}</div>
                    <div class="sender-addr">${me}</div>
                    <div class="sender-phone">โทร. ${f}</div>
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
                    <div class="receiver-name ${it}">${Qe}</div>
                    <div class="receiver-addr ${lt}">${Xe}</div>
                    ${be?`<div class="receiver-zip">${be}</div>`:""}
                    <div class="receiver-phone">โทร ${et}</div>
                  </div>
                </div>
              </div>

              <!-- Thank you footer -->
              <div class="card-footer">${he}</div>
            </div>
          </div>
        `:`
          <div class="print-page">
            <div class="print-card portrait">
              <div class="port-sender">
                <div class="sender-name">${r}</div>
                <div class="sender-addr">${me}</div>
                <div class="sender-phone">โทร. ${f}</div>
              </div>

              <div class="port-receiver">
                <div class="item-count-note"><span>สินค้า</span><span class="item-count-blank"></span><span>ชิ้น</span></div>
                <div class="receiver-info-wrap">
                  <div class="receiver-name ${it}">${Qe}</div>
                  <div class="receiver-addr ${lt}">${Xe}</div>
                  ${be?`<div class="receiver-zip">${be}</div>`:""}
                  <div class="receiver-phone">โทร ${et}</div>
                </div>
              </div>

              <!-- Portrait Bottom-Left Meta (Plain Text) -->
              <div class="port-meta-bottom">
                <div class="meta-system-name">${nt} (${st})</div>
                <div class="meta-payment-row">${tt}</div>
                ${at}
              </div>

              <div class="card-footer">${he}</div>
            </div>
          </div>
        `}).join(""),te=d.contentWindow.document;te.open(),te.write(`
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
            font-size: ${h(8.5)};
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
            font-size: ${h(10)};
            font-weight: 700;
            margin-bottom: 2px;
            line-height: 1.25;
          }
          .sender-addr {
            font-size: ${h(8.5)};
            font-weight: 500;
            margin-top: 2px;
            line-height: 1.35;
          }
          .sender-phone {
            font-size: ${h(8.5)};
            font-weight: 600;
            margin-top: 3px;
          }
          .ls-meta-bottom {
            margin-top: auto;
            padding-top: 1.5mm;
            display: flex;
            flex-direction: column;
            gap: 0.5mm;
            font-size: ${h(9)};
            line-height: 1.25;
          }
          .meta-system-name {
            font-size: ${h(9)};
            color: #000000;
            font-weight: 700;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            max-width: 39mm;
          }
          .meta-payment-row {
            font-size: ${h(9.5)};
            color: #000000;
            font-weight: 800;
            letter-spacing: 0.3px;
          }
          .meta-special-area {
            display: inline-block;
            width: fit-content;
            margin-top: 0.7mm;
            padding: 0.4mm 1.3mm;
            font-size: ${h(7.6)};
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
            font-size: ${h(10.5)};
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
            font-size: ${h(8.5)};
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
            font-size: ${h(9)};
            line-height: 1.25;
          }
          .port-meta-bottom .meta-system-name {
            max-width: 64mm;
          }
          .receiver-name {
            font-size: ${h(13.5)};
            font-weight: 700;
            line-height: 1.25;
            margin-bottom: 3px;
          }
          .receiver-name.name-long {
            font-size: ${h(11.5)};
          }
          .receiver-addr {
            font-size: ${h(11)};
            line-height: 1.38;
            font-weight: 600;
          }
          .receiver-addr.addr-long {
            font-size: ${h(9.8)};
            line-height: 1.34;
          }
          .receiver-addr.addr-xlong {
            font-size: ${h(8.8)};
            line-height: 1.3;
          }
          .receiver-zip {
            margin-top: 3px;
            font-size: ${h(14)};
            font-weight: 800;
            letter-spacing: 2px;
            line-height: 1.15;
          }
          .receiver-phone {
            font-size: ${h(11)};
            font-weight: 700;
            margin-top: 3px;
            line-height: 1.25;
          }
          .card-footer {
            text-align: center;
            font-size: ${h(9)};
            font-weight: 600;
            margin-top: auto;
            padding-top: 0;
            padding-bottom: 0.5mm;
          }
        </style>
      </head>
      <body>
        ${De}
      </body>
    </html>
  `),te.close(),N&&clearTimeout(N),N=setTimeout(async()=>{try{if(ee||!d.isConnected||!d.contentWindow)return;const v=te.getElementById("label-font-link");if(v&&!v.sheet&&await Promise.race([new Promise(I=>{v.addEventListener("load",I,{once:!0}),v.addEventListener("error",I,{once:!0})}),new Promise(I=>setTimeout(I,800))]),ee||!d.isConnected||!d.contentWindow)return;d.contentWindow.document?.fonts&&await Promise.race([d.contentWindow.document.fonts.ready,new Promise(I=>setTimeout(I,800))])}catch{}if(!(ee||!d.isConnected||!d.contentWindow)){d.contentWindow.focus(),d.contentWindow.print();try{const v={},I=Date.now();ge.forEach(W=>{W?.id&&(v[`delivery_customers/${W.id}/labelPrinted`]=!0,v[`delivery_customers/${W.id}/labelPrintedAt`]=I)}),Object.keys(v).length>0&&await ye(ke(Ce),v)}catch(v){console.error("Error auto-updating labelPrinted status:",v)}N=null}},150)}let ee=!1;xt(()=>{ee=!0,N&&(clearTimeout(N),N=null);const t=document.getElementById("manowzab-label-print-frame");t&&t.remove(),typeof $<"u"&&$.isVisible()&&$.close()});function $t(){if(_.value.length===0){$.fire({icon:"warning",title:"ไม่มีรายการที่เลือก",text:"กรุณาเลือกรายการลูกค้าที่ต้องการส่งออกก่อนครับ"});return}const t=f=>`"${String(f??"").replace(/"/g,'""')}"`,e=[["ลำดับ","ชื่อผู้รับ (พิมพ์บนกล่อง)","ชื่อในระบบ (CF)","รูปแบบการส่ง","เบอร์โทร","ที่อยู่","รหัสไปรษณีย์","จำนวนสินค้า","รอบส่ง","โน้ต","ผู้ส่ง","เบอร์ผู้ส่ง","ที่อยู่ผู้ส่ง","พื้นที่พิเศษ"]];_.value.forEach((f,me)=>{const he=oe(f)||"",Fe=re(f)||"",h=Q(f)||"",ge=V(f)||"",De=de(f),te=P(f)?G(f):"";e.push([me+1,t(he),t(f.name||""),t(De),t(Fe),t(h),t(ge),f.itemCount||0,t(f.deliveryDate||""),t(f.note||""),t(m.value.name||""),t(m.value.phone||""),t(m.value.address||""),t(te)])});const n="\uFEFF"+e.map(f=>f.join(",")).join(`
`),a=new Blob([n],{type:"text/csv;charset=utf-8;"}),l=URL.createObjectURL(a),i=document.createElement("a"),d=new Date,r=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;i.setAttribute("href",l),i.setAttribute("download",`รายการที่อยู่จัดส่ง_130x76_${r}.csv`),document.body.appendChild(i),i.click(),document.body.removeChild(i),setTimeout(()=>URL.revokeObjectURL(l),1e3),$.fire({icon:"success",title:"ส่งออกไฟล์สำเร็จ!",html:`
      <div style="text-align: left; font-size: 0.9em; line-height: 1.6;">
        ดาวน์โหลดไฟล์ <b>.csv</b> เรียบร้อยแล้ว<br>
        สามารถนำไฟล์นี้ไปกดเปิดในแอปเครื่องพิมพ์ (ปุ่ม <b>Excel</b>) เพื่อพิมพ์สติ๊กเกอร์รวดเดียวได้เลยครับ!
      </div>
    `,confirmButtonColor:"#3b82f6"})}return(t,e)=>(c(),u("div",{class:"slm-overlay",onClick:e[25]||(e[25]=y(n=>t.$emit("close"),["self"]))},[s("div",qt,[s("div",Vt,[s("div",Wt,[e[26]||(e[26]=s("span",null,"🏷️ ใบปะหน้าพัสดุ 130x76 mm (แนวนอน)",-1)),s("span",Ht,o(_.value.length)+" รายการ",1)]),s("button",{class:"slm-close-btn",onClick:e[0]||(e[0]=n=>t.$emit("close")),title:"ปิด"},[...e[27]||(e[27]=[s("i",{class:"fa-solid fa-xmark"},null,-1)])])]),s("div",Kt,[s("div",Yt,[s("button",{class:w(["slm-filter-btn",{active:z.value==="unprinted"}]),onClick:e[1]||(e[1]=n=>M("unprinted"))}," ⏳ ยังไม่พิมพ์ ("+o(vt.value)+") ",3),s("button",{class:w(["slm-filter-btn",{active:z.value==="today"}]),onClick:e[2]||(e[2]=n=>M("today"))}," 🚨 ส่งวันนี้ ("+o(qe.value)+") ",3),s("button",{class:w(["slm-filter-btn",{active:z.value==="pack-tonight"}]),onClick:e[3]||(e[3]=n=>M("pack-tonight"))}," 📦 แพ็คคืนนี้ ("+o(Ve.value)+") ",3),s("button",{class:w(["slm-filter-btn",{active:z.value==="all-requested"}]),onClick:e[4]||(e[4]=n=>M("all-requested"))}," 🌐 ทั้งหมดที่รอส่ง ("+o(mt.value)+") ",3)]),s("div",Zt,[s("div",Gt,[s("div",Jt,[e[28]||(e[28]=s("i",{class:"fa-solid fa-magnifying-glass slm-search-icon"},null,-1)),T(s("input",{type:"text","onUpdate:modelValue":e[5]||(e[5]=n=>D.value=n),class:"slm-search-input",placeholder:"🔍 ค้นหาชื่อลูกค้า / ผู้รับ (เช่น หนิง, ปิยะวาท)..."},null,512),[[ne,D.value]]),D.value?(c(),u("button",{key:0,class:"slm-clear-search",onClick:e[6]||(e[6]=n=>D.value="")},"✕")):g("",!0)]),s("div",Qt,[s("button",{class:"slm-mini-btn",onClick:e[7]||(e[7]=n=>k.value=B.value.map(a=>a.id))},[...e[29]||(e[29]=[s("i",{class:"fa-solid fa-check-double"},null,-1),b(" เลือกทั้งหมด ",-1)])]),s("button",{class:"slm-mini-btn",onClick:e[8]||(e[8]=n=>k.value=[])},[...e[30]||(e[30]=[s("i",{class:"fa-solid fa-xmark"},null,-1),b(" ยกเลิกทั้งหมด ",-1)])]),s("button",{class:"slm-mini-btn highlight",onClick:e[9]||(e[9]=n=>k.value=B.value.filter(a=>!a.labelPrinted).map(a=>a.id))},[...e[31]||(e[31]=[s("i",{class:"fa-solid fa-filter"},null,-1),b(" เฉพาะที่ยังไม่พิมพ์ ",-1)])])])]),s("div",Xt,[(c(!0),u(se,null,Ee(B.value,n=>(c(),u("div",{key:n.id,class:w(["slm-cust-chip",{selected:k.value.includes(n.id),printed:n.labelPrinted,"no-address":!Q(n)}]),onClick:a=>kt(n.id),title:`คลิกเพื่อ ${k.value.includes(n.id)?"ยกเลิก":"เลือก"} ${n.name}`},[s("span",tn,[s("i",{class:w(["fa-solid",k.value.includes(n.id)?"fa-square-check":"fa-square"])},null,2)]),s("span",nn,o(n.name),1),n.itemCount?(c(),u("span",sn,"("+o(n.itemCount)+" ชิ้น)",1)):g("",!0),le(n)>1?(c(),u("span",{key:1,class:"chip-multi-addr-tag",onClick:y(a=>O.value=n,["stop"]),title:`ลูกค้ารายนี้มี ${le(n)} ที่อยู่ (เลือก: ${ve(n)||"ที่อยู่นี้"}) — คลิกเพื่อเปลี่ยนที่อยู่จัดส่ง`},[e[32]||(e[32]=s("i",{class:"fa-solid fa-layer-group"},null,-1)),s("span",null,o(le(n))+" ที่อยู่",1),ve(n)?(c(),u("span",ln,": "+o(ve(n)),1)):g("",!0)],8,an)):g("",!0),s("span",{class:w(["chip-payment-tag",X(n)==="cod"?"is-cod":X(n)==="transfer"?"is-transfer":"is-unspecified"]),onClick:y(a=>Le(n),["stop"]),title:`รูปแบบจัดส่ง: ${de(n)} (คลิกเพื่อสลับระหว่าง โอน / COD)`},[X(n)==="cod"?(c(),u(se,{key:0},[b("💵 COD")],64)):X(n)==="transfer"?(c(),u(se,{key:1},[b("💳 โอน")],64)):(c(),u(se,{key:2},[b("❓ ยังไม่ระบุ")],64))],10,on),s("span",{class:w(["chip-status-tag",n.labelPrinted?"is-printed":"is-unprinted"]),onClick:y(a=>Ct(n),["stop"]),title:n.labelPrinted?"พิมพ์แล้ว (คลิกเพื่อเปลี่ยนเป็นยังไม่พิมพ์)":"ยังไม่พิมพ์ (คลิกเพื่อเปลี่ยนเป็นพิมพ์แล้ว)"},[s("i",{class:w(n.labelPrinted?"fa-solid fa-circle-check":"fa-solid fa-print")},null,2),b(" "+o(n.labelPrinted?"พิมพ์แล้ว":"ยังไม่พิมพ์"),1)],10,rn),Q(n)?P(n)?(c(),u("span",{key:3,class:w(["chip-special-tag",{"has-custom-fee":E(n)!==null}]),onClick:y(a=>Se(n),["stop"]),title:`${xe(n)} — คลิกเพื่อระบุค่าจัดส่งของคนนี้`}," 🏝️ พื้นที่พิเศษ "+o(ie(n))+"฿ ",11,cn)):S(n).needsReview?(c(),u("span",{key:4,class:"chip-review-tag",title:S(n).reason}," ⚠️ เช็กตำบล ",8,un)):g("",!0):(c(),u("span",dn," ⚠️ รอที่อยู่ "))],10,en))),128)),B.value.length===0?(c(),u("div",pn," ไม่พบรายชื่อในหมวดนี้ ")):g("",!0)])]),s("div",fn,[s("div",vn,[e[33]||(e[33]=s("label",null,[s("i",{class:"fa-solid fa-rotate"}),b(" ทิศทาง:")],-1)),s("div",mn,[s("button",{class:w(["slm-orient-btn",{active:F.value==="landscape"}]),onClick:e[10]||(e[10]=n=>F.value="landscape")}," 🔄 แนวนอน (130x76mm) ",2),s("button",{class:w(["slm-orient-btn",{active:F.value==="portrait"}]),onClick:e[11]||(e[11]=n=>F.value="portrait")}," ↕️ แนวตั้ง (76x130mm) ",2)])]),s("div",hn,[e[35]||(e[35]=s("label",null,[s("i",{class:"fa-solid fa-scroll"}),b(" ขนาดฉลาก:")],-1)),T(s("select",{"onUpdate:modelValue":e[12]||(e[12]=n=>H.value=n),class:"slm-select"},[...e[34]||(e[34]=[s("option",{value:"thermal-76x130"},"สติ๊กเกอร์ 76 x 130 mm (มาตรฐานของคุณ)",-1),s("option",{value:"thermal-100x150"},'สติ๊กเกอร์ 100 x 150 mm (4x6")',-1),s("option",{value:"thermal-80x100"},"สติ๊กเกอร์ 80 x 100 mm",-1),s("option",{value:"a4-grid"},"กระดาษ A4 (สติ๊กเกอร์ 2 คอลัมน์)",-1)])],512),[[ot,H.value]])]),s("div",gn,[e[37]||(e[37]=s("label",null,[s("i",{class:"fa-solid fa-text-height"}),b(" ขนาดตัวหนังสือ:")],-1)),T(s("select",{"onUpdate:modelValue":e[13]||(e[13]=n=>K.value=n),class:"slm-select",onChange:ft},[...e[36]||(e[36]=[s("option",{value:"preview"},"พอดีตามพรีวิว (แนะนำ)",-1),s("option",{value:"compact"},"กะทัดรัด (ย่อ -10%)",-1),s("option",{value:"large"},"ตัวใหญ่ (+20%)",-1)])],544),[[ot,K.value]])]),s("div",bn,[s("label",{class:"slm-tourism-toggle",title:`ตรวจรวมพื้นที่ท่องเที่ยวพิเศษของ Flash Express (${U.value.counts.tourism} ตำบล เช่น ภูเก็ต สมุย กระบี่ พัทยา เกาะช้าง — มีค่าส่งเพิ่ม +30฿ ขึ้นไป)`},[T(s("input",{type:"checkbox","onUpdate:modelValue":e[14]||(e[14]=n=>Y.value=n),onChange:ut},null,544),[[At,Y.value]]),s("span",null,"รวมท่องเที่ยวพิเศษ ("+o(U.value.counts.tourism)+")",1)],8,yn),s("button",{type:"button",class:w(["slm-sync-flash-btn",{syncing:R.value}]),disabled:R.value,onClick:pt,title:ct.value},[s("i",{class:w(["fa-solid fa-rotate",{"slm-spin":R.value}])},null,2),s("span",null,o(R.value?"กำลังอัปเดต...":`อัปเดตพื้นที่ Flash (${dt.value})`),1)],10,kn),s("button",{class:"slm-export-excel-btn",onClick:$t,title:"ส่งออกไฟล์เพื่อนำเข้าไปเปิดในแอปเครื่องพิมพ์"},[...e[38]||(e[38]=[s("i",{class:"fa-solid fa-file-excel"},null,-1),b(" ส่งออก Excel เข้าแอปปริ้นเตอร์ ",-1)])]),s("button",{class:"slm-toggle-sender-btn",onClick:e[15]||(e[15]=n=>ce.value=!ce.value)},[e[39]||(e[39]=s("i",{class:"fa-solid fa-store"},null,-1)),b(" "+o(ce.value?"ซ่อนข้อมูลร้าน":"แก้ไขข้อมูลร้านผู้ส่ง"),1)])])]),ce.value?(c(),u("div",Cn,[e[40]||(e[40]=s("div",{class:"slm-sender-title"},"🏠 ข้อมูลผู้ส่งและข้อความขอบคุณ (บันทึกจำไว้ในเครื่องอัตโนมัติ)",-1)),s("div",wn,[T(s("input",{type:"text","onUpdate:modelValue":e[16]||(e[16]=n=>m.value.name=n),class:"slm-input",placeholder:"ชื่อร้าน (เช่น มะนาวแซ่บ)"},null,512),[[ne,m.value.name]]),T(s("input",{type:"text","onUpdate:modelValue":e[17]||(e[17]=n=>m.value.phone=n),class:"slm-input",placeholder:"เบอร์โทรผู้ส่ง"},null,512),[[ne,m.value.phone]]),T(s("input",{type:"text","onUpdate:modelValue":e[18]||(e[18]=n=>m.value.address=n),class:"slm-input slm-col-span",placeholder:"ที่อยู่ผู้ส่ง (บ้านเลขที่ ตำบล อำเภอ จังหวัด รหัสไปรษณีย์)"},null,512),[[ne,m.value.address]]),T(s("input",{type:"text","onUpdate:modelValue":e[19]||(e[19]=n=>m.value.thankYouText=n),class:"slm-input slm-col-span",placeholder:"ข้อความขอบคุณท้ายใบปะหน้า (เช่น 🙏 ขอบคุณที่อุดหนุนนะคะ ❤️)"},null,512),[[ne,m.value.thankYouText]]),T(s("input",{type:"text","onUpdate:modelValue":e[20]||(e[20]=n=>ue.value=n),class:"slm-input slm-col-span",placeholder:`ข้อความพื้นที่พิเศษมุมล่างซ้าย (ค่าเริ่มต้น: ${Ne(Oe)})`},null,8,$n),[[ne,ue.value]])])])):g("",!0),s("div",_n,[s("div",xn,[s("label",Sn,[s("input",{type:"checkbox",checked:bt.value,onChange:e[21]||(e[21]=n=>yt(n.target.checked))},null,40,An),s("span",null,"เลือก "+o(k.value.length)+" จาก "+o(B.value.length)+" คน",1)]),_.value.length>0?(c(),u("span",zn,[s("span",Bn,[e[41]||(e[41]=s("i",{class:"fa-solid fa-circle-check"},null,-1)),b(" มีที่อยู่ "+o(We.value),1)]),He.value>0?(c(),u("span",In,[e[42]||(e[42]=s("i",{class:"fa-solid fa-circle-exclamation"},null,-1)),b(" รอที่อยู่ "+o(He.value),1)])):g("",!0),Ae.value>0?(c(),u("span",{key:1,class:"cnt-item special",title:`พบ ${Ae.value} ใบปะหน้าที่อยู่ในพื้นที่พิเศษ Flash Express (จะพิมพ์ ${j.value} ที่มุมล่างซ้าย)`},[e[43]||(e[43]=s("i",{class:"fa-solid fa-triangle-exclamation"},null,-1)),b(" พื้นที่พิเศษ "+o(Ae.value),1)],8,Ln)):g("",!0),ze.value>0?(c(),u("span",{key:2,class:"cnt-item review",title:`มี ${ze.value} รายการที่รหัสไปรษณีย์มีบางตำบลเป็นพื้นที่พิเศษ แต่ที่อยู่ยังไม่ระบุตำบล`},[e[44]||(e[44]=s("i",{class:"fa-solid fa-magnifying-glass-location"},null,-1)),b(" เช็กตำบล "+o(ze.value),1)],8,Tn)):g("",!0)])):g("",!0)]),s("div",Fn,[s("button",{class:"btn btn-primary slm-print-btn",onClick:wt,disabled:_.value.length===0},[e[45]||(e[45]=s("i",{class:"fa-solid fa-print"},null,-1)),b(" สั่งพิมพ์ใบปะหน้า ("+o(_.value.length)+" ใบ) ",1)],8,Dn)])])]),s("div",{class:w(["slm-preview-area",["paper-"+H.value,"mode-"+F.value]])},[_.value.length===0?(c(),u("div",Pn,[...e[46]||(e[46]=[s("i",{class:"fa-solid fa-box-open slm-empty-icon"},null,-1),s("div",null,"ไม่มีรายการที่เลือกพิมพ์ (กรุณาคลิกเลือกรายชื่อลูกค้าด้านบน)",-1)])])):g("",!0),(c(!0),u(se,null,Ee(_.value,n=>(c(),u("div",{key:n.id,class:w(["shipping-label-card",["label-"+H.value,F.value==="landscape"?"layout-landscape":"layout-portrait","font-scale-"+K.value]])},[le(n)>1?(c(),u("div",{key:0,class:"label-multi-addr-banner no-print",onClick:a=>O.value=n,title:"คลิกเพื่อสลับหรือเลือกที่อยู่จัดส่ง"},[s("div",Nn,[e[49]||(e[49]=s("i",{class:"fa-solid fa-layer-group"},null,-1)),s("span",null,[e[47]||(e[47]=b("มี ",-1)),s("b",null,o(le(n))+" ที่อยู่",1),e[48]||(e[48]=b(" • กำลังเลือกส่งที่: ",-1)),s("b",On,o(ve(n)||"ที่อยู่นี้"),1)])]),s("button",{class:"banner-switch-btn",type:"button",onClick:y(a=>O.value=n,["stop"])},[...e[50]||(e[50]=[s("i",{class:"fa-solid fa-arrow-right-arrow-left"},null,-1),b(" สลับ/เลือกที่อยู่ ",-1)])],8,Rn)],8,En)):g("",!0),P(n)?(c(),u("div",{key:1,class:"label-special-fee-banner no-print",onClick:e[23]||(e[23]=y(()=>{},["stop"]))},[s("div",Un,[s("div",jn,[e[51]||(e[51]=s("i",{class:"fa-solid fa-triangle-exclamation"},null,-1)),s("span",null,o(gt(n)),1),E(n)!==null?(c(),u("span",Mn," กำหนดเอง ")):g("",!0)]),s("button",{class:"lsf-hide-btn",type:"button",onClick:y(a=>Ze(n),["stop"]),title:"ซ่อนป้ายพื้นที่พิเศษเฉพาะใบนี้"}," ซ่อนป้ายนี้ ",8,qn)]),s("div",Vn,[e[53]||(e[53]=s("span",{class:"lsf-label"},"ค่าส่งใบนี้:",-1)),s("div",Wn,[(c(!0),u(se,null,Ee(Ne(It),a=>(c(),u("button",{key:a,type:"button",class:w(["lsf-preset-btn",{active:ie(n)===a}]),onClick:y(l=>fe(n,a),["stop"]),title:`ตั้งค่าส่งพื้นที่พิเศษของ ${n.name} เป็น ${a} บาท`},o(a)+"฿ ",11,Hn))),128))]),s("label",Kn,[s("input",{type:"number",inputmode:"numeric",min:"1",max:"9999",step:"5",class:"lsf-fee-input",value:ie(n),onChange:a=>Ye(n,a),onKeydown:zt(y(a=>Ye(n,a),["prevent"]),["enter"]),onClick:e[22]||(e[22]=y(()=>{},["stop"]))},null,40,Yn),e[52]||(e[52]=s("span",{class:"lsf-unit"},"฿",-1))]),E(n)!==null?(c(),u("button",{key:0,type:"button",class:"lsf-reset-btn",onClick:y(a=>fe(n,null),["stop"]),title:`รีเซ็ตกลับเป็นค่าเริ่มต้น (${Ne(Re)(j.value)}฿)`}," ↺ ค่าเริ่มต้น ",8,Zn)):g("",!0)])])):S(n).needsReview||_e(n)?(c(),u("div",Gn,[s("div",Jn,[e[54]||(e[54]=s("i",{class:"fa-solid fa-magnifying-glass-location"},null,-1)),S(n).needsReview&&!_e(n)?(c(),u("span",Qn,o(S(n).reason),1)):(c(),u("span",Xn," ซ่อนป้ายพื้นที่พิเศษชั่วคราวสำหรับใบนี้ ("+o(S(n).reason)+") ",1))]),s("button",{class:"banner-special-btn",type:"button",onClick:y(a=>Ze(n),["stop"])}," ใส่ป้ายพื้นที่พิเศษ ",8,es)])):g("",!0),F.value==="landscape"?(c(),u("div",ts,[s("div",ns,[s("div",ss,[s("div",as,o(m.value.name||"มะนาวแซ่บ"),1),s("div",is,o(m.value.address||"191 หมู่3 ต.ขามใหญ่ อ.เมือง จ.อุบลราชธานี 34000"),1),s("div",ls,"โทร. "+o(m.value.phone||"095-155-5706"),1)]),s("div",os,[s("div",{class:"ls-meta-text system-name",title:`ชื่อลูกค้าในระบบ: ${n.name}`},[s("span",null,o(Ie(n)),1),s("span",{class:"ls-contact-tag",onClick:y(a=>Je(n),["stop"]),title:"คลิกเพื่อสลับช่องทางติดต่อ (Line / LineOA / โทร)"}," ("+o(Te(n))+") ",9,ds)],8,rs),s("div",{class:"ls-meta-text payment-text",onClick:y(a=>Le(n),["stop"]),title:"คลิกเพื่อสลับ โอน / COD"},o(de(n)),9,cs),P(n)?(c(),u("div",{key:0,class:"ls-special-area-tag",onClick:y(a=>Se(n),["stop"]),title:`${xe(n)} (คลิกเพื่อระบุค่าจัดส่งพื้นที่พิเศษของคนนี้)`},o(G(n)),9,us)):g("",!0)])]),s("div",ps,[e[55]||(e[55]=s("div",{class:"ls-item-count-note"},[s("span",null,"สินค้า"),s("span",{class:"item-count-blank"}),s("span",null,"ชิ้น")],-1)),s("div",fs,[s("div",vs,o(oe(n)),1),s("div",ms,o(Be(n)||"⚠️ ยังไม่มีที่อยู่จัดส่ง (กรุณานำเข้าจาก Note หรือพิมพ์เพิ่ม)"),1),V(n)?(c(),u("div",hs,[s("span",gs,o(V(n)),1)])):g("",!0),s("div",bs," โทร "+o(re(n)||"-"),1)])])])):(c(),u("div",ys,[s("div",ks,[s("div",Cs,[s("div",ws,o(m.value.name||"มะนาวแซ่บ"),1),s("div",$s,o(m.value.address||"191 หมู่3 ต.ขามใหญ่ อ.เมือง จ.อุบลราชธานี 34000"),1),s("div",_s,"โทร. "+o(m.value.phone||"095-155-5706"),1)])]),s("div",xs,[e[56]||(e[56]=s("div",{class:"ls-item-count-note portrait-item-count"},[s("span",null,"สินค้า"),s("span",{class:"item-count-blank"}),s("span",null,"ชิ้น")],-1)),s("div",Ss,[s("div",As,o(oe(n)),1),s("div",zs,o(Be(n)||"⚠️ ยังไม่มีที่อยู่จัดส่ง (กรุณานำเข้าจาก Note หรือพิมพ์เพิ่ม)"),1),V(n)?(c(),u("div",Bs,[s("span",Is,o(V(n)),1)])):g("",!0),s("div",Ls," โทร "+o(re(n)||"-"),1)])]),s("div",Ts,[s("div",{class:"ls-meta-text system-name",title:`ชื่อลูกค้าในระบบ: ${n.name}`},[s("span",null,o(Ie(n)),1),s("span",{class:"ls-contact-tag",onClick:y(a=>Je(n),["stop"]),title:"คลิกเพื่อสลับช่องทางติดต่อ (Line / LineOA / โทร)"}," ("+o(Te(n))+") ",9,Ds)],8,Fs),s("div",{class:"ls-meta-text payment-text",onClick:y(a=>Le(n),["stop"]),title:"คลิกเพื่อสลับ โอน / COD"},o(de(n)),9,Ps),P(n)?(c(),u("div",{key:0,class:"ls-special-area-tag",onClick:y(a=>Se(n),["stop"]),title:`${xe(n)} (คลิกเพื่อระบุค่าจัดส่งพื้นที่พิเศษของคนนี้)`},o(G(n)),9,Es)):g("",!0)])])),s("div",Ns,o(m.value.thankYouText||"🙏 ขอบคุณที่อุดหนุนนะคะ ❤️"),1)],2))),128))],2)]),Me.value?(c(),St(Mt,{key:0,customer:Me.value,addressBook:Ue.addressBook,onClose:e[24]||(e[24]=n=>O.value=null)},null,8,["customer","addressBook"])):g("",!0)]))}},Ks=Bt(Os,[["__scopeId","data-v-3e305d9b"]]);export{Ks as default};
