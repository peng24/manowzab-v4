import{r as z,w as Oe,a as mt,c as _,o as vt,f as p,e as d,h as s,d as ht,g as b,t as o,l as x,j as H,v as pe,i as C,F as ue,k as Re,m as w,D as tt,M as gt,u as Ue,s as bt}from"./vendor-vue-LWr2ccO3.js";import{u as Me,r as Ae,d as yt}from"./vendor-firebase-CxqPJO3V.js";import{_ as Ct,d as Le}from"./swalConfig-Ccj9PRM5.js";import{al as P,b0 as je,b2 as kt,b1 as Ke,ap as fe,au as wt,aL as $t,aC as nt,aK as _t,b5 as xt,ax as St,b6 as At,aw as Lt}from"./customer-h_84V4qB.js";import{g as zt,s as Bt,p as It,a as Tt}from"./specialShippingFeePrompt-B3_xfMyJ.js";import Dt from"./CustomerAddressModal-B7PeGWDP.js";import{S}from"./vendor-sweetalert-DE6NlnlT.js";import"./thaiDateUtils-Lnwpd_nn.js";function We(u){return JSON.stringify([u.name,u.deliveryDate,u.lastDoneId,u.selectedAddressId,u.recipientName,u.phone,u.address,u.postalCode,u.paymentType,u.contactChannel,u.specialShippingFee])}function Ft(u,B,c){if(!(!u||u.status==="done"||We(u)!==We(B)))return{...u,labelPrinted:!0,labelPrintedAt:c}}function st(u="thermal-76x130",B="landscape"){const c=B==="landscape";let k=76,$=130;u==="thermal-100x150"?(k=100,$=150):u==="thermal-80x100"&&(k=80,$=100);const I=c?`${$}mm`:`${k}mm`,N=c?`${k}mm`:`${$}mm`;return{baseW:k,baseH:$,pageWidth:I,pageHeight:N,isLandscape:c}}function Pt({sender:u={},labels:B=[],paperSize:c="thermal-76x130",orientation:k="landscape",fontScale:$="normal"}={}){const{pageWidth:I,pageHeight:N,isLandscape:ee}=st(c,k),h=P(u.name||"มะนาวแซ่บ"),E=P(u.phone||"095-155-5706"),R=P(u.address||"191 หมู่3 ต.ขามใหญ่ อ.เมือง จ.อุบลราชธานี 34000").replace(/\n/g,"<br>"),te=P(u.thankYouText||"🙏 ขอบคุณที่อุดหนุนนะคะ ❤️"),K=$==="compact"?.9:$==="large"?1.2:1,f=A=>`${(A*K).toFixed(1)}pt`,ne=B.map(A=>{const U=String(A.recipient??""),me=String(A.address||"⚠️ ยังไม่มีที่อยู่จัดส่ง"),M=P(U),ye=P(me),se=P(A.zip||""),ve=P(A.phone||"-"),Ce=P(A.paymentDisplay||""),ke=P(A.systemName||""),he=P(A.contactChannelDisplay||""),v=A.isSpecialArea?`<div class="meta-special-area">${P(A.specialAreaLabel||"")}</div>`:"",W=U.length>26?"name-long":"",T=me.length>130?"addr-xlong":me.length>85?"addr-long":"";return ee?`
          <div class="print-page">
            <div class="print-card landscape">
              <div class="card-grid">
                <!-- Left: Sender + Bottom-Left System Info -->
                <div class="ls-sender">
                  <div class="sender-top-info">
                    <div class="sender-name">${h}</div>
                    <div class="sender-addr">${R}</div>
                    <div class="sender-phone">โทร. ${E}</div>
                  </div>

                  <!-- 📌 Bottom-Left Meta on Printed Label (Plain Text) -->
                  <div class="ls-meta-bottom">
                    <div class="meta-system-name">${ke} (${he})</div>
                    <div class="meta-payment-row">${Ce}</div>
                    ${v}
                  </div>
                </div>

                <!-- Right: Top-Right Item Count Note + Receiver -->
                <div class="ls-receiver">
                  <div class="item-count-note"><span>สินค้า</span><span class="item-count-blank"></span><span>ชิ้น</span></div>
                  <div class="receiver-info-wrap">
                    <div class="receiver-name ${W}">${M}</div>
                    <div class="receiver-addr ${T}">${ye}</div>
                    ${se?`<div class="receiver-zip">${se}</div>`:""}
                    <div class="receiver-phone">โทร ${ve}</div>
                  </div>
                </div>
              </div>

              <!-- Thank you footer -->
              <div class="card-footer">${te}</div>
            </div>
          </div>
        `:`
          <div class="print-page">
            <div class="print-card portrait">
              <div class="port-sender">
                <div class="sender-name">${h}</div>
                <div class="sender-addr">${R}</div>
                <div class="sender-phone">โทร. ${E}</div>
              </div>

              <div class="port-receiver">
                <div class="item-count-note"><span>สินค้า</span><span class="item-count-blank"></span><span>ชิ้น</span></div>
                <div class="receiver-info-wrap">
                  <div class="receiver-name ${W}">${M}</div>
                  <div class="receiver-addr ${T}">${ye}</div>
                  ${se?`<div class="receiver-zip">${se}</div>`:""}
                  <div class="receiver-phone">โทร ${ve}</div>
                </div>
              </div>

              <!-- Portrait Bottom-Left Meta (Plain Text) -->
              <div class="port-meta-bottom">
                <div class="meta-system-name">${ke} (${he})</div>
                <div class="meta-payment-row">${Ce}</div>
                ${v}
              </div>

              <div class="card-footer">${te}</div>
            </div>
          </div>
        `}).join("");return`
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <title>พิมพ์ใบปะหน้าพัสดุ - ${h}</title>
        <link id="label-font-link" href="https://fonts.googleapis.com/css2?family=Kanit:wght@400;500;600;700&family=Sarabun:wght@500;600;700;800&display=swap" rel="stylesheet">
        <style>
          @page {
            size: ${I} ${N};
            margin: 0mm;
          }
          * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
          }
          html, body {
            width: ${I};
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
            width: ${I};
            height: ${N};
            max-width: ${I};
            max-height: ${N};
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
            font-size: ${f(8.5)};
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
            font-size: ${f(10)};
            font-weight: 700;
            margin-bottom: 2px;
            line-height: 1.25;
          }
          .sender-addr {
            font-size: ${f(8.5)};
            font-weight: 500;
            margin-top: 2px;
            line-height: 1.35;
          }
          .sender-phone {
            font-size: ${f(8.5)};
            font-weight: 600;
            margin-top: 3px;
          }
          .ls-meta-bottom {
            margin-top: auto;
            padding-top: 1.5mm;
            display: flex;
            flex-direction: column;
            gap: 0.5mm;
            font-size: ${f(9)};
            line-height: 1.25;
          }
          .meta-system-name {
            font-size: ${f(9)};
            color: #000000;
            font-weight: 700;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            max-width: 39mm;
          }
          .meta-payment-row {
            font-size: ${f(9.5)};
            color: #000000;
            font-weight: 800;
            letter-spacing: 0.3px;
          }
          .meta-special-area {
            display: inline-block;
            width: fit-content;
            margin-top: 0.7mm;
            padding: 0.4mm 1.3mm;
            font-size: ${f(7.6)};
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
            font-size: ${f(10.5)};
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
            font-size: ${f(8.5)};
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
            font-size: ${f(9)};
            line-height: 1.25;
          }
          .port-meta-bottom .meta-system-name {
            max-width: 64mm;
          }
          .receiver-name {
            font-size: ${f(13.5)};
            font-weight: 700;
            line-height: 1.25;
            margin-bottom: 3px;
          }
          .receiver-name.name-long {
            font-size: ${f(11.5)};
          }
          .receiver-addr {
            font-size: ${f(11)};
            line-height: 1.38;
            font-weight: 600;
          }
          .receiver-addr.addr-long {
            font-size: ${f(9.8)};
            line-height: 1.34;
          }
          .receiver-addr.addr-xlong {
            font-size: ${f(8.8)};
            line-height: 1.3;
          }
          .receiver-zip {
            margin-top: 3px;
            font-size: ${f(14)};
            font-weight: 800;
            letter-spacing: 2px;
            line-height: 1.15;
          }
          .receiver-phone {
            font-size: ${f(11)};
            font-weight: 700;
            margin-top: 3px;
            line-height: 1.25;
          }
          .card-footer {
            text-align: center;
            font-size: ${f(9)};
            font-weight: 600;
            margin-top: auto;
            padding-top: 0;
            padding-bottom: 0.5mm;
          }
        </style>
      </head>
      <body>
        ${ne}
      </body>
    </html>
  `}const Nt={class:"slm-modal"},Et={class:"slm-header no-print"},Ot={class:"slm-title"},Rt={class:"slm-count-badge"},Ut={class:"slm-controls no-print"},Mt={class:"slm-filter-group"},jt={class:"slm-customer-selector"},Kt={class:"slm-selector-header"},Wt={class:"slm-search-box"},qt={class:"slm-quick-select-btns"},Ht={class:"slm-chips-scroll"},Vt=["onClick","title"],Yt={class:"chip-checkbox"},Jt={class:"chip-name"},Zt={key:0,class:"chip-items"},Gt=["onClick","title"],Qt={key:0,class:"chip-active-lbl"},Xt=["onClick","title"],en=["onClick","title"],tn={key:2,class:"chip-warn-tag",title:"ยังไม่มีที่อยู่"},nn=["onClick","title"],sn=["title"],an={key:0,class:"slm-no-chips"},ln={class:"slm-options-row"},on={class:"slm-select-wrap"},rn={class:"slm-orient-tabs"},dn={class:"slm-select-wrap"},cn={class:"slm-select-wrap"},pn={style:{display:"flex",gap:"8px","flex-wrap":"wrap","align-items":"center"}},un=["title"],fn=["disabled","title"],mn={key:0,class:"slm-sender-box"},vn={class:"slm-sender-grid"},hn=["placeholder"],gn={class:"slm-select-bar"},bn={style:{display:"flex","align-items":"center",gap:"12px","flex-wrap":"wrap"}},yn={class:"slm-check-all"},Cn=["checked"],kn={key:0,class:"slm-addr-counter"},wn={class:"cnt-item has"},$n={key:0,class:"cnt-item missing"},_n=["title"],xn=["title"],Sn={style:{display:"flex",gap:"8px"}},An=["disabled"],Ln={key:0,class:"slm-empty-state no-print"},zn=["onClick"],Bn={class:"banner-text"},In={class:"highlight-label"},Tn=["onClick"],Dn={class:"lsf-header"},Fn={class:"lsf-zone-title"},Pn={key:0,class:"lsf-custom-pill"},Nn=["onClick"],En={class:"lsf-controls"},On={class:"lsf-presets"},Rn=["onClick","title"],Un={class:"lsf-input-wrap",title:"พิมพ์ค่าจัดส่งพื้นที่พิเศษของคนนี้แล้วกด Enter"},Mn=["value","onChange","onKeydown"],jn=["onClick","title"],Kn={key:2,class:"label-special-review-banner no-print"},Wn={class:"banner-text"},qn={key:0},Hn={key:1},Vn=["onClick"],Yn={key:3,class:"label-main-grid"},Jn={class:"ls-sender-col"},Zn={class:"ls-sender-info"},Gn={class:"ls-sender-name"},Qn={class:"ls-sender-addr",style:{"white-space":"pre-line"}},Xn={class:"ls-sender-phone"},es={class:"ls-bottom-left"},ts=["title"],ns=["onClick"],ss=["onClick"],as=["onClick","title"],is={class:"ls-receiver-col"},ls={class:"ls-receiver-info"},os={class:"ls-receiver-name"},rs={class:"ls-receiver-addr"},ds={key:0,class:"ls-receiver-zip"},cs={class:"zip-big"},ps={class:"ls-receiver-phone"},us={key:4,class:"label-portrait-body"},fs={class:"label-sender-block"},ms={class:"sender-body"},vs={class:"sender-name-line"},hs={class:"sender-addr-line",style:{"white-space":"pre-line"}},gs={class:"sender-phone-line"},bs={class:"label-receiver-block"},ys={class:"receiver-body"},Cs={class:"receiver-name"},ks={class:"receiver-address"},ws={key:0,class:"receiver-zipcode"},$s={class:"zip-num"},_s={class:"receiver-phone"},xs={class:"portrait-meta-bottom"},Ss=["title"],As=["onClick"],Ls=["onClick"],zs=["onClick","title"],Bs={class:"label-thankyou-footer"},Is={__name:"ShippingLabelModal",props:{customers:{type:Array,default:()=>[]},addressBook:{type:Object,default:()=>({})},initialSelectedId:{type:String,default:null}},emits:["close"],setup(u){let B=null;const c=u,k=z("unprinted"),$=z("landscape"),I=z("thermal-76x130"),N=z(localStorage.getItem("manowzab_label_font_scale")||"preview"),ee=z(!1),h=z([]),E=z(""),R=z(null),te=z(zt()),K=z(!1),f=z(localStorage.getItem("manowzab_flash_include_tourism")!=="false"),ne=z(localStorage.getItem("manowzab_special_area_label")||je),A=z({}),U=_(()=>St(te.value)),me=_(()=>{const t=U.value.counts;return f.value?t.total:t.upcountry}),M=_(()=>String(ne.value||"").trim()||je),ye=_(()=>{const t=te.value,e=U.value.counts,n=At(t),a=t?.lastDiff&&(t.lastDiff.addedCount>0||t.lastDiff.removedCount>0)?` • ล่าสุดเปลี่ยน +${t.lastDiff.addedCount}/-${t.lastDiff.removedCount}`:"";return`ข้อมูลทางการ Flash Express: พื้นที่ห่างไกล ${e.upcountry} ตำบล (${e.upcountryZips} รหัส) + ท่องเที่ยวพิเศษ ${e.tourism} ตำบล (${e.tourismZips} รหัส) • ตรวจล่าสุด ${n}${a} — อัปเดตอัตโนมัติทุก 24 ชม. (คลิกเพื่อตรวจตอนนี้)`});Oe(ne,t=>{localStorage.setItem("manowzab_special_area_label",String(t||"").trim())});function se(){localStorage.setItem("manowzab_flash_include_tourism",f.value?"true":"false")}async function ve({force:t=!1}={}){if(!K.value){K.value=!0;try{const e=await Bt({force:t});if(X)return;if(e?.dataset&&(te.value=e.dataset),e?.changed&&e?.diff)S.fire({icon:"info",title:`อัปเดตพื้นที่พิเศษ Flash Express (+${e.diff.addedCount} เพิ่ม, -${e.diff.removedCount} ลบ)`,toast:!0,position:"top-end",timer:3500,showConfirmButton:!1});else if(t)if(e?.status==="fallback")S.fire({icon:"warning",title:"เชื่อมต่อ Flash Express ไม่ได้ชั่วคราว — ใช้ข้อมูลสำรองล่าสุดอยู่",toast:!0,position:"top-end",timer:2800,showConfirmButton:!1});else{const n=f.value?U.value.counts.total:U.value.counts.upcountry;S.fire({icon:"success",title:`พื้นที่พิเศษ Flash Express เป็นปัจจุบันแล้ว (${n} ตำบล)`,toast:!0,position:"top-end",timer:2200,showConfirmButton:!1})}}catch(e){console.warn("[ShippingLabelModal] Flash special areas sync warning:",e)}finally{X||(K.value=!1)}}}function Ce(){ve({force:!0})}function ke(){localStorage.setItem("manowzab_label_font_scale",N.value)}const he=_(()=>R.value?c.customers.find(t=>t.id===R.value.id)||R.value:null),v=z({name:localStorage.getItem("manowzab_sender_name")||"มะนาวแซ่บ",phone:localStorage.getItem("manowzab_sender_phone")||"095-155-5706",address:localStorage.getItem("manowzab_sender_address")||"191 หมู่3 ต.ขามใหญ่ อ.เมือง จ.อุบลราชธานี 34000",thankYouText:localStorage.getItem("manowzab_sender_thankyou")||"🙏 ขอบคุณที่อุดหนุนนะคะ ❤️"});Oe(v,t=>{localStorage.setItem("manowzab_sender_name",t.name||""),localStorage.setItem("manowzab_sender_phone",t.phone||""),localStorage.setItem("manowzab_sender_address",t.address||""),localStorage.setItem("manowzab_sender_thankyou",t.thankYouText||"")},{deep:!0});function W(t){if(!t)return 1/0;const e=new Date;e.setHours(0,0,0,0);const n=new Date(t);return n.setHours(0,0,0,0),Math.ceil((n-e)/(1e3*60*60*24))}const T=_(()=>[...c.customers.filter(e=>c.initialSelectedId&&e.id===c.initialSelectedId?!0:e&&e.status!=="done"&&e.deliveryDate&&typeof e.deliveryDate=="string"&&e.deliveryDate.trim()!=="")].sort((e,n)=>{const a=W(e.deliveryDate),l=W(n.deliveryDate);return a!==l?a-l:(e.deliveryDate||"").localeCompare(n.deliveryDate||"")})),at=_(()=>T.value.filter(t=>!t.labelPrinted).length),qe=_(()=>T.value.filter(t=>W(t.deliveryDate)===0).length),He=_(()=>T.value.filter(t=>W(t.deliveryDate)===1).length),it=_(()=>T.value.length),O=_(()=>{let t=T.value;if(k.value==="unprinted"?t=T.value.filter(e=>!e.labelPrinted):k.value==="today"?t=T.value.filter(e=>W(e.deliveryDate)===0):k.value==="pack-tonight"&&(t=T.value.filter(e=>W(e.deliveryDate)===1)),c.initialSelectedId){const e=T.value.find(n=>n.id===c.initialSelectedId);e&&!t.some(n=>n.id===c.initialSelectedId)&&(t=[e,...t])}if(E.value.trim()){const e=E.value.trim().toLowerCase();t=t.filter(n=>{const a=(n.name||"").toLowerCase(),l=(n.recipientName||"").toLowerCase(),i=(Q(n)||"").toLowerCase();return a.includes(e)||l.includes(e)||i.includes(e)})}return t}),L=_(()=>O.value.filter(t=>h.value.includes(t.id))),Ve=_(()=>L.value.filter(t=>!!Q(t)).length),Ye=_(()=>L.value.length-Ve.value),lt=_(()=>{const t=Object.create(null),e=U.value,n=f.value;for(const a of T.value){if(!a?.id)continue;const l=Y(a);t[a.id]=Lt(e,{address:l.address||"",postalCode:l.postalCode||""},{includeTourism:n})}return t});function F(t){return t?.id?lt.value[t.id]||{isSpecial:!1,needsReview:!1,reason:"",category:null,categoryLabel:""}:{isSpecial:!1,needsReview:!1,reason:"",category:null,categoryLabel:""}}function Je(t){if(!t?.id)return"";const e=Y(t);return`${t.id}::${(e.postalCode||"").trim()}::${(e.address||"").trim()}`}function we(t){const e=Je(t);return e?A.value[e]:void 0}function ze(t){return we(t)!==void 0}function q(t){if(!t?.id)return!1;const e=we(t);return e!==void 0?!!e:!!F(t).isSpecial}function V(t){return wt(t,c.addressBook)}function ge(t){return V(t)??Ke(M.value)}function Z(t){return _t({template:M.value,feeBaht:V(t)})}function ot(t){const e=F(t);if(we(t)===!0&&!e.isSpecial)return"เปิดป้ายพื้นที่พิเศษด้วยตนเอง";const n=$t(e,{labelText:M.value,labelFeeBaht:V(t)??void 0});return n?.surchargeText?`${n.zoneTypeLabel} (Flash ${n.surchargeText})`:e.categoryLabel||"พื้นที่พิเศษ"}function Be(t){const e=F(t),n=V(t),a=n!==null?` • กำหนดค่าส่งเฉพาะคนนี้ ${n} บาท`:` • ค่าส่งเริ่มต้น ${ge(t)} บาท`;return we(t)===!0&&!e.isSpecial?`เปิดป้าย ${Z(t)} ด้วยตนเอง${a}`:`${e.reason||Z(t)}${a}`}async function $e(t,e){if(!t?.id)return;const n=e===null||e==="",a=n?null:nt(e);if(!n&&a===null){S.fire({icon:"warning",title:"กรุณากรอกค่าจัดส่ง 1 - 9,999 บาท",toast:!0,position:"top-end",timer:2e3,showConfirmButton:!1});return}const l=await Tt(t,a,c.addressBook);if(!l.ok){S.fire({icon:"error",title:"บันทึกค่าจัดส่งพื้นที่พิเศษไม่สำเร็จ",toast:!0,position:"top-end",timer:2200,showConfirmButton:!1});return}const i=Ke(M.value);S.fire({icon:"success",title:l.fee!==null?`ตั้งค่าส่ง "${t.name}" เป็น ${l.fee}฿ แล้ว`:`รีเซ็ตค่าส่ง "${t.name}" เป็นค่าเริ่มต้น (${i}฿) แล้ว`,toast:!0,position:"top-end",timer:1800,showConfirmButton:!1})}function Ze(t,e){const n=String(e?.target?.value??"").trim();if(!n){$e(t,null);return}const a=nt(n);if(a===null){e?.target&&(e.target.value=String(ge(t))),S.fire({icon:"warning",title:"กรุณากรอกค่าจัดส่งเป็นตัวเลข 1 - 9,999 บาท",toast:!0,position:"top-end",timer:2e3,showConfirmButton:!1});return}a!==V(t)&&$e(t,a)}async function Ie(t){t?.id&&await It({customer:t,addressBook:c.addressBook,specialInfo:F(t),templateLabel:M.value})}function Ge(t){const e=Je(t);if(!e)return;const n=!q(t),a=!!F(t).isSpecial,l={...A.value};n===a?delete l[e]:l[e]=n,A.value=l}const Te=_(()=>L.value.filter(t=>q(t)).length),De=_(()=>L.value.filter(t=>F(t).needsReview&&!ze(t)).length),rt=_(()=>O.value.length>0&&h.value.length===O.value.length);Oe(()=>c.initialSelectedId,t=>{t?(k.value="all-requested",h.value=[t],E.value=""):(k.value="all-requested",h.value=O.value.map(e=>e.id))},{immediate:!0}),mt(()=>{c.initialSelectedId?(k.value="all-requested",h.value=[c.initialSelectedId],E.value=""):qe.value>0?G("today"):He.value>0?G("pack-tonight"):G("all-requested"),ve({force:!1})});function G(t){k.value=t,h.value=O.value.map(e=>e.id)}function dt(t){t?h.value=O.value.map(e=>e.id):h.value=[]}function ct(t){const e=h.value.indexOf(t);e>-1?h.value.splice(e,1):h.value.push(t)}async function pt(t){const e=!t.labelPrinted;try{await Me(Ae(Le,`delivery_customers/${t.id}`),{labelPrinted:e,labelPrintedAt:e?Date.now():null}),S.fire({icon:"success",title:e?`ทำเครื่องหมาย "${t.name}" พิมพ์แล้ว`:`ยกเลิกสถานะพิมพ์แล้วของ "${t.name}"`,toast:!0,position:"top-end",timer:1500,showConfirmButton:!1})}catch(n){console.error("Error updating printed status:",n)}}function ae(t){if(!t)return[];const e=t.ambiguousName?"":fe(t.name).replace(/[.#$[\]/]/g,"_"),n=t.addresses,a=c.addressBook&&c.addressBook[e]?.addresses,l=n||a;let i=[];if(Array.isArray(l)?i=l.filter(Boolean):l&&typeof l=="object"&&(i=Object.values(l).filter(Boolean)),i.length>0)return i;if(t.address&&t.address.trim()){const y=Y(t);return y&&y.address?[y]:[]}return[]}function be(t){return ae(t).length}function _e(t){if(!t)return"";const e=ae(t);if(!e||e.length===0)return"";if(t.selectedAddressId){const n=e.find(a=>a.id===t.selectedAddressId);if(n)return n.label||(n.recipientName?`${n.recipientName}`:"")}if(t.address&&t.address.trim()){const n=t.address.trim(),a=e.find(l=>l.address&&l.address.trim()===n);if(a)return a.label||(a.recipientName?`${a.recipientName}`:"")}return e[0]?.label||""}function Y(t){if(t.address)return{recipientName:t.recipientName||"",phone:t.phone||"",address:t.address||"",postalCode:t.postalCode||""};const e=t.ambiguousName?"":fe(t.name).replace(/[.#$[\]/]/g,"_");return c.addressBook&&c.addressBook[e]?c.addressBook[e]:{recipientName:"",phone:"",address:"",postalCode:""}}function ie(t){if(t.recipientName&&t.recipientName.trim())return t.recipientName.trim();const e=Y(t);return e&&e.recipientName&&e.recipientName.trim()?e.recipientName.trim():t.name}function le(t){return Y(t).phone}function Q(t){return Y(t).address}function J(t){const e=Y(t);if(e.postalCode)return e.postalCode;const n=(e.address||"").match(/\b[1-9]\d{4}\b(?!\/|\d)/);return n?n[0]:""}function Fe(t){return xt({rawAddress:Q(t)||"",recipientName:ie(t),phone:le(t),postalCode:J(t)})}function Pe(t,e=15){const n=(t?.name||"-").trim();return n.length<=e?n:n.slice(0,e).trim()+"…"}function oe(t){if(!t)return"";if(t.paymentType){const r=String(t.paymentType).trim().toLowerCase();if(r==="cod"||r==="ปลายทาง"||r==="เก็บเงินปลายทาง"||r==="เก็บปลายทาง")return"cod";if(r==="transfer"||r==="โอน"||r==="โอนเงิน")return"transfer"}const e=t.ambiguousName?"":fe(t.name).replace(/[.#$[\]/]/g,"_"),n=c.addressBook&&e?c.addressBook[e]:null;if(n&&n.paymentType){const r=String(n.paymentType).trim().toLowerCase();if(r==="cod"||r==="ปลายทาง"||r==="เก็บเงินปลายทาง"||r==="เก็บปลายทาง")return"cod";if(r==="transfer"||r==="โอน"||r==="โอนเงิน")return"transfer"}const a=ae(t),l=t.selectedAddressId?a.find(r=>r.id===t.selectedAddressId):a[0];if(l&&l.paymentType){const r=String(l.paymentType).trim().toLowerCase();if(r==="cod"||r==="ปลายทาง"||r==="เก็บเงินปลายทาง"||r==="เก็บปลายทาง")return"cod";if(r==="transfer"||r==="โอน"||r==="โอนเงิน")return"transfer"}const i=(t.note||"").toLowerCase(),y=(t.address||"").toLowerCase();return i.includes("cod")||i.includes("ปลายทาง")||i.includes("เก็บเงิน")||y.includes("cod")||y.includes("ปลายทาง")?"cod":""}function re(t){const e=oe(t);if(e==="cod"){const n=(t?.note||"").match(/(?:cod|ปลายทาง)\s*[:=]?\s*(\d+)/i);return n&&n[1]?`COD (${n[1]}฿)`:"COD"}return e==="transfer"?"โอน":"ยังไม่ระบุ"}async function Ne(t){if(!t)return;const e=oe(t),n=e==="cod"?"transfer":e==="transfer"?"cod":"transfer";t.paymentType=n;const a=Date.now(),l=t.ambiguousName?"":fe(t.name).replace(/[.#$[\]/]/g,"_"),i={[`delivery_customers/${t.id}/paymentType`]:n,[`delivery_customers/${t.id}/updatedAt`]:a,[`delivery_customers/${t.id}/labelPrinted`]:!1,[`delivery_customers/${t.id}/labelPrintedAt`]:null};l&&(i[`address_book/${l}/paymentType`]=n,i[`address_book/${l}/name`]=t.name.trim(),i[`address_book/${l}/updatedAt`]=a,c.addressBook&&c.addressBook[l]&&(c.addressBook[l].paymentType=n));const y=ae(t);if(y.length>0){const r=y.map(m=>({...m,paymentType:t.selectedAddressId&&m.id===t.selectedAddressId||y.length===1?n:m.paymentType||n}));i[`delivery_customers/${t.id}/addresses`]=r,l&&(i[`address_book/${l}/addresses`]=r)}try{await Me(Ae(Le),i),S.fire({icon:"success",title:`บันทึกรูปแบบ "${t.name}" เป็น "${n==="cod"?"COD":"โอน"}" ไว้ในประวัติลูกค้าแล้ว`,toast:!0,position:"top-end",timer:1500,showConfirmButton:!1})}catch(r){console.error("Error toggling paymentType:",r)}}function Qe(t){if(!t)return"";if(t.contactChannel){const i=String(t.contactChannel).trim().toLowerCase();if(i==="lineoa"||i==="line_oa"||i==="line-oa")return"lineoa";if(i==="phone"||i==="tel"||i==="โทร"||i==="โทรศัพท์")return"phone";if(i==="line")return"line"}const e=t.ambiguousName?"":fe(t.name).replace(/[.#$[\]/]/g,"_"),n=c.addressBook&&e?c.addressBook[e]:null;if(n&&n.contactChannel){const i=String(n.contactChannel).trim().toLowerCase();if(i==="lineoa"||i==="line_oa"||i==="line-oa")return"lineoa";if(i==="phone"||i==="tel"||i==="โทร"||i==="โทรศัพท์")return"phone";if(i==="line")return"line"}const a=ae(t),l=t.selectedAddressId?a.find(i=>i.id===t.selectedAddressId):a[0];if(l&&l.contactChannel){const i=String(l.contactChannel).trim().toLowerCase();if(i==="lineoa"||i==="line_oa"||i==="line-oa")return"lineoa";if(i==="phone"||i==="tel"||i==="โทร"||i==="โทรศัพท์")return"phone";if(i==="line")return"line"}return""}function xe(t){const e=Qe(t);return e==="lineoa"?"LineOA":e==="phone"?"โทร":e==="line"?"Line":"-"}async function Xe(t){if(!t)return;const e=Qe(t),n=e==="line"?"lineoa":e==="lineoa"?"phone":"line";t.contactChannel=n;const a=Date.now(),l=t.ambiguousName?"":fe(t.name).replace(/[.#$[\]/]/g,"_"),i={[`delivery_customers/${t.id}/contactChannel`]:n,[`delivery_customers/${t.id}/updatedAt`]:a,[`delivery_customers/${t.id}/labelPrinted`]:!1,[`delivery_customers/${t.id}/labelPrintedAt`]:null};l&&(i[`address_book/${l}/contactChannel`]=n,i[`address_book/${l}/name`]=t.name.trim(),i[`address_book/${l}/updatedAt`]=a,c.addressBook&&c.addressBook[l]&&(c.addressBook[l].contactChannel=n));const y=ae(t);if(y.length>0){const r=y.map(m=>({...m,contactChannel:t.selectedAddressId&&m.id===t.selectedAddressId||y.length===1?n:m.contactChannel||n}));i[`delivery_customers/${t.id}/addresses`]=r,l&&(i[`address_book/${l}/addresses`]=r)}try{await Me(Ae(Le),i);const r=n==="lineoa"?"LineOA":n==="phone"?"โทรศัพท์":"Line";S.fire({icon:"success",title:`บันทึกช่องทางติดต่อ "${t.name}" เป็น "${r}" เรียบร้อย`,toast:!0,position:"top-end",timer:1500,showConfirmButton:!1})}catch(r){console.error("Error toggling contactChannel:",r)}}function ut(){if(L.value.length===0)return;const t=document.getElementById("manowzab-label-print-frame");t&&t.remove();const{pageWidth:e,pageHeight:n}=st(I.value,$.value),a=document.createElement("iframe");a.id="manowzab-label-print-frame",a.style.position="fixed",a.style.left="-9999px",a.style.top="0",a.style.width=e,a.style.height=n,a.style.border="0",a.style.visibility="hidden",a.style.pointerEvents="none",a.style.zIndex="-9999",document.body.appendChild(a);const l=JSON.parse(JSON.stringify(L.value)),i=g=>JSON.stringify([We(g),Y(g).address,le(g),ie(g),J(g),re(g),xe(g),q(g),Z(g)]),y=l.map(i),r=l.map(g=>({recipient:ie(g),address:Fe(g)||"⚠️ ยังไม่มีที่อยู่จัดส่ง",zip:J(g),phone:le(g)||"-",paymentDisplay:re(g),systemName:Pe(g),contactChannelDisplay:xe(g),isSpecialArea:q(g),specialAreaLabel:Z(g)})),m=Pt({sender:v.value,labels:r,paperSize:I.value,orientation:$.value,fontScale:N.value}),de=a.contentWindow.document;de.open(),de.write(m),de.close(),B&&clearTimeout(B),B=setTimeout(async()=>{try{if(X||!a.isConnected||!a.contentWindow)return;const D=de.getElementById("label-font-link");if(D&&!D.sheet&&await Promise.race([new Promise(j=>{D.addEventListener("load",j,{once:!0}),D.addEventListener("error",j,{once:!0})}),new Promise(j=>setTimeout(j,800))]),X||!a.isConnected||!a.contentWindow)return;a.contentWindow.document?.fonts&&await Promise.race([a.contentWindow.document.fonts.ready,new Promise(j=>setTimeout(j,800))])}catch{}if(X||!a.isConnected||!a.contentWindow||(a.contentWindow.focus(),a.contentWindow.print(),!(await S.fire({title:"ได้รับฉลากครบแล้วหรือไม่",text:`ยืนยันเมื่อพิมพ์สำเร็จครบ ${l.length} ใบเท่านั้น`,showCancelButton:!0,confirmButtonText:"ครบแล้ว บันทึกว่าพิมพ์แล้ว",cancelButtonText:"ยังไม่บันทึก"})).isConfirmed||X))return;const Se=(await Promise.allSettled(l.map(async(D,j)=>{const ce=c.customers.find(Ee=>Ee.id===D.id);return!ce?.id||!Q(ce)||y[j]!==i(ce)?!1:(await yt(Ae(Le,`delivery_customers/${ce.id}`),Ee=>Ft(Ee,D,Date.now()))).committed}))).filter(D=>D.status!=="fulfilled"||!D.value).length;Se&&S.fire({icon:"warning",title:`ยังไม่ได้บันทึก ${Se} ใบ`,text:"กรุณาตรวจสอบที่อยู่และสถานะล่าสุด"}),B=null},150)}let X=!1;vt(()=>{X=!0,B&&(clearTimeout(B),B=null);const t=document.getElementById("manowzab-label-print-frame");t&&t.remove(),typeof S<"u"&&S.isVisible()&&S.close()});function ft(){if(L.value.length===0){S.fire({icon:"warning",title:"ไม่มีรายการที่เลือก",text:"กรุณาเลือกรายการลูกค้าที่ต้องการส่งออกก่อนครับ"});return}const t=m=>`"${String(m??"").replace(/"/g,'""')}"`,e=[["ลำดับ","ชื่อผู้รับ (พิมพ์บนกล่อง)","ชื่อในระบบ (CF)","รูปแบบการส่ง","เบอร์โทร","ที่อยู่","รหัสไปรษณีย์","จำนวนสินค้า","รอบส่ง","โน้ต","ผู้ส่ง","เบอร์ผู้ส่ง","ที่อยู่ผู้ส่ง","พื้นที่พิเศษ"]];L.value.forEach((m,de)=>{const g=ie(m)||"",et=le(m)||"",Se=Q(m)||"",D=J(m)||"",j=re(m),ce=q(m)?Z(m):"";e.push([de+1,t(g),t(m.name||""),t(j),t(et),t(Se),t(D),m.itemCount||0,t(m.deliveryDate||""),t(m.note||""),t(v.value.name||""),t(v.value.phone||""),t(v.value.address||""),t(ce)])});const n="\uFEFF"+e.map(m=>m.join(",")).join(`
`),a=new Blob([n],{type:"text/csv;charset=utf-8;"}),l=URL.createObjectURL(a),i=document.createElement("a"),y=new Date,r=`${y.getFullYear()}-${String(y.getMonth()+1).padStart(2,"0")}-${String(y.getDate()).padStart(2,"0")}`;i.setAttribute("href",l),i.setAttribute("download",`รายการที่อยู่จัดส่ง_130x76_${r}.csv`),document.body.appendChild(i),i.click(),document.body.removeChild(i),setTimeout(()=>URL.revokeObjectURL(l),1e3),S.fire({icon:"success",title:"ส่งออกไฟล์สำเร็จ!",html:`
      <div style="text-align: left; font-size: 0.9em; line-height: 1.6;">
        ดาวน์โหลดไฟล์ <b>.csv</b> เรียบร้อยแล้ว<br>
        สามารถนำไฟล์นี้ไปกดเปิดในแอปเครื่องพิมพ์ (ปุ่ม <b>Excel</b>) เพื่อพิมพ์สติ๊กเกอร์รวดเดียวได้เลยครับ!
      </div>
    `,confirmButtonColor:"#3b82f6"})}return(t,e)=>(d(),p("div",{class:"slm-overlay",onClick:e[25]||(e[25]=w(n=>t.$emit("close"),["self"]))},[s("div",Nt,[s("div",Et,[s("div",Ot,[e[26]||(e[26]=s("span",null,"🏷️ ใบปะหน้าพัสดุ 130x76 mm (แนวนอน)",-1)),s("span",Rt,o(L.value.length)+" รายการ",1)]),s("button",{class:"slm-close-btn",onClick:e[0]||(e[0]=n=>t.$emit("close")),title:"ปิด"},[...e[27]||(e[27]=[s("i",{class:"fa-solid fa-xmark"},null,-1)])])]),s("div",Ut,[s("div",Mt,[s("button",{class:x(["slm-filter-btn",{active:k.value==="unprinted"}]),onClick:e[1]||(e[1]=n=>G("unprinted"))}," ⏳ ยังไม่พิมพ์ ("+o(at.value)+") ",3),s("button",{class:x(["slm-filter-btn",{active:k.value==="today"}]),onClick:e[2]||(e[2]=n=>G("today"))}," 🚨 ส่งวันนี้ ("+o(qe.value)+") ",3),s("button",{class:x(["slm-filter-btn",{active:k.value==="pack-tonight"}]),onClick:e[3]||(e[3]=n=>G("pack-tonight"))}," 📦 แพ็คคืนนี้ ("+o(He.value)+") ",3),s("button",{class:x(["slm-filter-btn",{active:k.value==="all-requested"}]),onClick:e[4]||(e[4]=n=>G("all-requested"))}," 🌐 ทั้งหมดที่รอส่ง ("+o(it.value)+") ",3)]),s("div",jt,[s("div",Kt,[s("div",Wt,[e[28]||(e[28]=s("i",{class:"fa-solid fa-magnifying-glass slm-search-icon"},null,-1)),H(s("input",{type:"text","onUpdate:modelValue":e[5]||(e[5]=n=>E.value=n),class:"slm-search-input",placeholder:"🔍 ค้นหาชื่อลูกค้า / ผู้รับ (เช่น หนิง, ปิยะวาท)..."},null,512),[[pe,E.value]]),E.value?(d(),p("button",{key:0,class:"slm-clear-search",onClick:e[6]||(e[6]=n=>E.value="")},"✕")):b("",!0)]),s("div",qt,[s("button",{class:"slm-mini-btn",onClick:e[7]||(e[7]=n=>h.value=O.value.map(a=>a.id))},[...e[29]||(e[29]=[s("i",{class:"fa-solid fa-check-double"},null,-1),C(" เลือกทั้งหมด ",-1)])]),s("button",{class:"slm-mini-btn",onClick:e[8]||(e[8]=n=>h.value=[])},[...e[30]||(e[30]=[s("i",{class:"fa-solid fa-xmark"},null,-1),C(" ยกเลิกทั้งหมด ",-1)])]),s("button",{class:"slm-mini-btn highlight",onClick:e[9]||(e[9]=n=>h.value=O.value.filter(a=>!a.labelPrinted).map(a=>a.id))},[...e[31]||(e[31]=[s("i",{class:"fa-solid fa-filter"},null,-1),C(" เฉพาะที่ยังไม่พิมพ์ ",-1)])])])]),s("div",Ht,[(d(!0),p(ue,null,Re(O.value,n=>(d(),p("div",{key:n.id,class:x(["slm-cust-chip",{selected:h.value.includes(n.id),printed:n.labelPrinted,"no-address":!Q(n)}]),onClick:a=>ct(n.id),title:`คลิกเพื่อ ${h.value.includes(n.id)?"ยกเลิก":"เลือก"} ${n.name}`},[s("span",Yt,[s("i",{class:x(["fa-solid",h.value.includes(n.id)?"fa-square-check":"fa-square"])},null,2)]),s("span",Jt,o(n.name),1),n.itemCount?(d(),p("span",Zt,"("+o(n.itemCount)+" ชิ้น)",1)):b("",!0),be(n)>1?(d(),p("span",{key:1,class:"chip-multi-addr-tag",onClick:w(a=>R.value=n,["stop"]),title:`ลูกค้ารายนี้มี ${be(n)} ที่อยู่ (เลือก: ${_e(n)||"ที่อยู่นี้"}) — คลิกเพื่อเปลี่ยนที่อยู่จัดส่ง`},[e[32]||(e[32]=s("i",{class:"fa-solid fa-layer-group"},null,-1)),s("span",null,o(be(n))+" ที่อยู่",1),_e(n)?(d(),p("span",Qt,": "+o(_e(n)),1)):b("",!0)],8,Gt)):b("",!0),s("span",{class:x(["chip-payment-tag",oe(n)==="cod"?"is-cod":oe(n)==="transfer"?"is-transfer":"is-unspecified"]),onClick:w(a=>Ne(n),["stop"]),title:`รูปแบบจัดส่ง: ${re(n)} (คลิกเพื่อสลับระหว่าง โอน / COD)`},[oe(n)==="cod"?(d(),p(ue,{key:0},[C("💵 COD")],64)):oe(n)==="transfer"?(d(),p(ue,{key:1},[C("💳 โอน")],64)):(d(),p(ue,{key:2},[C("❓ ยังไม่ระบุ")],64))],10,Xt),s("span",{class:x(["chip-status-tag",n.labelPrinted?"is-printed":"is-unprinted"]),onClick:w(a=>pt(n),["stop"]),title:n.labelPrinted?"พิมพ์แล้ว (คลิกเพื่อเปลี่ยนเป็นยังไม่พิมพ์)":"ยังไม่พิมพ์ (คลิกเพื่อเปลี่ยนเป็นพิมพ์แล้ว)"},[s("i",{class:x(n.labelPrinted?"fa-solid fa-circle-check":"fa-solid fa-print")},null,2),C(" "+o(n.labelPrinted?"พิมพ์แล้ว":"ยังไม่พิมพ์"),1)],10,en),Q(n)?q(n)?(d(),p("span",{key:3,class:x(["chip-special-tag",{"has-custom-fee":V(n)!==null}]),onClick:w(a=>Ie(n),["stop"]),title:`${Be(n)} — คลิกเพื่อระบุค่าจัดส่งของคนนี้`}," 🏝️ พื้นที่พิเศษ "+o(ge(n))+"฿ ",11,nn)):F(n).needsReview?(d(),p("span",{key:4,class:"chip-review-tag",title:F(n).reason}," ⚠️ เช็กตำบล ",8,sn)):b("",!0):(d(),p("span",tn," ⚠️ รอที่อยู่ "))],10,Vt))),128)),O.value.length===0?(d(),p("div",an," ไม่พบรายชื่อในหมวดนี้ ")):b("",!0)])]),s("div",ln,[s("div",on,[e[33]||(e[33]=s("label",null,[s("i",{class:"fa-solid fa-rotate"}),C(" ทิศทาง:")],-1)),s("div",rn,[s("button",{class:x(["slm-orient-btn",{active:$.value==="landscape"}]),onClick:e[10]||(e[10]=n=>$.value="landscape")}," 🔄 แนวนอน (130x76mm) ",2),s("button",{class:x(["slm-orient-btn",{active:$.value==="portrait"}]),onClick:e[11]||(e[11]=n=>$.value="portrait")}," ↕️ แนวตั้ง (76x130mm) ",2)])]),s("div",dn,[e[35]||(e[35]=s("label",null,[s("i",{class:"fa-solid fa-scroll"}),C(" ขนาดฉลาก:")],-1)),H(s("select",{"onUpdate:modelValue":e[12]||(e[12]=n=>I.value=n),class:"slm-select"},[...e[34]||(e[34]=[s("option",{value:"thermal-76x130"},"สติ๊กเกอร์ 76 x 130 mm (มาตรฐานของคุณ)",-1),s("option",{value:"thermal-100x150"},'สติ๊กเกอร์ 100 x 150 mm (4x6")',-1),s("option",{value:"thermal-80x100"},"สติ๊กเกอร์ 80 x 100 mm",-1),s("option",{value:"a4-grid"},"กระดาษ A4 (สติ๊กเกอร์ 2 คอลัมน์)",-1)])],512),[[tt,I.value]])]),s("div",cn,[e[37]||(e[37]=s("label",null,[s("i",{class:"fa-solid fa-text-height"}),C(" ขนาดตัวหนังสือ:")],-1)),H(s("select",{"onUpdate:modelValue":e[13]||(e[13]=n=>N.value=n),class:"slm-select",onChange:ke},[...e[36]||(e[36]=[s("option",{value:"preview"},"พอดีตามพรีวิว (แนะนำ)",-1),s("option",{value:"compact"},"กะทัดรัด (ย่อ -10%)",-1),s("option",{value:"large"},"ตัวใหญ่ (+20%)",-1)])],544),[[tt,N.value]])]),s("div",pn,[s("label",{class:"slm-tourism-toggle",title:`ตรวจรวมพื้นที่ท่องเที่ยวพิเศษของ Flash Express (${U.value.counts.tourism} ตำบล เช่น ภูเก็ต สมุย กระบี่ พัทยา เกาะช้าง — มีค่าส่งเพิ่ม +30฿ ขึ้นไป)`},[H(s("input",{type:"checkbox","onUpdate:modelValue":e[14]||(e[14]=n=>f.value=n),onChange:se},null,544),[[gt,f.value]]),s("span",null,"รวมท่องเที่ยวพิเศษ ("+o(U.value.counts.tourism)+")",1)],8,un),s("button",{type:"button",class:x(["slm-sync-flash-btn",{syncing:K.value}]),disabled:K.value,onClick:Ce,title:ye.value},[s("i",{class:x(["fa-solid fa-rotate",{"slm-spin":K.value}])},null,2),s("span",null,o(K.value?"กำลังอัปเดต...":`อัปเดตพื้นที่ Flash (${me.value})`),1)],10,fn),s("button",{class:"slm-export-excel-btn",onClick:ft,title:"ส่งออกไฟล์เพื่อนำเข้าไปเปิดในแอปเครื่องพิมพ์"},[...e[38]||(e[38]=[s("i",{class:"fa-solid fa-file-excel"},null,-1),C(" ส่งออก Excel เข้าแอปปริ้นเตอร์ ",-1)])]),s("button",{class:"slm-toggle-sender-btn",onClick:e[15]||(e[15]=n=>ee.value=!ee.value)},[e[39]||(e[39]=s("i",{class:"fa-solid fa-store"},null,-1)),C(" "+o(ee.value?"ซ่อนข้อมูลร้าน":"แก้ไขข้อมูลร้านผู้ส่ง"),1)])])]),ee.value?(d(),p("div",mn,[e[40]||(e[40]=s("div",{class:"slm-sender-title"},"🏠 ข้อมูลผู้ส่งและข้อความขอบคุณ (บันทึกจำไว้ในเครื่องอัตโนมัติ)",-1)),s("div",vn,[H(s("input",{type:"text","onUpdate:modelValue":e[16]||(e[16]=n=>v.value.name=n),class:"slm-input",placeholder:"ชื่อร้าน (เช่น มะนาวแซ่บ)"},null,512),[[pe,v.value.name]]),H(s("input",{type:"text","onUpdate:modelValue":e[17]||(e[17]=n=>v.value.phone=n),class:"slm-input",placeholder:"เบอร์โทรผู้ส่ง"},null,512),[[pe,v.value.phone]]),H(s("input",{type:"text","onUpdate:modelValue":e[18]||(e[18]=n=>v.value.address=n),class:"slm-input slm-col-span",placeholder:"ที่อยู่ผู้ส่ง (บ้านเลขที่ ตำบล อำเภอ จังหวัด รหัสไปรษณีย์)"},null,512),[[pe,v.value.address]]),H(s("input",{type:"text","onUpdate:modelValue":e[19]||(e[19]=n=>v.value.thankYouText=n),class:"slm-input slm-col-span",placeholder:"ข้อความขอบคุณท้ายใบปะหน้า (เช่น 🙏 ขอบคุณที่อุดหนุนนะคะ ❤️)"},null,512),[[pe,v.value.thankYouText]]),H(s("input",{type:"text","onUpdate:modelValue":e[20]||(e[20]=n=>ne.value=n),class:"slm-input slm-col-span",placeholder:`ข้อความพื้นที่พิเศษมุมล่างซ้าย (ค่าเริ่มต้น: ${Ue(je)})`},null,8,hn),[[pe,ne.value]])])])):b("",!0),s("div",gn,[s("div",bn,[s("label",yn,[s("input",{type:"checkbox",checked:rt.value,onChange:e[21]||(e[21]=n=>dt(n.target.checked))},null,40,Cn),s("span",null,"เลือก "+o(h.value.length)+" จาก "+o(O.value.length)+" คน",1)]),L.value.length>0?(d(),p("span",kn,[s("span",wn,[e[41]||(e[41]=s("i",{class:"fa-solid fa-circle-check"},null,-1)),C(" มีที่อยู่ "+o(Ve.value),1)]),Ye.value>0?(d(),p("span",$n,[e[42]||(e[42]=s("i",{class:"fa-solid fa-circle-exclamation"},null,-1)),C(" รอที่อยู่ "+o(Ye.value),1)])):b("",!0),Te.value>0?(d(),p("span",{key:1,class:"cnt-item special",title:`พบ ${Te.value} ใบปะหน้าที่อยู่ในพื้นที่พิเศษ Flash Express (จะพิมพ์ ${M.value} ที่มุมล่างซ้าย)`},[e[43]||(e[43]=s("i",{class:"fa-solid fa-triangle-exclamation"},null,-1)),C(" พื้นที่พิเศษ "+o(Te.value),1)],8,_n)):b("",!0),De.value>0?(d(),p("span",{key:2,class:"cnt-item review",title:`มี ${De.value} รายการที่รหัสไปรษณีย์มีบางตำบลเป็นพื้นที่พิเศษ แต่ที่อยู่ยังไม่ระบุตำบล`},[e[44]||(e[44]=s("i",{class:"fa-solid fa-magnifying-glass-location"},null,-1)),C(" เช็กตำบล "+o(De.value),1)],8,xn)):b("",!0)])):b("",!0)]),s("div",Sn,[s("button",{class:"btn btn-primary slm-print-btn",onClick:ut,disabled:L.value.length===0},[e[45]||(e[45]=s("i",{class:"fa-solid fa-print"},null,-1)),C(" สั่งพิมพ์ใบปะหน้า ("+o(L.value.length)+" ใบ) ",1)],8,An)])])]),s("div",{class:x(["slm-preview-area",["paper-"+I.value,"mode-"+$.value]])},[L.value.length===0?(d(),p("div",Ln,[...e[46]||(e[46]=[s("i",{class:"fa-solid fa-box-open slm-empty-icon"},null,-1),s("div",null,"ไม่มีรายการที่เลือกพิมพ์ (กรุณาคลิกเลือกรายชื่อลูกค้าด้านบน)",-1)])])):b("",!0),(d(!0),p(ue,null,Re(L.value,n=>(d(),p("div",{key:n.id,class:x(["shipping-label-card",["label-"+I.value,$.value==="landscape"?"layout-landscape":"layout-portrait","font-scale-"+N.value]])},[be(n)>1?(d(),p("div",{key:0,class:"label-multi-addr-banner no-print",onClick:a=>R.value=n,title:"คลิกเพื่อสลับหรือเลือกที่อยู่จัดส่ง"},[s("div",Bn,[e[49]||(e[49]=s("i",{class:"fa-solid fa-layer-group"},null,-1)),s("span",null,[e[47]||(e[47]=C("มี ",-1)),s("b",null,o(be(n))+" ที่อยู่",1),e[48]||(e[48]=C(" • กำลังเลือกส่งที่: ",-1)),s("b",In,o(_e(n)||"ที่อยู่นี้"),1)])]),s("button",{class:"banner-switch-btn",type:"button",onClick:w(a=>R.value=n,["stop"])},[...e[50]||(e[50]=[s("i",{class:"fa-solid fa-arrow-right-arrow-left"},null,-1),C(" สลับ/เลือกที่อยู่ ",-1)])],8,Tn)],8,zn)):b("",!0),q(n)?(d(),p("div",{key:1,class:"label-special-fee-banner no-print",onClick:e[23]||(e[23]=w(()=>{},["stop"]))},[s("div",Dn,[s("div",Fn,[e[51]||(e[51]=s("i",{class:"fa-solid fa-triangle-exclamation"},null,-1)),s("span",null,o(ot(n)),1),V(n)!==null?(d(),p("span",Pn," กำหนดเอง ")):b("",!0)]),s("button",{class:"lsf-hide-btn",type:"button",onClick:w(a=>Ge(n),["stop"]),title:"ซ่อนป้ายพื้นที่พิเศษเฉพาะใบนี้"}," ซ่อนป้ายนี้ ",8,Nn)]),s("div",En,[e[53]||(e[53]=s("span",{class:"lsf-label"},"ค่าส่งใบนี้:",-1)),s("div",On,[(d(!0),p(ue,null,Re(Ue(kt),a=>(d(),p("button",{key:a,type:"button",class:x(["lsf-preset-btn",{active:ge(n)===a}]),onClick:w(l=>$e(n,a),["stop"]),title:`ตั้งค่าส่งพื้นที่พิเศษของ ${n.name} เป็น ${a} บาท`},o(a)+"฿ ",11,Rn))),128))]),s("label",Un,[s("input",{type:"number",inputmode:"numeric",min:"1",max:"9999",step:"5",class:"lsf-fee-input",value:ge(n),onChange:a=>Ze(n,a),onKeydown:bt(w(a=>Ze(n,a),["prevent"]),["enter"]),onClick:e[22]||(e[22]=w(()=>{},["stop"]))},null,40,Mn),e[52]||(e[52]=s("span",{class:"lsf-unit"},"฿",-1))]),V(n)!==null?(d(),p("button",{key:0,type:"button",class:"lsf-reset-btn",onClick:w(a=>$e(n,null),["stop"]),title:`รีเซ็ตกลับเป็นค่าเริ่มต้น (${Ue(Ke)(M.value)}฿)`}," ↺ ค่าเริ่มต้น ",8,jn)):b("",!0)])])):F(n).needsReview||ze(n)?(d(),p("div",Kn,[s("div",Wn,[e[54]||(e[54]=s("i",{class:"fa-solid fa-magnifying-glass-location"},null,-1)),F(n).needsReview&&!ze(n)?(d(),p("span",qn,o(F(n).reason),1)):(d(),p("span",Hn," ซ่อนป้ายพื้นที่พิเศษชั่วคราวสำหรับใบนี้ ("+o(F(n).reason)+") ",1))]),s("button",{class:"banner-special-btn",type:"button",onClick:w(a=>Ge(n),["stop"])}," ใส่ป้ายพื้นที่พิเศษ ",8,Vn)])):b("",!0),$.value==="landscape"?(d(),p("div",Yn,[s("div",Jn,[s("div",Zn,[s("div",Gn,o(v.value.name||"มะนาวแซ่บ"),1),s("div",Qn,o(v.value.address||"191 หมู่3 ต.ขามใหญ่ อ.เมือง จ.อุบลราชธานี 34000"),1),s("div",Xn,"โทร. "+o(v.value.phone||"095-155-5706"),1)]),s("div",es,[s("div",{class:"ls-meta-text system-name",title:`ชื่อลูกค้าในระบบ: ${n.name}`},[s("span",null,o(Pe(n)),1),s("span",{class:"ls-contact-tag",onClick:w(a=>Xe(n),["stop"]),title:"คลิกเพื่อสลับช่องทางติดต่อ (Line / LineOA / โทร)"}," ("+o(xe(n))+") ",9,ns)],8,ts),s("div",{class:"ls-meta-text payment-text",onClick:w(a=>Ne(n),["stop"]),title:"คลิกเพื่อสลับ โอน / COD"},o(re(n)),9,ss),q(n)?(d(),p("div",{key:0,class:"ls-special-area-tag",onClick:w(a=>Ie(n),["stop"]),title:`${Be(n)} (คลิกเพื่อระบุค่าจัดส่งพื้นที่พิเศษของคนนี้)`},o(Z(n)),9,as)):b("",!0)])]),s("div",is,[e[55]||(e[55]=s("div",{class:"ls-item-count-note"},[s("span",null,"สินค้า"),s("span",{class:"item-count-blank"}),s("span",null,"ชิ้น")],-1)),s("div",ls,[s("div",os,o(ie(n)),1),s("div",rs,o(Fe(n)||"⚠️ ยังไม่มีที่อยู่จัดส่ง (กรุณานำเข้าจาก Note หรือพิมพ์เพิ่ม)"),1),J(n)?(d(),p("div",ds,[s("span",cs,o(J(n)),1)])):b("",!0),s("div",ps," โทร "+o(le(n)||"-"),1)])])])):(d(),p("div",us,[s("div",fs,[s("div",ms,[s("div",vs,o(v.value.name||"มะนาวแซ่บ"),1),s("div",hs,o(v.value.address||"191 หมู่3 ต.ขามใหญ่ อ.เมือง จ.อุบลราชธานี 34000"),1),s("div",gs,"โทร. "+o(v.value.phone||"095-155-5706"),1)])]),s("div",bs,[e[56]||(e[56]=s("div",{class:"ls-item-count-note portrait-item-count"},[s("span",null,"สินค้า"),s("span",{class:"item-count-blank"}),s("span",null,"ชิ้น")],-1)),s("div",ys,[s("div",Cs,o(ie(n)),1),s("div",ks,o(Fe(n)||"⚠️ ยังไม่มีที่อยู่จัดส่ง (กรุณานำเข้าจาก Note หรือพิมพ์เพิ่ม)"),1),J(n)?(d(),p("div",ws,[s("span",$s,o(J(n)),1)])):b("",!0),s("div",_s," โทร "+o(le(n)||"-"),1)])]),s("div",xs,[s("div",{class:"ls-meta-text system-name",title:`ชื่อลูกค้าในระบบ: ${n.name}`},[s("span",null,o(Pe(n)),1),s("span",{class:"ls-contact-tag",onClick:w(a=>Xe(n),["stop"]),title:"คลิกเพื่อสลับช่องทางติดต่อ (Line / LineOA / โทร)"}," ("+o(xe(n))+") ",9,As)],8,Ss),s("div",{class:"ls-meta-text payment-text",onClick:w(a=>Ne(n),["stop"]),title:"คลิกเพื่อสลับ โอน / COD"},o(re(n)),9,Ls),q(n)?(d(),p("div",{key:0,class:"ls-special-area-tag",onClick:w(a=>Ie(n),["stop"]),title:`${Be(n)} (คลิกเพื่อระบุค่าจัดส่งพื้นที่พิเศษของคนนี้)`},o(Z(n)),9,zs)):b("",!0)])])),s("div",Bs,o(v.value.thankYouText||"🙏 ขอบคุณที่อุดหนุนนะคะ ❤️"),1)],2))),128))],2)]),he.value?(d(),ht(Dt,{key:0,customer:he.value,addressBook:u.addressBook,onClose:e[24]||(e[24]=n=>R.value=null)},null,8,["customer","addressBook"])):b("",!0)]))}},Ms=Ct(Is,[["__scopeId","data-v-1abefcf0"]]);export{Ms as default};
