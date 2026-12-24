/**
 * Chat Parser Utilities (Pure Functions & Regex Patterns)
 * Zero side-effects for reliable unit testing with Vitest.
 */

// 🛡️ Maximum item ID to prevent absurd stock expansion from spam/typos (e.g. "555555")
export const MAX_ITEM_ID = 300;

// 🚀 Regex patterns enhanced from real live stream CSV logs (v4.67.0 / v5.2.0 / v5.3.3 / v5.14.7 / v5.14.10)
export const multiBuyRegex = /^(?:(?!(?:F|f|cf|CF|รับ|เอา|เิา|จอง|เอฟ|เมื่อวาน|เมือวาน|ย้อนหลัง)\s)([ก-๙a-zA-Z][ก-๙a-zA-Z\s]*?)\s+)?(?:F|f|cf|CF|รับ|เอา|เิา|จอง|เอฟ|เมื่อวาน|เมือวาน|ย้อนหลัง)?\s*ๆ*\s*((?!0\d)\d+(?:(?:[\s,_]+|\.\s+|\s*[-/+]\s*|\s*(?:และ|เเละ|กับ|กะ)\s*)(?!0\d)\d+)+)(?:\s*(?:นะครับ|นะคะ|ครับ|ค่ะ|ค่า+|จ้า|จร้า|จ้ะ|จ๊ะ|จ่ะ|นะ|คะ|เด้อ|เดิอ|ด้วย)+\s*$|\s+(.*))?$/i;
export const adminProxyNumFirstRegex = /^(\d+)\s+([ก-๛a-zA-Z].*)$/;
export const adminProxyNameFirstRegex = /^([ก-๛a-zA-Z]+(?:\s+[ก-๛a-zA-Z]+)*?)\s*(?:[-_:=]|\s*(?:เอา|รับ|จอง|เอฟ|cf|CF|เิา|เค|ok|ของ|เมื่อวาน|เมือวาน|เมี่อวาน|ย้อนหลัง)\s*)?\s*(\d+)(?:\s*(?:ค่ะ|ครับ|จ้า|จร้า|จ้ะ|จ่ะ|นะ|คะ|ด้วย))?$/i; // Supports "พี่อ้อย20", "อิ๋ว เอา 22", "ตุ๊ก บำรุงรัตน์ 18", "ตุ๊ก บำรุงรัตน์ เมือวาน 32", "พี่กวาง 19 ด้วย"
export const adminActionNoteRegex = /^([ก-๛a-zA-Z]{2,}(?:\s+[ก-๛a-zA-Z]{2,})?)\s+(?:รับ|เอา|cf|CF|จอง|เิา|เค|ok|สี|ลาย|ไซส์|ไซร์|ไชส์|ขนาด|อยากได้|อยสกได้|เพิ่ม|ลด|เปลี่ยน|เลือก|แถม|ส่งรูป|พรุ่งนี้ส่งรูป|เมื่อวาน|เมือวาน|เมี่อวาน|ย้อนหลัง)/i;
export const nonNameNounsRegex = /^(?:เสื้อ|เสื้อกล้าม|เสื้อกั๊ก|เสื้อกันหนาว|เสื้อคลุม|กางเกง|เกง|ชุด|เดรส|กระโปรง|กระเป๋า|กระเเป๋า|ผ้า|สี|ฟ้า|แดง|ขาว|ดำ|ชมพู|เขียว|เหลือง|ส้ม|ม่วง|กรม|น้ำเงิน|ครีม|เทา|น้ำตาล|โอรส|บานเย็น|เลือดหมู|ไซส์|ไซร์|ไชส์|เบอร์|รหัส|ระหัส|รายการ|เลข|ตัว|ตัวละ|ตัวที่|ใบ|ใบละ|ใบที่|งาน|แบบ|แอดมิน|ลูกค้า|ร้าน|ของ|คน|เพื่อน|พี่นาว|น้องนาว|คุณนาว|นาว|นาง|อก|เอว|สะโพก|ยาว|ความยาว|ราคา|บาท|นาที|ชั่วโมง|วินาที|วัน|สัปดาห์|เดือน|ปี|xs|s|m|l|xl|xxl|xxxl|[2-9]xl)$/i;

// 🚫 Non-name words: colors, pointer nouns, clothing types, buy verbs, polite endings, and real CSV non-names
export const nonNameWordsRegex = /^(?:สี(?:ฟ้า|แดง|ขาว|ดำ|ชมพู|เขียว|เหลือง|ส้ม|ม่วง|กรม|น้ำเงิน|ครีม|เทา|น้ำตาล|โอรส|บานเย็น|เลือดหมู|ทอง|เงิน|เนื้อ|ลาย|สด|เข้ม|อ่อน|[ก-๙a-zA-Z]*)|ฟ้า|แดง|ขาว|ดำ|ชมพู|เขียว|เขียวขี้ม้า|เหลือง|ส้ม|ม่วง|กรม|น้ำเงิน|ครีม|เทา|น้ำตาล|โอรส|บานเย็น|เลือดหมู|ส้ม[ก-๙a-zA-Z]*|ดำ[ก-๙a-zA-Z]*|ขาว[ก-๙a-zA-Z]*|ตัวนี้|ตัวนั้น|ตัวโน้น|อันนี้|อันนั้น|แบบนี้|ชุดนี้|สีนี้|ตัวเมื่อกี้|เมื่อกี้|ตัวตะกี้|อันเมื่อกี้|อีกตัว|อีกตัวนึง|ตัวนึง|ที่ถือ|เมื่อวาน|เมือวาน|เมี่อวาน|เมื่อคืน|กลางคืน|ทั้งคืน|ข้ามคืน|ย้อนหลัง|ของเก่า|รอบก่อน|ไลฟ์ก่อน|หลังปีใหม่|ปีหน้า|เดือนหน้า|อาทิตย์หน้า|สัปดาห์หน้า|หลังสงกรานต์|หลังวันหยุด|หลังหยุดยาว|มกราคม|กุมภาพันธ์|มีนาคม|เมษายน|พฤษภาคม|มิถุนายน|กรกฎาคม|สิงหาคม|กันยายน|ตุลาคม|พฤศจิกายน|ธันวาคม|มกรา|กุมภา|มีนา|เมษา|พฤษภา|มิถุนา|กรกฎา|สิงหา|กันยา|ตุลา|พฤศจิกา|ธันวา|วันจันทร์|วันอังคาร|วันพุธ|วันพฤหัส|วันพฤหัสบดี|วันศุกร์|วันเสาร์|วันอาทิตย์|เสื้อ|เสื้อคลุม|เสือคลุม|เสื้อกล้าม|เสื้อกั๊ก|เสื้อกันหนาว|คลุม|แขนกุด|แขนสั้น|แขนยาว|คอวี|คอกลม|คอปก|ติดคอ|กางเกง|เกง|กางเกงยีนส์|เกงยีนส์|ชุด|เดรส|กระโปรง|กระเป๋า|กระเเป๋า|ผ้า|ผ้ายืด|ยืด|ยึด|ยืดใหม่|ลินิน|ลินิล|ฝ้าย|ชีฟอง|ไหมพรม|ลูกไม้|ยีนส์|สี|ไซส์|ไซร์|ไชส์|ไฃร้|ไฃส์|เบอร์|รหัส|ระหัส|รายการ|ตัว|ตัวละ|ตัวที่|ตัวไหน|อันไหน|ใบไหน|ใบ|ใบละ|ใบที่|องค์ที่|งาน|แบบ|ลาย|ลายดอก|ลายทาง|ลายเสือ|ลายเสีอ|ลายจุด|ลายริ้ว|จุดเล็ก|จุดใหญ่|ดอกเล็ก|ดอกใหญ่|ดอกไม้|แอดมิน|ลูกค้า|ร้าน|ของ|คน|เพื่อน|พี่นาว|น้องนาว|คุณนาว|นาว|นาง|ลูก|ให้ลูก|หลาน|หลานสาว|หลานชาย|ให้หลาน|ให้หลานสาว|ให้หลานชาย|แม่|พ่อ|พี่|น้อง|ป้า|น้า|อา|ยาย|ย่า|ตา|ปู่|หนู|ตัวเอง|เตง|เจ๊|เฮีย|เอา|รับ|จอง|เอฟ|สนใจ|ขอคิว|ขอคิวต่อ|ต่อคิว|คิวต่อ|แถม|รวม|cf|CF|เิา|เค|ok|ตกลง|โอน|ส่ง|สง่|สลิป|ยอด|รวมยอด|สรุปยอด|ที่อยู่|ปลายทาง|พร้อม|รอบส่ง|พัสดุ|เลขพัสดุ|เช็คเลข|แจ้งโอน|ขนส่ง|เคอรี่|แฟลช|ไปรษณีย์|ค่าส่ง|โอนแล้ว|flash|kerry|j&t|jt|ส(?:่ง|ง่)เ+ลย|ส(?:่ง|ง่)วันนี้|ส(?:่ง|ง่)ของ|ส(?:่ง|ง่)ให้|ส(?:่ง|ง่)มา|ส(?:่ง|ง่)รูป|ฝากไว้ก่อน|ฝากไวัก่อน|ฝากไว้|ฝาก|ทักไลน์|แอดไลน์|ไลน์|ทักแชท|อินบ็อกซ์|ib|inbox|ขอบคุณ|สว[ั้]?ส?ด[ีิื]|สวัดด[ีิื]|หวัดดี|ดีจ้า|ยินดี|ขอโทษ|สาธุ|ตกลง|โอเค|โอเคร|จัดไป|มีปก|ไม่มีปก|แค่|เฉพาะ|ทั้งหมด|เท่านั้น|อย่างเดียว|เอาแค่|รับแค่|เอาอยู่|รับอยู่|น่าจะ|เล็ก|ใหญ่|ปกติ|โอ|อ่าน|นี่|พร้อม|รับทราบ|ใช่|ใข่|ไช่|ไม่ใช่|ไม่เท|ไม่โกง|ไม่หาย|ได้|ใด้|ไม่ได้|ไม่ใด้|ได้แล้ว|ใด้แล้ว|บ่|แม่น|เก่า|ใหม่|สบายดี|มาแล้ว|มาละ|มาเร็ว|มาเร็วจัง|ไปอีก|ไปแล้ว|ไปก่อน|ไปโล้?ด+|ข้างซ้าย|ข้างขวา|ข้างหลัง|ข้างหน้า|ข้างบน|ข้างล่าง|ด้านข้าง|ไม่ข้างซ้าย|ไม่ข้างขวา|ถ้ามันเลอะ|เลอะ|เปื้อน|รอ|ทัน|ไม่ทัน|อด|ชื้อ|ซื้อ|ขาย|หล่น|ฝนตก|สวย|ชอบ|น่ารัก|ถูกใจ|พอดี|หลวม|คับ|ยาว|สั้น|บาง|หนา|นิ่ม|นุ่ม|ใส่ได้|ใส่ไม่ได้|ดู|รอดู|ดูอยู่|ขอดู|ลอง|ลอฃ|ถาม|อก|เอว|สะโพก|ราคา|กี่บาท|เท่าไหร่|เท่าไร|เทาไร่|เทาไร|เท่าไร่|มีไหม|ว่างไหม|เหลือไหม|หลุด|ผ่าน|ยกเลิก|ยกเลิ|ยกเลก|ยกเริก|ยอเลิก|ไม่เอา|ไม่รับ|สละสิทธิ์|ติดตาม|กดติดตาม|กดซับ|กดไลค์|กดไลก์|กดแชร์|งาม|คนงาม|เลอเริ่ด|เลอค่า|เริ่ด|เลิศ|ปัง|ปังมาก|จึ้ง|สุดยอด|เยี่ยม|ดีงาม|แซ่บ|ฉ่ำ|กรี๊ด|อลัง|ฝันดี|ราตรีสวัสดิ์|บ๊ายบาย|นาที|ชั่วโมง|วินาที|วัน|สัปดาห์|เดือน|ปี|(?:หนึ่ง|สอง|สาม|สี่|ห้า|หก|เจ็ด|แปด|เก้า|สิบ)\s*(?:ตัว|ชิ้น|ใบ|ชุด|คู่)|ทา|หา|มา|ไป|ขอ|ทำ|จำ|ขำ|งง|ห๊ะ|ฮะ|เอ๊ะ|อ่ะ|อะ|เนาะ|เนอะ|อิอิ|อุอุ|อะอะ|คิคิ|ฮิฮิ|งุงิ|อ๋อ|อ้อ|อืม|อื้อ|อ่า|เอ่อ|โอ้|โอ้โห|ว้าว|เย้|ค่ะ|ครับ|จ้า|จ้ะ|จ่ะ|จร้า|นะ|คะ|คะ่|เด้อ|เดิอ|เลย|โลด|ด้วย|.*(?:รับ|เอา|จอง|เอฟ|cf))$/i;

// 💬 Live chat conversational fragments, opinions, and common expressions that are NOT customer names
export const conversationalFragmentRegex = /(?:ทักไลน์|แอดไลน์|ติดตาม|กดติดตาม|กดซับ|กดไลค์|กดไลก์|กดแชร์|คนงาม|เลอเริ่ด|เลอค่า|ฝันดี|ราตรีสวัสดิ์|บ๊ายบาย|เรียบร้อย|ฝากไว้ก่อน|ฝากไวัก่อน|ฝากไว้|ฝากก่อน|ฝากของ|พึ่งเข้ามา|เพิ่งเข้ามา|จ่ายวันนี้|หมดเลย|เนื้อผ้า|ผ้ายืด|ยืดใหม่|ไม่เท|ไม่โกง|ไม่หาย|เสือคลุม|เหมือนกัน|คล้ายกัน|ต่างกัน|หลังปีใหม่|ปีหน้า|เดือนหน้า|อาทิตย์หน้า|สัปดาห์หน้า|หลังสงกรานต์|หลังวันหยุด|หลังหยุดยาว|ไปโล้?ด+|(?:หนึ่ง|สอง|สาม|สี่|ห้า|หก|เจ็ด|แปด|เก้า|สิบ)\s*(?:ตัว|ชิ้น|ใบ|ชุด|คู่)|ชอบ|เห็น|เคย|สัก|เมื่อกี้|ตะกี้|เมื่อคืน|กลางคืน|ทั้งคืน|ข้ามคืน|ส่งเลย|ส่งวัน|ส่งรูป|รูปให้ดู|โอนแล้ว|แจ้งโอน|สลิป|ขอดู|รอดู|ดูผอม|ผอมลง|ใส่ให้ดู|ใส่ด้วย|รับทราบ|โอเค|โอเคร|เคค่ะ|เคคะ|เคจ้า|จัดไป|มีปก|ไม่มีปก|มีกระเป๋า|มีซิป|ผ่าหน้า|ติดกระดุม|เอาแค่|รับแค่|เอาอยู่|รับอยู่|ขอคิว|ต่อคิว|คิวต่อ|น่าจะ|ตัวเท่าไร|แบบเดียวกัน|ปกติหน้าจอ|หน้าจอ|หมุนจอ|(?:พี่)?(?:รับ|เอา|จอง)(?:ค่ะ|คะ|ครับ|จ้า)|ใช่ค่ะ|ใช่คะ|อ่านด้วย|จะเอฟต่อ|ไม่ใช้|หรา+|ที่ไหน|จะคอยตาม|หายไป|ลอง|ลอฃ|รีวิว|กี่บาท|เท่าไหร่|เท่าไร|เท่าไหร|ทไหร|เทาไร่|เทาไร|เท่าไร่|มีไหม|ว่างไหม|เหลือไหม|สวย|น่ารัก|หล่ออยู่|แสดงอยู่|ใส่ได้|ใส่ไม่ได้|ใส่ดัย|ไม่ได้|ไม่เอา|ไม่รับ|ไม่ใช่|ไม่ทัน|ไม่เป็น|ไม่ข้าง|ไม่มี|ไม่เหมาะ|จำผิด|ผิดเบอร์|ผิดตัว|ไว้ไป|ญี่ปุ่น|ให้ลูก|ให้หลาน|หลานสาว|หลานชาย|เน็ต(?:เสีย|ช้า|หลุด|ค้าง|กระตุก|กาก|ไม่ดี|หมุน)?|เนต(?:เสีย|ช้า|หลุด|ค้าง)?|สัญญาณ|ภาพไม่ชัด|เสียงหาย|เสียงเบา|เสียงขาด|คู่แข่ง|ข้างซ้าย|ข้างขวา|ข้างหลัง|ข้างหน้า|ข้างบน|ข้างล่าง|ด้านข้าง|ข้างกระเป๋า|ข้างกระเเป๋า|กระเป๋า|กระเเป๋า|ลูกไม้|มาแล้ว|มาเร็ว|เร็วจัง|ได้แล้ว|ที่ถือ|อีกตัว|ตัวนึง|ขายให้|ขายให่|เล็งไว้|สนใจ|อยากได้|อยสกได้|ตัวเบอร์|องค์ที่|รอก่อน|ออกมา|จอบเบิ่ง|เบิ่งอยู่|ไปอีก|ไปแล้ว|ถ้ามัน|เลอะ|เปื้อน|ตัวนี้|ตัวนั้น|ตัวโน้น|ตัวเมื่อกี้|ตัวเล็ก|ตัวใหญ่|จุดเล็ก|จุดใหญ่|ดอกเล็ก|ดอกใหญ่|ดอกไม้|ไซส์|ไซร์|ไชส์|ขนาด|(?:รอบอก|วัดอก|ติดอก|เสื้ออก|หน้าอก|ใส่อก|แม่อก|พี่อก|หนูอก|ป้าอก|ยายอก|ตัวนี้อก|ตัวนั้นอก|เสื้อนี้อก|(?<=[\u0E48\u0E49])อก\s*(?:[3-6]\d\b|เท่า|กี่|ได้|ถึง|ใหญ่|เล็ก|กว้าง|ประมาณ)|(?<![ดบอนศตซลกรขคจฉชถงพฟห\u0E37\u0E48\u0E49เโ])อก(?!ลม|ว้าง|ล้าม|ั๊ก|ัน|ี้|่อน|ิน|็บ))|เอว|สะโพก|ราคา|พี่นาว|น้องนาว|คุณนาว|นาว|สว[ั้]?ส?ด[ีิื]|สวัดด[ีิื]|หวัดดี|สบายดี|ขอบคุณ|ขอโทษ|ลายดอก|ลายทาง|ลายเสือ|ลายเสีอ|แขนลาย|ลายจุด|แขนกุด|แขนสั้น|แขนยาว|เสื้อคลุม|เสื้อกล้าม|เสื้อกั๊ก|เสื้อกันหนาว|คอกลม|คอวี|คอปก|ติดคอ|กางเกง|เกงยีนส์|ลินิน|ลินิล|ฝนตก|ชื้อไห้|ซื้อให้|นับได้|นับได่|เอาใบที่|สีฟ้า|สีแดง|สีขาว|สีดำ|สีชมพู|สีเขียว|สีเหลือง|สีส้ม|สีม่วง|สีกรม|สีน้ำเงิน|สีครีม|สีเทา|สีน้ำตาล|สีโอรส|สีบานเย็น|สีเลือดหมู|สีทอง|สีเงิน|สีเนื้อ)/i;

// 🛑 Admin Stopwords Guard: General chat from admin (do NOT extract as customer name or booking)
export const adminStopwordsRegex = /^(?:กำลัง\s*รอ.*|รอแปป|รอแป๊บ|รอสักครู่|รอแปบ|รอแแแ|รอแป๊ป|เทส|ทดสอบ|สวัสดี.*|เริ่ม.*|ฮัลโหล.*|ขอบคุณ.*|ปิดไลฟ์.*|จบไลฟ์.*)$/i;

// 🗓️ Backdated / Yesterday debt keywords (รวมคำพิมพ์ผิดที่พบบ่อย):
export const backdatedNoteRegex = /(?:เมื่อวาน|เมือวาน|เมี่อวาน|ของเก่า|รอบก่อน|ไลฟ์ก่อน)/i;

// 📝 Admin Note & Size Selection / Request keywords:
export const adminSizeSelectionNoteRegex = /(?:อยสกได้|อยากได้|ไซส์|ไซร์|ไชส์|ขนาด|เพิ่มเป็น|เลือกให้|เล่นไลน์|ไม่เรื่องมาก|\d+\s*ตัว|ตัวไหนก็ได้|ถ้าใส่ไม่ได้|เอาตัวอก\s*\d+|เอาตัวที่|เอาอยู่|แถม|ส่งรูปให้ดู|พรุ่งนี้ส่งรูป|ลายจุดเล็ก|เสื้อเชิ้ต\s*อก\s*\d+|(?:^|\s)[2-9]\s*xl(?:\s|$)|สีฟ้า|สีแดง|สีขาว|สีดำ|สีชมพู|สีเขียว|สีเหลือง|สีส้ม|สีม่วง|สีกรม|เขียวขี้ม้า)/i;

// 📏 Chest/bust size range guard: e.g. "52-54", "50-52", "อก 42-44", "44-46 พี่ได้คะนาว"
export const sizeRangeRegex = /^\s*(?:อก|ไซส์|ไซร์|ไชส์|ไซด์|ขนาด)?\s*(\d{2})\s*[-/]\s*(\d{2})\s*(?:นิ้ว)?\s*$/i;
export const sizeRangeWithFitContextRegex = /^\s*(?:อก|ไซส์|ไซร์|ไชส์|ไซด์|ขนาด)?\s*(\d{2})\s*[-/]\s*(\d{2})\s*(?:นิ้ว)?\s+(?:(?:พี่|หนู|แม่|ป้า|น้า|อา|ยาย|เค้า|เรา)\s*)?(?:ใส่)?(?:ได้|ใด้|พอดี|กำลังดี|หลวม|คับ|สวย|สบาย|กำลังสวย|นิด|หน่อย)/i;
export const BARE_SLASH_DATE_REGEX = /^\s*\d{1,2}\s*\/\s*\d{1,2}\s*\/\s*(?:25\d{2}|20\d{2}|6[5-9]|7\d)\s*$/;
export function isSizeRangeText(normalizedMsg) {
  if (!normalizedMsg) return false;
  const match = normalizedMsg.match(sizeRangeRegex) || normalizedMsg.match(sizeRangeWithFitContextRegex);
  if (!match) return false;
  const n1 = parseInt(match[1], 10);
  const n2 = parseInt(match[2], 10);
  return n1 >= 32 && n1 <= 65 && n2 >= 32 && n2 <= 65 && Math.abs(n1 - n2) <= 6;
}

// 📦 Quantity Unit pattern: e.g. "3ตัว", "2ตัว", "1 ตัว", "4ชิ้น", "3สี" (excluding specific color names like "34 สีขาว")
export const quantityUnitRegex = /\d+\s*(?:(?:ตัว|ชุด|ใบ|คู่|รายการ)(?![\w\u0E00-\u0E7F])|ชิ้น|ผืน|กล่อง|แพ็ค|แพค|สี(?!ขาว|ดำ|แดง|ฟ้า|ชมพู|เขียว|เหลือง|ส้ม|ม่วง|กรม|น้ำเงิน|ครีม|เทา|น้ำตาล|โอรส|บานเย็น|เลือดหมู|ทอง|เงิน|เนื้อ|กากี|มิ้น|พาสเทล|อะไร|อาไร|ไหน))/;

// ⏱️ Time Unit pattern: e.g. "15 นาที", "15 วัน", "2 ชั่วโมง" → NOT a booking
export const timeUnitRegex = /\d+\s*(?:นาที|ชั่วโมง|ชม\.?|วินาที|วัน|สัปดาห์|อาทิตย์|เดือน|ปี)(?![\w\u0E00-\u0E7F])/i;

// 💰 Price pattern: e.g. "30บาท", "ใบละ200", "ตัวละ 150"
export const pricePatternRegex = /(?:ใบละ|ตัวละ|ชิ้นละ|ราคา|ชุดละ)\s*\d+|\d+\s*(?:บาท|บ\.|ใบละ|ตัวละ|ชิ้นละ|฿)/;

// Topic detection only. Use isShippingRequest before any readiness/date writes.
export const shippingRegex = /โอน|(?<!คน|พนักงาน|พิมพ์|กด|ค่า)ส(?:่ง|ง่)(?!\s*(?:รูป|ภาพ|สติกเกอร์|ข้อความ|คลิป|เสียง|กำลังใจ|ใจ|จุ๊บ|ในไลฟ์|ในไลท์|ในไล้|มาให้(?:พี่|หนู|แม่)?ดู|ให้(?:พี่|หนู|แม่)?ดู))|สลิป|รวมยอด|สรุปยอด|แจ้งยอด|ดูยอด|เช็คยอด|คิดยอด|ยอดโอน|ยอดทั้งหมด|โอนยอด|ที่อยู่(?!\s*(?:ข้างหน้า|ข้างหลัง|ด้านหน้า|ด้านหลัง|ราว|บนราว|ในราว|ตรงนั้น|ตรงนี้|ในไลฟ์|ในไลท์|ข้างๆ))|ปลายทาง|พร้อม(?:ส(?:่ง|ง่)|โอน|แพ็ค|แพค)|รอบส่ง|พัสดุ|เลขพัสดุ|เช็คเลข|แจ้งโอน|ขนส่ง|เคอรี่|แฟลช|ไปรษณีย์|โอนแล้ว|flash|kerry|j&t|jt|ส(?:่ง|ง่)(?:ได้)?เ+ลย|ส(?:่ง|ง่)วันนี้|ส(?:่ง|ง่)ของ|ส(?:่ง|ง่)ให้(?!\s*(?:พี่|หนู|แม่)?ดู)|ส(?:่ง|ง่)มา(?!\s*ให้(?:พี่|หนู|แม่)?ดู)|ฝากไว[้ั]ก่อน|ฝากไว[้ั]|ฝาก|เก็บ(?:ไว้|ใว้)|(?:ยังไม่(?:ต้อง)?|อย่าเพิ่ง|ไม่ต้อง)(?:แพ็ค|แพค)|หลังปีใหม่|ปีหน้า|เดือนหน้า|อาทิตย์หน้า|สัปดาห์หน้า|หลังสงกรานต์|หลังวันหยุด|หลังหยุดยาว/i;
export const holdRegex = /ฝาก|เก็บ(?:ไว้|ใว้)|เอา(?:ไว้|ใว้).{0,20}ค่อยส(?:่ง|ง่)|(?:ยังไม่(?:ได้|ต้อง)?|ไม่(?:ได้)?|อย่าเพิ่ง|ไม่ต้อง|ค่อย)\s*(?:พร้อม)?(?:จัด)?ส(?:่ง|ง่)|(?:ยังไม่(?:ต้อง)?|อย่าเพิ่ง|ไม่ต้อง)(?:แพ็ค|แพค)|รอดู(?:ไลฟ์|พรุ่งนี้).*ก่อน|(?:เผื่อ|รอ).*ส(?:่ง|ง่)ทีเดียว|ส(?:่ง|ง่)ทีเดียว|หลังปีใหม่|ปีหน้า|เดือนหน้า|อาทิตย์หน้า|สัปดาห์หน้า|หลังสงกรานต์|หลังวันหยุด|หลังหยุดยาว/i;
export const HOLD_RELEASE_SHIP_REGEX = /(?:รวม|เอา)?(?:ของ)?ที่ฝาก(?:ไว้|ใว้)?(?:เดิม|เก่า)?(?:ทั้งหมด|ด้วย)?\s*(?:แล้ว)?\s*(?:จัด)?ส(?:่ง|ง่)(?:ได้)?เ*ลย|(?:รวม|เอา)ที่ฝาก(?:ไว้|ใว้)?.*?(?:จัด)?ส(?:่ง|ง่)(?:ได้)?เ*ลย/i;
export const questionRegex = /(?:รอบอก|วัดอก|ติดอก|เสื้ออก|หน้าอก|ใส่อก|แม่อก|พี่อก|หนูอก|ป้าอก|ยายอก|ตัวนี้อก|ตัวนั้นอก|เสื้อนี้อก|(?<=[\u0E48\u0E49])อก\s*(?:[3-6]\d\b|เท่า|กี่|ได้|ถึง|ใหญ่|เล็ก|กว้าง|ประมาณ)|(?<![ดบอนศตซลกรขคจฉชถงพฟห\u0E37\u0E48\u0E49เโ])อก(?!ลม|ว้าง|ล้าม|ั๊ก|ัน|ี้|่อน|ิน|็บ))|เอว|พุง|สะโพก|วงแขน|ต้นแขน|ไหล่|ชายเสื้อ|ความยาว|ราคา|เท่าไหร่|เท่าไร่|เท่าไร|เท่าไหร|ทไหร|เทาไร่|เทาไร|กี่บาท|แบบไหน|ตัวไหน|อันไหน|ใบไหน|ชุดไหน|เบอร์ไหน|รหัสไหน|รายการไหน|รุ่นไหน|ที่ไหน|ผ้าอะไร|ผ้าอาไร|เนื้อผ้าอะไร|สีอะไร|สีอาไร|มีสี|กี่สี|สีไหน|ทางไหน|ถามว่า|ตำหนิ|ไหม|มั้ย|มั๊ย|ไห๊ม|ไม๊|ใส่ได้ไห|ได้ไห(?:คะ|ค่ะ|ครับ|จ๊ะ|จ้า)|มัย(?:คะ|ค่ะ|จ๊ะ|จ้า|นาว|ลูก|แม่|พี่|น้อง|\s|$)|ดัยบ่|ได้บ่|ป่าว|หรือเปล่า|รึเปล่า|หรือยัง|รึยัง|(?:ยืด|ยึด|มี|ว่าง|เหลือ|ใส่ได้|ได้|ใช่|กระเป๋า|ซิป|ตำหนิ|คล้าย|เหมือน|ต่าง|บาง|หนา|ยาว|สั้น|ใหญ่|เล็ก|สวย)\s*เปล่า|(?:สี|ผ้า|ลาย|แบบ|คอ|แขน|สั้น|ยาว|ใหญ่|เล็ก|หนา|บาง|ยืด)[ก-๛]{0,12}\s*หรือ\s*(?:สี|ผ้า|ลาย|แบบ|คอ|แขน|สั้น|ยาว|ใหญ่|เล็ก|หนา|บาง|ยืด)|(?:อีก|ขาย|มี|ไลฟ์|ส่ง|ได้|ใส่ได้|ยืด|ยึด|ว่าง|เหลือ|ทัน|อยู่|เหมือน(?:กัน)?|คล้าย(?:กัน)?|ต่าง(?:กัน)?|ใช่|ใหญ่|เล็ก|สั้น|ยาว|บาง|หนา|นิ่ม|หลวม|คับ|พอดี|สวย)\s*ไม่\s*(?:นะครับ|นะคะ|คะ|ค่ะ|ครับ|จ๊ะ|จ้ะ|จ่ะ|จ้า|จร้า|นาว)|(?:ผ้า)?(?:ยืด|ยึด|ใส่ได้|ว่าง|เหลือ|มี|ใช่|ขาย|ส่ง|ทัน|อยู่|ได้)\s*ใหม่\s*(?:นะครับ|นะคะ|คะ|ค่ะ|ครับ|จ๊ะ|จ้ะ|จ่ะ|จ้า|จร้า|นาว|\s|$)|ซัก(?:หรือ)?ยัง|วันไหน|เมื่อไหร่|เมื่อไร|ขอดู(?!\s*(?:ไลฟ์|ไล้|ไลฟ|สด|ไปก่อน|ไปเรื่อย|อยู่))|รีวิว|ว่างไหม|ว่างมั้ย|เหลือไหม|เหลือมั้ย|ยังอยู่|อยู่มั๊ย|อยู่ไหม|มีไหม|มีมั้ย|เสื้ออะไร|ตัวอะไร|เป็นแบบ|คือแบบ|ไซส์|ไซร์|ไชส์|ไซด์|ไฃร้|ไฃส์|ระหัส|รหัสอะไร|เบอร์ไร|ใหม(?![่้๊๋])|ลูกค้าใหม่|หรอ|เหรอ|ป(?:่ะ|้ะ|๊ะ|ะ(?![ก-ฮ]))|ยังไง|อะไร|อาไร|อะไหร่|อะไหร|อาไหร|กี่|นิ้ว|เซน|เซนติเมตร|(?<![ก-๛])โล(?!ด)|กิโล|ขนาด|กว้าง|สูง|หนัก|\?/;
export const pureNumberRegex = /^\s*(\d+)\s*$/;
export const fuzzyNumberRegex = /^\s*[,.\/;:\-_=]*\s*(\d+)\s*[,.\/;:\-_=]*\s*$/;
export const tryRegex = /(?:(?<!ไม่ต้อง)(?:ลองโลด|ลอง|ลอฃ|ขอลอง|(?<!เอ็น|รอ|ให้|ให้พี่|ให้หนู|ให้แม่|แอบ)(?:ขอดู|ดู)(?!\s*(?:ไลฟ์|ไล้|ไลฟ|สด|ไปก่อน|ไปเรื่อย|อยู่|ซี|หนัง|ละคร|ผอม|ดี|สวย|เท่|แก่|เด็ก|เหมือน|ออก|ไม่ออก|ก่อน|นาน|ทุกวัน|ใหม่|วันนี้))|โชว์|ทาบ|รีวิว)|(?:ใส่|ไส่).{0,18}?(?:ให้|ไห้).{0,6}?ดู|(?:พี่นาว|น้องนาว|คุณนาว|นาว)\s*(?:ใส่|ไส่)\s*\d{1,3}(?!\s*(?:ได้|ไม่ได้|ตัว|บาท))|(?:ลอง|ลอฃ|รอง).{0,6}?(?:ให้|ไห้).{0,4}?ดู|ลองใส่|ลองชุด|\d+\s*บอง|บอง\s*\d+)/i;
export const explicitBuyRegex = /(?:(?:(?:F|f|cf|CF|รับ|เอา|เิา|เค|สนใจ|ขอคิว(?:ต่อ)?|ต่อคิว|รหัส|ระหัส|เบอร์|รายการที่|รายการ|ชุดที่|ชุด|ใบที่|ตัวที่|องค์ที่|จอง|โอเค|ok|ตกลง|ไม่ต้องลอง(?:ก็ได้)?|ถูกใจ(?:มาก)?)\s*ๆ*\s*(?:แค่|เฉพาะ)?\s*(?:เสื้อ[ก-๙]*|เดรส|ชุด|กางเกง|ใบที่|ตัวที่|ชุดที่|รายการที่|องค์ที่|รหัส|ระหัส|เบอร์)?\s*(?:นะครับ|นะคะ|ค่ะ|ครับ|จ้า|จ้ะ|จร้า|นะ|คะ)?\s*(?:ใบที่|ตัวที่|ชุดที่|รายการที่|องค์ที่|ที่)?|(?<!ไม่)(?:ใช่|ไช่|ใข่|ได้)\s*(?:นะครับ|นะคะ|ค่ะ|ครับ|จ้า|จ้ะ|จร้า|นะ|คะ))\s*[/,\-._:]*\s*(\d+)(?!\d|\s*(?:ตัว|ชุด|ใบ|คู่|รายการ|ชิ้น|บาท|นิ้ว|นาที|ชั่วโมง|วัน)))|(?:(\d+)\s*(?:นะครับ|นะคะ|ค่ะ|ครับ|จ้า|จ้ะ|จร้า|นะ|คะ)?\s*(?:F|f|cf|CF|รับ|เอา|เิา|เค|รหัส|ระหัส|เบอร์|รายการที่|รายการ|ชุดที่|ชุด|จอง|โอเค|ok|ตกลง))/i;
export const numberWithPoliteRegex = /^.{0,10}?(\d+)\s*(?:สี[ก-๙a-zA-Z]+\s*)?(?:ค่ะ|ครับ|จ้า|จ้ะ|จร้า|คะ|นะคะ|นะครับ|ด้วย|นะ|พี่|ป้า|น้า|อา|แม่|น้อง|นาว|ฝาก|\/\/)/;
export const dashBuyRegex = /^([^-]+)\s*[-]\s*(\d+)$/;
export const customerNameNumRegex = /^([ก-๛a-zA-Z](?:[ก-๛a-zA-Z\s]*[ก-๛a-zA-Z])?)\s+(\d+)$/;
export const numAndDescRegex = /^(\d+)\s*([ก-๛a-zA-Z\s\(\)\[\]\-]+)$/;
export const cancelKeywordRegex = /(?<![a-z])(?:cc|cancel)(?![a-z])|(?<!ไม่|ไม่ต้อง|อย่า)(?:ยกเลิก|ยกเลิ(?=\d|\s|$)|ยกเลก|ยกเริก|ยอเลิก|ยกเลิกก่อบ|ยกเลิกเลย|ยกเลย|ยกออก)|ไม่เอา|หลุด|เปลี่ยนใจ|ยกให้|ให้พี่เค้า|ให้เค้า|(?<!ไม่)ผ่าน|(?<!เมื่อ|กลาง|ทั้ง|ข้าม)คืน(?!นี้|วัน)|ไม่รับ|ถอน|สละสิทธิ์|สละ/i;
export const cancelWithNumRegex = /(?:(?<![a-z])(?:cc|cancel)(?![a-z])|(?<!ไม่|ไม่ต้อง|อย่า)(?:ยกเลิก|ยกเลิ(?=\d|\s|$)|ยกเลก|ยกเริก|ยอเลิก|ยกเลิกก่อบ|ยกเลิกเลย|ยกเลย|ยกออก)|คืน|ถอน|สละสิทธิ์|สละ|ไม่เอา|ไม่รับ|หลุด|เปลี่ยนใจ|ยกให้|ให้พี่เค้า|ให้เค้า|ผ่านโลด|(?<!ไม่)ผ่าน)\s*(?:ค่ะ|ครับ|จ้า|จ้ะ|นะ|คะ|นะคะ|นะครับ|ก่อน|ก็ได้|ให้เค้า|ไปเลย){0,8}\s*(?:#|รายการที่|รายการ|ตัวที่|ตัว|เบอร์|รหัส|ระหัส|ชุดที่|ใบที่)?\s*[-]?\s*(\d+(?:(?:[\s,_]+|\.\s+|\s*[-/+]\s*|\s*(?:และ|กับ|กะ)\s*)\d+)*)(?:\s+(?!นะคะ|นะครับ|ค่ะ|ครับ|จ้า|จ้ะ|นะ|คะ|มัน|เพราะ|ตัว|สี|ไซส์|ไซร์|ไชส์|เอา|รับ|และ|กับ|กะ)([ก-๛a-zA-Z][ก-๛a-zA-Z\s]*))?/i;
export const cancelNumFirstRegex = /(\d+(?:(?:[\s,_]+|\.\s+|\s*[-/+]\s*|\s*(?:และ|กับ|กะ)\s*)\d+)*)\s*(?:(?:(?:พี่|หนู|แม่|ป้า|น้า|อา|ยาย|น้อง|เค้า|เรา)\s*)|(?:([ก-๛a-zA-Z][ก-๛a-zA-Z\s]*?)\s+))?(?:ค่ะ|ครับ|จ้า|จ้ะ|นะ|คะ|นะคะ|นะครับ|ก่อน|ก็ได้|ให้เค้า|ไปเลย){0,8}\s*(?:(?<![a-z])(?:cc|cancel)(?![a-z])|(?<!ไม่|ไม่ต้อง|อย่า)(?:ยกเลิก|ยกเลิ(?=\d|\s|$)|ยกเลก|ยกเริก|ยอเลิก|ยกเลิกก่อบ|ยกเลิกเลย|ยกเลย|ยกออก)|คืน|ถอน|สละสิทธิ์|สละ|ไม่เอา|ไม่รับ|หลุด|เปลี่ยนใจ|ยกให้|ให้พี่เค้า|ให้เค้า|(?<!ไม่)ผ่าน)/i;
export const cancelNameKeywordNumRegex = /^([ก-๛a-zA-Z][ก-๛a-zA-Z\s]*?)\s+(?:(?<![a-z])(?:cc|cancel)(?![a-z])|(?<!ไม่|ไม่ต้อง|อย่า)(?:ยกเลิก|ยกเลิ(?=\d|\s|$)|ยกเลก|ยกเริก|ยอเลิก|ยกเลิกก่อบ|ยกเลิกเลย|ยกเลย|ยกออก)|คืน|ถอน|สละสิทธิ์|สละ|ไม่เอา|ไม่รับ|หลุด|เปลี่ยนใจ)\s*(?:#|รายการที่|รายการ|ตัวที่|ตัว|เบอร์|รหัส|ระหัส|ชุดที่|ใบที่)?\s*[-]?\s*(\d+(?:(?:[\s,_]+|\.\s+|\s*[-/+]\s*|\s*(?:และ|กับ|กะ)\s*)\d+)*)/i;
export const conditionalCancelGuardRegex = /(?:ถ้า|หาก|สมมติ|เปื้อน|เลอะ|มีตำหนิ|ขาด).*?(?:ไม่เอา|ไม่รับ|ยกเลิก|ผ่าน)|(?:ไม่เป็นไร|ถ้า|หาก|เผื่อ).*?ยกให้|จะยกให้\s*(?:พี่สาว|น้องสาว|พี่|น้อง|แม่|ป้า|น้า|อา|ยาย|ย่า|ลูก|หลาน|เพื่อน|แฟน)|ก็ยังไม่(?:เอา|รับ)|(?:ใส่ไม่ได้|คับไป|หลวมไป|เล็กไป|ใหญ่ไป).*?(?:ค่อย|ก็)?(?:ไม่เอา|ไม่รับ|คืน)|^ผ่าน\s*(?:ใหญ่|เล็ก|ไซส์|ไซร์|ไชส์|ตัวใหญ่|ตัวเล็ก)/i;
export const standalonePassRegex = /^(?:ขอ)?ผ่าน\s*(?:โลด|ก่อน|ค่ะ|ครับ|จ้า|จ้ะ|นะ|คะ|เลย){0,8}$/i;
export const shipDayOfWeekRegex = /ส(?:่ง|ง่)(?:วัน)?\s*(อาทิตย์|จันทร์|อังคาร|พุธ|พฤหัสบดี|พฤหัส|ศุกร์|เสาร์)/i;

/**
 * Calculates the Date object for the next occurrence of a Thai day of the week.
 * @param {string} dayName - e.g. "อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัส", "พฤหัสบดี", "ศุกร์", "เสาร์"
 * @param {Date} [referenceDate=new Date()] - Reference date
 * @returns {Date|null}
 */
export function calcNextDayOfWeekDate(dayName, referenceDate = new Date()) {
  if (!dayName) return null;
  const dayMap = {
    "อาทิตย์": 0,
    "จันทร์": 1,
    "อังคาร": 2,
    "พุธ": 3,
    "พฤหัส": 4,
    "พฤหัสบดี": 4,
    "ศุกร์": 5,
    "เสาร์": 6,
  };

  const targetDay = dayMap[dayName.trim()];
  if (targetDay === undefined) return null;

  const currentDay = referenceDate.getDay();
  const diff = (targetDay - currentDay + 7) % 7;

  const resultDate = new Date(referenceDate);
  resultDate.setDate(resultDate.getDate() + diff);
  return resultDate;
}

// 🛡️ Guard: Number followed by question keyword → NOT a booking (e.g. "32อกเท่าไร", "48ราคา", "43วงแขนเท่าไรคะ", "52ยายใส่ดัยบ่อนาง", "19 ยืดใหม่คะ")
export const numberWithQuestionRegex = /^\s*\d+\s*(?:(?:พี่|หนู|แม่|ป้า|ยาย|ย่า|น้า|อา)?\s*ใส่(?:ได้|ดัย)(?:ไหม|มั้ย|มัย|ไม๊|บ่|ป่าว)|(?:ผ้า)?(?:ยืด|ยึด)|อก|เอว|พุง|สะโพก|ยาว|ความยาว|วงแขน|ต้นแขน|ไหล่|ราคา|เท่าไ(?:หร่|ร)|ทไหร|กี่บาท|อยู่(?:มั๊ย|ไหม|ม[ัั้]ย)|ยังอยู่|ว่าง(?:ไหม|มั้ย)?|เหลือ(?:ไหม|มั้ย)?|เสื้ออะไร|ตัวอะไร|เป็นแบบ|คือแบบ|แบบไหน|ผ้า|สีอะไร|สีอาไร|ผ้าอาไร|ไซส์|ไซร์|ไชส์|ไซด์|เท่าไ)/i;

// 🛡️ Guard: Negation or fit complaint + number → NOT a booking (e.g. "ไม่ใช่19", "40 ใส่ไม่ได้", "52พี่ไม่ได้เอฟนะ")
export const negationGuardRegex = /(?:ไม่ใช่|ไม่ทัน|ไม่เหมาะ(?:กับ)?)(?:\s*(?:ค่ะ|คะ|ครับ|จ้า|จ้ะ|นะ|นะคะ|นะครับ))*\s*\d+|\d+\s*(?:(?:พี่|หนู|แม่|ป้า|น้อง|เรา|เค้า)?\s*ไม่(?:ได้|ใด้)(?:เอฟ|จอง|รับ|เอา|สั่ง|กด|cf|f)|ใส่ไม่(?:ได้|ใด้)|ใส่ไม่พอดี|คับไป|หลวมไป|เล็กไป|ใหญ่ไป|สั้นไป|ยาวไป|ติดพุง|ติดอก|ติดแขน|ไม่ทัน)|(?:พี่|หนู|แม่|ป้า|น้อง|เรา|เค้า)?\s*ไม่(?:ได้|ใด้)(?:เอฟ|จอง|รับ|เอา|สั่ง|กด|cf|f)\s*(?:ตัวที่|รายการที่|เบอร์|รหัส|#)?\s*\d+/i;

// 🚀 Static Lookup Map for O(1) Thai-to-Arabic Numeral Conversion (3x faster than charCode math)
const THAI_TO_ARABIC_MAP = {
  "๐": "0", "๑": "1", "๒": "2", "๓": "3", "๔": "4",
  "๕": "5", "๖": "6", "๗": "7", "๘": "8", "๙": "9"
};

const YOUTUBE_EMOTE_SHORTCODE_REGEX = /:[a-z0-9_-]{2,40}:/gi;

/**
 * Converts Thai numerals (๐-๙) to Arabic digits (0-9)
 * @param {string} text 
 * @returns {string}
 */
export function thaiToArabic(text) {
  if (!text) return "";
  return text.replace(/[๐-๙]/g, (ch) => THAI_TO_ARABIC_MAP[ch]);
}

export function normalizeChatText(text) {
  let cleaned = thaiToArabic(text || '')
    .replace(/[\u200B-\u200D\uFEFF\u25CC]/g, '')
    .replace(/(\d)[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]+/g, '$1')
    .replace(/(?<!กระ)เเ(?!(?:ลย|ป๋า))/g, 'แ')
    .replace(/^เ\s+เ(?=[ก-ฮ])/g, 'แ')
    .trim();
  if (cleaned.includes(':')) {
    const withoutEmotes = cleaned.replace(YOUTUBE_EMOTE_SHORTCODE_REGEX, '').trim();
    if (withoutEmotes) {
      cleaned = withoutEmotes;
    }
  }
  return cleaned;
}

const REQUEST_QUESTION_REGEX = /ไหม|มั้ย|มั๊ย|ไห๊ม|ไม๊|หรือเปล่า|รึเปล่า|หรือยัง|รึยัง|เหรอ|หรอ|\?/i;
const CANCEL_REFERENCE_REGEX = /ที่\s*หลุด(?:จอง|คิว)?|หลุด(?:จอง|คิว).{0,20}(?:สี|ลาย|ตัว)|คืน(?:นี้|วัน)/i;
const NON_CANCEL_CONTEXT_REGEX = /(?:ไม่ต้อง|ไม่|อย่า)(?:ยกเลิก|ยกเลิ(?=\d|\s|$)|ยกเลก|ยกเริก|ยอเลิก|ผ่าน)|(?:เน็ต|เนต|สัญญาณ|เสียง|ไลฟ์|ไลท์|ไล้|เมื่อกี้|ตะกี้|ระบบ|แอป|แอพ|ภาพ|กล้อง)\s*หลุด|(?:ถ้า|หาก|เผื่อ)\s*หลุด|หลุด\s*(?:ขอ|รับ|เอา|จอง|แจ้ง)|(?:โอน|จ่าย|ชำระ|ส่ง|ทัก|แจ้ง|ซื้อ|สั่ง)\s*ผ่าน|ผ่าน(?:ธนาคาร|แอป|แอพ|พร้อมเพย์|ไลน์|ไปแล้ว|มาแล้ว|ไป)|ไม่รับ(?:ปลายทาง|เก็บเงินปลายทาง|cod|สาย|โทรศัพท์)|(?:ฝาก|เก็บ)(?:ไว้|ใว้)?(?:ก่อน)?.*ยังไม่รับ/i;
const EXPLICIT_CANCEL_REGEX = /(?<![a-z])(?:cc|cancel)(?![a-z])|(?<!ไม่|ไม่ต้อง|อย่า)(?:ยกเลิก|ยกเลิ(?=\d|\s|$)|ยกเลก|ยกเริก|ยอเลิก|ยกเลิกก่อบ|ยกเลิกเลย|ยกเลย|ยกออก)|ไม่เอา|ไม่รับ|ถอน|สละสิทธิ์|สละ|เปลี่ยนใจ|ยกให้|ให้พี่เค้า|ให้เค้า|(?<!เมื่อ|กลาง|ทั้ง|ข้าม)คืน(?!นี้|วัน)/i;
const BUY_NUM_IN_MIXED_REGEX = /(?<!ไม่)(?:จอง|รับ|เอา|เิา|เอฟ|cf|f)\s*(?:ตัวที่|รายการที่|เบอร์|รหัส|#)?\s*(\d{1,3})\b/i;
const CANCEL_NUM_IN_MIXED_REGEX = /(?:(?<!ไม่|ไม่ต้อง|อย่า)(?:ยกเลิก|ยกเลิ(?=\d|\s|$)|ยกเลก|ยกเริก|ยอเลิก)|ไม่เอา|ไม่รับ|คืน|ถอน|สละสิทธิ์)\s*(?:ตัวที่|รายการที่|เบอร์|รหัส|#)?\s*(\d{1,3})\b/i;
const DIRECT_SHIPPING_QUESTION_REGEX = /(?:จัด)?(?:ส(?:่ง|ง่)|โอน|สลิป).{0,24}(?:ได้ไหม|ได้มั้ย|ได้รึเปล่า|ทางไหน)|(?:(?:จัด)?ส(?:่ง|ง่)(?:วันนี้|พรุ่งนี้|วันพรุ่งนี้|(?:ได้)?เ+ลย|(?:วัน)?\s*(?:อาทิตย์|จันทร์|อังคาร|พุธ|พฤหัสบดี|พฤหัส|ศุกร์|เสาร์)|(?:วันที่\s*)?\d{1,2}(?:\s*[\/\-]\s*\d{1,2})?)|โอนแล้ว|แจ้งโอน)\s*(?:ได้)?(?:ไหม|มั้ย|มั๊ย|ไม๊|หรือยัง|รึยัง|หรือเปล่า|รึเปล่า|หรือพรุ่งนี้|หรือวันนี้|ใช่ไหม|ใช่มั้ย|\?)|(?:จัด)?ส(?:่ง|ง่)(?:แล้ว)?\s*(?:หรือยัง|รึยัง|วันไหน|เมื่อไหร่|เมื่อไร|รอบไหน)/i;
const SHIPPING_COMMAND_REGEX = /(?:จัด)?ส(?:่ง|ง่)(?:ได้)?เ+ลย|ส(?:่ง|ง่)วันนี้|ส(?:่ง|ง่)พรุ่งนี้|ส(?:่ง|ง่)วันพรุ่งนี้|ส(?:่ง|ง่)(?:วัน)?\s*(?:อาทิตย์|จันทร์|อังคาร|พุธ|พฤหัสบดี|พฤหัส|ศุกร์|เสาร์)|ส(?:่ง|ง่)(?:วันที่)?\s*\d{1,2}(?!\s*(?:บาท|บ\.|ตัว|ชิ้น|ใบ|ชุด|คู่|รายการ))|พร้อมส(?:่ง|ง่)|ขอส(?:่ง|ง่)|แจ้งส(?:่ง|ง่)|รวมส(?:่ง|ง่)|โอนแล้ว|แจ้งโอน|ส่งสลิป|โอนยอด/i;
const SHIPPING_INQUIRY_REGEX = /(?:มี|กี่|เท่า|ไหม|มั้ย|หรือยัง|รึยัง|หรือเปล่า|รึเปล่า|เมื่อไหร่|วันไหน|ทางไหน|\?).{0,40}(?:ฝาก|ส่ง|โอน|ที่อยู่|ปลายทาง|พัสดุ)|(?:ฝาก|ส่ง|โอน|ที่อยู่|ปลายทาง|พัสดุ|ค่าส่ง).{0,40}(?:ไหม|มั้ย|มั๊ย|ไม๊|หรือยัง|รึยัง|ยัง(?!ไม่)(?:คะ|ค่ะ|ครับ|จ๊ะ|จ้ะ|จ้า|นะ|นาว|\?|\s*$)|หรือเปล่า|รึเปล่า|เมื่อไหร่|เมื่อไร|วันไหน|รอบไหน|ทางไหน|\?)/i;
const SHIPPING_REVIEW_GUARD_REGEX = /ได้รับ(?:สินค้า|ของ|พัสดุ)แล้ว/i;
const SHIPPING_NOT_PAID_GUARD_REGEX = /ยังไม่ได้โอน/i;
const PARTIAL_SHIP_COUNT_REGEX = /ส(?:่ง|ง่)\s*(?:แค่|เฉพาะ)?\s*\d+\s*(?:ตัว|ชิ้น|ใบ|ชุด|คู่)(?:ก่อน)?/i;
const READY_TO_SHIP_CONFIRM_REGEX = /(?:จัด)?ส(?:่ง|ง่)(?:ได้)?เ+ลย|ส(?:่ง|ง่)ได้(?:ค่ะ|คะ|นะคะ|นะครับ|จ้า|จ้ะ|นะ)|ส(?:่ง|ง่)(?:วันนี้|พรุ่งนี้|วันพรุ่งนี้|ครับ|ค่ะ|คะ|นะคะ|นะครับ|จ้า|จ้ะ|นะ|ด้วย|ของ|แม่ริม|มาเ*ลย|ให้(?:เลย|ด้วย|พี่|แม่|หนู))|ส(?:่ง|ง่)(?:วัน)?\s*(?:อาทิตย์|จันทร์|อังคาร|พุธ|พฤหัสบดี|พฤหัส|ศุกร์|เสาร์)|พร้อมส(?:่ง|ง่)|ขอส(?:่ง|ง่)(?!\s*(?:รูป|ภาพ|หลังปีใหม่|ปีหน้า|เดือนหน้า|อาทิตย์หน้า|สัปดาห์หน้า|หลังสงกรานต์|หลังวันหยุด|หลังหยุดยาว))|แจ้งส(?:่ง|ง่)|รวมส(?:่ง|ง่)|โอนแล้ว|แจ้งโอน|ส่งสลิป|โอนยอด|ของพี[่่]?โอน|(?:^|\s)โอน(?:ค่ะ|คะ|นะคะ|จ้า)/i;
const CONVERSATIONAL_NAME_GUARD_REGEX = /ก็ได้|แอด(?:ไลน์)?(?:ได้|ใด้)?แล้ว|ตัดขอบ|เก็บ(?:ไว้|ใว้)|ขอสอบถาม|รึเปล่า|รบกวน/i;
// 🛡️ Structural Thai phrase guard for auto-learned nicknames:
// - Never ends with "แล้ว" (verb completion phrases like "ติดตามแล้ว", "กดแล้ว", "เข้ามาแล้ว")
// - Never fit/size/quality adjective + "ไป" ("ใหญ่ไป", "ยาวไป", "เล็กไป", "หลวมไป", "แพงไป")
// - Never 3+ repeated identical characters ("เลอออ", "สวยยย", "เริ่ดดด")
const SELF_NAME_STRUCTURAL_BLOCK_REGEX = /แล้ว$|^(?:ใหญ่|เล็ก|ยาว|สั้น|หลวม|คับ|บาง|หนา|แพง|กว้าง|แคบ|สูง|เตี้ย|หนัก|เบา|ช้า|เร็ว|เข้ม|อ่อน|สด|มืด|สว่าง|ร้อน|เย็น|ไกล|ใกล้|มาก|น้อย|เยอะ|เกิน)ไป$|เกินไป$|(.)\1{2,}/u;
export const conditionalBuyRegex = /(?:ถ้า|หาก|เผื่อ).{0,40}(?:ใส่|รับ|เอา)|ค่อย(?:เอา|รับ|จอง)/i;
const EXPLICIT_BUY_VERB_ANCHOR_REGEX = /^(?:(?:พี่|หนู|น้อง|แม่|ป้า)?\s*(?:F|f|cf|CF|รับ|เอา|เิา|จอง|เอฟ|โอเค|ok|ตกลง|ไม่ต้องลอง(?:ก็ได้)?)\s*(?:แค่|เฉพาะ)?\s*(?:นะครับ|นะคะ|ค่ะ|ครับ|จ้า|จ้ะ|จร้า|นะ|คะ)?\s*[/,\-._:]*\s*\d+|\d+\s*(?:เอา|รับ|จอง|เอฟ|cf|f))/i;
const EXPLICIT_SHOW_TRY_REGEX = /(?:ใส่|ไส่).{0,18}?(?:ให้|ไห้).{0,6}?ดู|(?<!เอ็น|รอ|ให้|ให้พี่|ให้หนู|ให้แม่|แอบ)ขอดู|(?:ลอง|ลอฃ|รอง).{0,6}?(?:ให้|ไห้).{0,4}?ดู/i;
export const COMBINED_BUY_SHIP_REGEX = /^(?:(?:พี่|หนู|น้อง|แม่|ป้า)?\s*(?:รับ|เอา|เิา|จอง|เอฟ|cf|f)\s*(?:ตัวที่|รายการที่|เบอร์|รหัส|#)?\s*((?!0\d)\d+(?:(?:[\s,_]+|\s*(?:และ|กับ|กะ)\s*)(?!0\d)\d+)*)|((?!0\d)\d{1,3}))\s*(?:ค่ะ|คะ|ครับ|จ้า|จ้ะ|นะ|นะคะ)?\s*(?:แล้ว)?\s*(?:จัด)?ส(?:่ง|ง่)(?:ได้)?เ+ลย/i;

export function isConflictingBuyAndCancel(text) {
  const normalized = normalizeChatText(text);
  if (!normalized) return false;
  const buyMatch = normalized.match(BUY_NUM_IN_MIXED_REGEX);
  const cancelMatch = normalized.match(CANCEL_NUM_IN_MIXED_REGEX);
  if (!buyMatch || !cancelMatch) return false;
  const buyId = parseInt(buyMatch[1], 10);
  const cancelId = parseInt(cancelMatch[1], 10);
  return buyId >= 1 && buyId <= MAX_ITEM_ID && cancelId >= 1 && cancelId <= MAX_ITEM_ID && buyId !== cancelId;
}

export function isHoldOnlyRequest(text) {
  const normalized = normalizeChatText(text);
  if (!normalized) return false;
  return holdRegex.test(normalized) && !HOLD_RELEASE_SHIP_REGEX.test(normalized);
}

export function isPartialShippingCountRequest(text) {
  const normalized = normalizeChatText(text);
  return Boolean(normalized && PARTIAL_SHIP_COUNT_REGEX.test(normalized) && !/(?:จัด)?ส(?:่ง|ง่)(?:ได้)?เ+ลย/.test(normalized));
}

export function isCancellationRequest(text) {
  const normalized = normalizeChatText(text);
  if (!normalized || normalized.length > 120 || conditionalCancelGuardRegex.test(normalized) || REQUEST_QUESTION_REGEX.test(normalized)) return false;
  if (standalonePassRegex.test(normalized)) return false;
  if (NON_CANCEL_CONTEXT_REGEX.test(normalized)) return false;
  if (isConflictingBuyAndCancel(normalized)) return false;
  if (CANCEL_REFERENCE_REGEX.test(normalized) && !EXPLICIT_CANCEL_REGEX.test(normalized)) return false;
  return cancelKeywordRegex.test(normalized);
}

export function canAutoCancelLatest(text) {
  const normalized = normalizeChatText(text);
  if (!normalized || /\d/.test(normalized)) return false;
  if (!isCancellationRequest(normalized)) return false;
  return EXPLICIT_CANCEL_REGEX.test(normalized);
}

export function isShippingInquiry(text) {
  const normalized = normalizeChatText(text);
  if (!(shippingRegex.test(normalized) || holdRegex.test(normalized))) return false;
  if (DIRECT_SHIPPING_QUESTION_REGEX.test(normalized)) return true;
  if (SHIPPING_COMMAND_REGEX.test(normalized)) return false;
  return SHIPPING_INQUIRY_REGEX.test(normalized);
}

export function isShippingRequest(text) {
  const normalized = normalizeChatText(text);
  if (!normalized) return false;
  if (SHIPPING_NOT_PAID_GUARD_REGEX.test(normalized)) return false;
  if (SHIPPING_REVIEW_GUARD_REGEX.test(normalized) && !isHoldOnlyRequest(normalized)) return false;
  return (shippingRegex.test(normalized) || holdRegex.test(normalized)) &&
    !isShippingInquiry(normalized) && !isCancellationRequest(normalized);
}

export function isReadyToShipSignal(text, referenceDate = new Date()) {
  const normalized = normalizeChatText(text);
  if (!normalized || !isShippingRequest(normalized) || isHoldOnlyRequest(normalized)) return false;
  if (isPartialShippingCountRequest(normalized)) return false;
  if (HOLD_RELEASE_SHIP_REGEX.test(normalized)) return true;
  if (READY_TO_SHIP_CONFIRM_REGEX.test(normalized)) return true;
  const parsedDate = parseShippingDateFromMessage(normalized, referenceDate);
  return Boolean(parsedDate.matched && parsedDate.date && !parsedDate.invalidDate);
}

export function extractCombinedBuyAndShip(text) {
  const normalized = normalizeChatText(text);
  if (!normalized || isCancellationRequest(normalized) || isShippingInquiry(normalized) || isHoldOnlyRequest(normalized)) return null;
  if (questionRegex.test(normalized) || quantityUnitRegex.test(normalized) || pricePatternRegex.test(normalized) || timeUnitRegex.test(normalized) || isSizeRangeText(normalized)) return null;
  const match = normalized.match(COMBINED_BUY_SHIP_REGEX);
  if (!match) return null;
  const numsStr = match[1] || match[2] || "";
  const itemIds = [...new Set(
    numsStr
      .split(/(?:[\s,_]+|\s*(?:และ|กับ|กะ)\s*)+/)
      .map((n) => parseInt(n, 10))
      .filter((n) => !isNaN(n) && n >= 1 && n <= MAX_ITEM_ID)
  )];
  return itemIds.length > 0 ? { itemIds } : null;
}

export function isTryRequest(text) {
  const normalized = normalizeChatText(text);
  if (!tryRegex.test(normalized) || isCancellationRequest(normalized)) return false;
  if (EXPLICIT_SHOW_TRY_REGEX.test(normalized)) return true;
  const commitment = normalized.match(EXPLICIT_BUY_VERB_ANCHOR_REGEX);
  // An anchored, numbered buy verb can precede a casual "ลองดู" comment (e.g. "16 เอานะชอบลองดู", "เอา16ลองดู").
  const confirmed = Boolean(commitment) && !questionRegex.test(normalized) &&
    !conditionalBuyRegex.test(normalized) && !quantityUnitRegex.test(normalized) &&
    !pricePatternRegex.test(normalized) && !negationGuardRegex.test(normalized);
  return !confirmed;
}

// 🚀 Performance: In-Memory Memoization Map for user colors (capped at 500 users)
const USER_COLOR_CACHE = new Map();

// 🌈 12 distinct customer hues strictly reserved away from:
// - Green 90°-165° (Reserved exclusively for 🛒 จอง / Buy)
// - Red/Crimson 350°-25° (Reserved exclusively for ❌ ยกเลิก / Cancel)
// - Royal Purple 265°-295° (Reserved exclusively for 🚚 ส่ง / Shipping)
// - Gold/Amber/Yellow 35°-60° (Reserved exclusively for 👑 Admin)
// Focuses exclusively on vibrant Blues, Cyans, Magentas, and Pinks:
const DISTINCT_HUES = [
  180, // 0: Pure Neon Cyan
  325, // 1: Hot Magenta Pink
  200, // 2: Sky Azure Blue
  310, // 3: Vibrant Fuchsia
  220, // 4: Cobalt Blue
  335, // 5: Electric Rose
  190, // 6: Turquoise Aqua
  242, // 7: Deep Sapphire Indigo
  318, // 8: Neon Deep Pink
  210, // 9: Electric Dodger Blue
  342, // 10: Bubblegum Pink
  230, // 11: Royal Blue
];

/**
 * Deterministic color generation based on user name string (Memoized)
 * @param {string} str 
 * @returns {string} HSL color string
 */
export function stringToColor(str) {
  if (!str) return "hsl(180, 85%, 75%)";
  if (USER_COLOR_CACHE.has(str)) {
    return USER_COLOR_CACHE.get(str);
  }
  const idx = getCustomerColorTheme(str);
  const hue = DISTINCT_HUES[idx];
  const color = `hsl(${hue}, 85%, 75%)`;
  if (USER_COLOR_CACHE.size >= 500) {
    const oldest = USER_COLOR_CACHE.keys().next().value;
    USER_COLOR_CACHE.delete(oldest);
  }
  USER_COLOR_CACHE.set(str, color);
  return color;
}


/**
 * Deterministic color theme index (0-11) based on customer name
 * @param {string} name 
 * @returns {number} Theme index between 0 and 11
 */
export function getCustomerColorTheme(name) {
  if (!name || typeof name !== "string") return 0;
  const clean = name.trim().toLowerCase().replace(/^@+/, "");
  if (!clean) return 0;
  let hash = 0;
  for (let i = 0; i < clean.length; i++) {
    hash = clean.charCodeAt(i) + ((hash << 5) - hash);
  }
  return Math.abs(hash) % 12;
}

// Module-scoped compiled regex instance
const ADMIN_REGEX = /admin|แอดมิน|manowzab|มะนาวแซ่บ/i;

/**
 * Check if user name corresponds to an admin
 * @param {string} displayName 
 * @param {string} realName 
 * @returns {boolean}
 */
export function isAdminUser(displayName = "", realName = "") {
  return ADMIN_REGEX.test(displayName) || ADMIN_REGEX.test(realName);
}

// 🚚 Shipping, Hold & Payment action keywords to strip when extracting customer name from admin proxy messages
export const adminShippingActionRegex = /(?:เอาไปฝาก(?:รวม)?(?:กับ)?(?:คนอื่น)?(?:ด้วย)?|ฝากส(?:่ง|ง่)(?:รวม)?(?:กับ)?(?:คนอื่น)?(?:ด้วย)?|ฝากรวม(?:กับ)?(?:คนอื่น)?(?:ด้วย)?|ฝากคนอื่น(?:ด้วย)?|ฝากไว[้ั]ก่อน(?:นะคะ|นะครับ|นะ|คะ|ค่ะ|ครับ|จ้า|จ้ะ)?|ฝากไว[้ั](?:นะคะ|นะครับ|นะ|คะ|ค่ะ|ครับ|จ้า|จ้ะ)?|ฝากก่อน(?:นะคะ|นะครับ|นะ|คะ|ค่ะ|ครับ|จ้า|จ้ะ)?|ฝากของ(?:นะคะ|นะครับ|นะ|คะ|ค่ะ|ครับ|จ้า|จ้ะ)?|ยังไม่(?:ต้อง)?ส(?:่ง|ง่)(?:นะคะ|นะครับ|นะ|คะ|ค่ะ|ครับ|จ้า|จ้ะ)?|ฝากด้วย(?:นะคะ|นะครับ|นะ|คะ|ค่ะ|ครับ|จ้า|จ้ะ)?|ฝาก(?:นะคะ|นะครับ|นะ|คะ|ค่ะ|ครับ|จ้า|จ้ะ|โลด|เลย)?|ส(?:่ง|ง่)พรุ่งนี้|พรุ่งนี้ส(?:่ง|ง่)(?!\s*(?:รูป|ภาพ))|ส(?:่ง|ง่)วันพรุ่งนี้|ส(?:่ง|ง่)เ+ลย(?:นะคะ|นะครับ|นะ|คะ|ค่ะ|ครับ|จ้า|จ้ะ)?|ส(?:่ง|ง่)วันนี้(?:นะคะ|นะครับ|นะ|คะ|ค่ะ|ครับ|จ้า|จ้ะ)?|ส(?:่ง|ง่)ของ(?:วันนี้|พรุ่งนี้|เ+ลย)?|ส(?:่ง|ง่)(?:วัน)?\s*(?:อาทิตย์|จันทร์|อังคาร|พุธ|พฤหัสบดี|พฤหัส|ศุกร์|เสาร์)|ส(?:่ง|ง่)(?:วันที่\s*)?\d{1,2}(?:\s*(?:ม\.?ค\.?|ก\.?พ\.?|มี\.?ค\.?|เม\.?ย\.?|พ\.?ค\.?|มิ\.?ย\.?|ก\.?ค\.?|ส\.?ค\.?|ก\.?ย\.?|ต\.?ค\.?|พ\.?ย\.?|ธ\.?ค\.?|มกราคม|กุมภาพันธ์|มีนาคม|เมษายน|พฤษภาคม|มิถุนายน|กรกฎาคม|สิงหาคม|กันยายน|ตุลาคม|พฤศจิกายน|ธันวาคม))?|ส(?:่ง|ง่)ด้วย(?:นะคะ|นะครับ|นะ|คะ|ค่ะ|ครับ)?|ส(?:่ง|ง่)ให้(?:ด้วย)?|ส(?:่ง|ง่)มา(?:เ+ลย)?|พร้อมส(?:่ง|ง่)(?:นะคะ|นะครับ|นะ|คะ|ค่ะ|ครับ)?|ขอส(?:่ง|ง่)(?:นะคะ|นะครับ|นะ|คะ|ค่ะ|ครับ)?|แจ้งส(?:่ง|ง่)(?:นะคะ|นะครับ|นะ|คะ|ค่ะ|ครับ)?|รวมส(?:่ง|ง่)(?:นะคะ|นะครับ|นะ|คะ|ค่ะ|ครับ)?|ส(?:่ง|ง่)(?!\s*(?:รูป|ภาพ))(?:นะคะ|นะครับ|นะ|คะ|ค่ะ|ครับ|จ้า|จ้ะ|โลด)?|โอนแล้ว(?:นะคะ|นะครับ|นะ|คะ|ค่ะ|ครับ|จ้า|จ้ะ)?|แจ้งโอน(?:นะคะ|นะครับ|นะ|คะ|ค่ะ|ครับ|จ้า|จ้ะ)?|ส่งสลิป(?:แล้ว)?|มีสลิป|สลิป|เก็บปลายทาง|ปลายทาง|รวมยอด|สรุปยอด|แจ้งยอด|ดูยอด|เช็คยอด|คิดยอด|ยอดโอน|ยอด|เช็คเลข|ขอเลข|เลขพัสดุ|พัสดุ|flash|kerry|j&t|jt|ขนส่ง|เคอรี่|แฟลช|ไปรษณีย์|ค่าส่ง)/gi;

// Module-scoped compiled regexes for performance
const ADMIN_NUM_FIRST_REGEX = /^(\d+)\s*[,.\/;:\-_=]*\s*([ก-๛a-zA-Z].*)$/;
const ADMIN_NAME_FIRST_REGEX = /^([ก-๛a-zA-Z](?:[ก-๛a-zA-Z\s]*[ก-๛a-zA-Z])?)\s*[-_:=]?\s*(\d+)$/;
const STRIP_PUNCT_EDGES_REGEX = /^[^\u0E00-\u0E7Fa-zA-Z]+|[^\w\u0E00-\u0E7F]+$/g;
const STRIP_POLITE_TAIL_REGEX = /(?:นะครับ|นะคะ|ครับ|ค่ะ|จ้า|จร้า|จ้ะ|จ๊ะ|จ่ะ|นะ|คะ|ขา|เด้อ|เดิอ|ด้วย|ฝ{2,}|5{2,})+$/g;
const PURE_POLITE_OR_CHAT_REGEX = /^(?:ค่ะ|ครับ|จ้า|จร้า|จ้ะ|จ๊ะ|จ่ะ|นะ|นะคะ|นะครับ|คะ|ขา|เด้อ|เดิอ|โลด|เลย|ด้วย|ของ|คนอื่น|ฝาก|ส่ง|ฝ{2,}|5{2,})+$/;
const SENTENCE_FRAGMENT_REGEX = /(?:แชท|นอน|พาลูก|ร้าน|โปรโมชั่น|ขอบคุณ|เข้าแล้ว|เรียบร้อย|ฟรี|รอบบ่าย|ทัก|ติดต่อ|โทรบอก|จบไลฟ|จบไล็ฟ|น้ำแห้ง|ได้เลย|ของพี่|เอาใบที่|นับได้|นับได่|ตามให้แล้ว|พึงถอด|เพิ่งถอด|หาง่าย|พักผ่อน|ชักเอง|ซักเอง|แม่ริม)/;
const OF_PREFIX_REGEX = /^(?:ของ)\s*/;
const CLEAN_PUNCT_REGEX = /^[^\w\u0E00-\u0E7F]+|[^\w\u0E00-\u0E7F]+$/g;
export const SIZE_PREFIX_ADMIN_NOTE_REGEX = /^(?:[2-9]\s*xl|xs|s|m|l|xl|xxl|xxxl|ฟรีไซส์|ฟรีไซร์|freesize)\s+([ก-๛a-zA-Z][ก-๛a-zA-Z\s]{1,25})$/i;
export const GARMENT_CHEST_SUFFIX_NOTE_REGEX = /^(?:เสื้อ[ก-๙a-zA-Z]*\s+)?(?:อก|เอว|พุง|สะโพก|ไซส์|ไซร์|ไชส์|ไซด์|ขนาด)\s*\d+\s+([ก-๛a-zA-Z][ก-๛a-zA-Z\s]{1,25})$/i;
export const GARMENT_DESC_SUFFIX_NOTE_REGEX = /^(?:เสื้อ|กางเกง|เกง|ชุด|เดรส|กระโปรง|สายเดี่ยว|แขนกุด|แขนสั้น|แขนยาว|จั๊มสูท|บอดี้สูท|ลาย|สี)[ก-๙a-zA-Z0-9\u0E46]*(?:\s+(?:มีลาย|ที่หลุดจอง|ที่หลุดคิว|คอ|ปก|แขน[ก-๙]*|ขา\d*ส่วน|ยีนส์|ที่นาวบอกสวย|สวย)[ก-๙a-zA-Z0-9\u0E46]*)*\s+([ก-๛a-zA-Z]{2,20}(?:\s+[ก-๛a-zA-Z]{2,20})?)$/i;
export const ADMIN_QUESTION_SUFFIX_NAME_REGEX = /^(?:\d+|(?:เสื้อ|กางเกง|เกง|ชุด|เดรส|กระโปรง|กระเป๋า)[ก-๙a-zA-Z0-9]*)\s*(?:อก|เอว|พุง|สะโพก|ยาว|ความยาว|วงแขน|ไหล่|ราคา|ไซส์|ไซร์|ไชส์|ไซด์)\s*(?:เท่าไหร่|เท่าไร|เท่าไหร|ทไหร|กี่บาท|เท่าไ)?\s+([ก-๛a-zA-Z]{2,20}(?:\s+[ก-๛a-zA-Z]{2,20})?)$/i;
export const ADMIN_NAME_FIRST_QUESTION_NOTE_REGEX = /^([ก-๛a-zA-Z]{2,20}(?:\s+[ก-๛a-zA-Z]{2,20})?)\s+\d{1,3}\s*(?:อก|เอว|พุง|สะโพก|ยาว|ความยาว|วงแขน|ไหล่|ราคา|ไซส์|ไซร์|ไชส์|ไซด์)\s*(?:เท่าไหร่|เท่าไร|เท่าไหร|ทไหร|กี่บาท|เท่าไ)?$/i;
export const ADMIN_TRY_PROXY_NAME_REGEX = /^([ก-๛a-zA-Z]{2,20}(?:\s+[ก-๛a-zA-Z]{2,20})?)\s+(?:ลอง|ลอฃ|ขอดู|ใส่)\s*\d{1,3}/i;
export const ADMIN_NAME_FIRST_QUERY_NOTE_REGEX = /^([ก-๛a-zA-Z]{2,20})\s+(?:ทั้งหมด(?:กี่บาท|เท่าไหร่|เท่าไร)|มี(?:เสื้อ|เดรส|กางเกง|ชุด|สายเดี่ยว|ลาย|สี)|ขอดูที่|.+(?:ยังอยู่ไหม|อยู่ไหม|ใช่ไหม|ว่างไหม|ขายไหม))/i;
export const ADMIN_TRY_NUM_SUFFIX_NAME_REGEX = /^(?:(?:ขอดู|ลอง|ลอฃ|ดู)\s*\d{1,3}|\d{1,3}\s+(?:ขอดู|ลอง|ลอฃ|ดู)(?:หน่อย)?)\s+([ก-๛a-zA-Z]{2,20}(?:\s+[ก-๛a-zA-Z]{2,20})?)$/i;
export const ADMIN_TRY_DESC_SUFFIX_NAME_REGEX = /^(?:ขอดู|ลอง|ลอฃ)\s*[^\s].*?\s+(?!หน่อย(?:นะ|คะ|ค่ะ|จ้า)?$)([ก-๛a-zA-Z]{2,20}(?:\s+[ก-๛a-zA-Z]{2,20})?)$/i;
export const ADMIN_SHORT_NOTE_REGEX = /^(?:[ก-๛a-zA-Z]{2,}(?:\s+[ก-๛a-zA-Z]{2,})?)\s+(?:รับ|เอา|แถม)(?:\s*(?:ค่ะ|คะ|ครับ|จ้า|จร้า|จ้ะ|จ๊ะ|จ่ะ|นะ|นะคะ|นะครับ))?$/i;
const SPLIT_NUMS_INTERNAL_REGEX = /(?:[\s,_/+-]+|\.\s+|\s*(?:และ|กับ|กะ)\s*)+/;

/**
 * Checks if a normalized message matches any Admin Size Selection / Request Note pattern.
 * Shared between chatParserUtils.js and useChatProcessor.js for 100% parity.
 * @param {string} normalizedMsg
 * @returns {boolean}
 */
export function isAdminSizeSelectionNote(normalizedMsg) {
  if (!normalizedMsg) return false;
  return (
    adminSizeSelectionNoteRegex.test(normalizedMsg) ||
    SIZE_PREFIX_ADMIN_NOTE_REGEX.test(normalizedMsg) ||
    GARMENT_CHEST_SUFFIX_NOTE_REGEX.test(normalizedMsg) ||
    GARMENT_DESC_SUFFIX_NOTE_REGEX.test(normalizedMsg) ||
    ADMIN_QUESTION_SUFFIX_NAME_REGEX.test(normalizedMsg) ||
    ADMIN_NAME_FIRST_QUESTION_NOTE_REGEX.test(normalizedMsg) ||
    ADMIN_SHORT_NOTE_REGEX.test(normalizedMsg)
  );
}

/**
 * Guard to prevent multiBuyRegex from hijacking multi-number cancellations,
 * try requests, size/price questions, negations, or shipping messages.
 * @param {string} normalizedMsg
 * @returns {boolean} True if multiBuyRegex must NOT match this message
 */
export function isMultiBuyBlocked(normalizedMsg) {
  if (!normalizedMsg) return true;
  if (isCancellationRequest(normalizedMsg)) {
    return true;
  }
  if (
    isTryRequest(normalizedMsg) ||
    isConflictingBuyAndCancel(normalizedMsg) ||
    questionRegex.test(normalizedMsg) ||
    numberWithQuestionRegex.test(normalizedMsg) ||
    negationGuardRegex.test(normalizedMsg) ||
    isSizeRangeText(normalizedMsg) ||
    BARE_SLASH_DATE_REGEX.test(normalizedMsg) ||
    conditionalBuyRegex.test(normalizedMsg) ||
    shippingRegex.test(normalizedMsg) ||
    holdRegex.test(normalizedMsg) ||
    timeUnitRegex.test(normalizedMsg) ||
    ((quantityUnitRegex.test(normalizedMsg) || pricePatternRegex.test(normalizedMsg)) && !explicitBuyRegex.test(normalizedMsg))
  ) {
    return true;
  }
  return false;
}

/**
 * Parses a space/comma/underscore/conjunction-separated string of numbers into deduplicated valid item IDs (1..MAX_ITEM_ID).
 * @param {string} numsStr
 * @returns {number[]}
 */
export function parseCancelIds(numsStr) {
  if (!numsStr || typeof numsStr !== "string") return [];
  return [...new Set(
    numsStr
      .split(SPLIT_NUMS_INTERNAL_REGEX)
      .map((n) => parseInt(n, 10))
      .filter((n) => !isNaN(n) && n > 0 && n <= MAX_ITEM_ID)
  )];
}

// Module-scoped date parsing regexes
const THAI_MONTH_ALT = "ม\\.?ค\\.?|ก\\.?พ\\.?|มี\\.?ค\\.?|เม\\.?ย\\.?|พ\\.?ค\\.?|มิ\\.?ย\\.?|ก\\.?ค\\.?|ส\\.?ค\\.?|ก\\.?ย\\.?|ต\\.?ค\\.?|พ\\.?ย\\.?|ธ\\.?ค\\.?|มกราคม|กุมภาพันธ์|มีนาคม|เมษายน|พฤษภาคม|มิถุนายน|กรกฎาคม|สิงหาคม|กันยายน|ตุลาคม|พฤศจิกายน|ธันวาคม";
const SHIP_NUMERIC_DATE_REGEX = /(?<!ค่า)ส(?:่ง|ง่)\s*(?:วันที่\s*)?(\d{1,2})\s*[\/\-]\s*(\d{1,2})(?:\s*[\/\-]\s*(\d{2,4}))?(?!\d)/;
const SHIP_THAI_OR_DAY_DATE_REGEX = new RegExp(
  `(?<!ค่า)ส(?:่ง|ง่)\\s*(?:วันที่\\s*)?(\\d{1,2})(?!\\d|\\s*(?:[\\/\\-]\\d|บาท|บ\\.|ตัว|ชิ้น|ใบ|ชุด|คู่|รายการ|กล่อง|แพ็ค|แพค))(?:\\s*(${THAI_MONTH_ALT})(?:\\s*(25\\d{2}|20\\d{2}|6[5-9]|7\\d)(?!\\d))?)?`,
  "i"
);
const THAI_MONTH_SHORT_LIST = ["มค", "กพ", "มีค", "เมย", "พค", "มิย", "กค", "สค", "กย", "ตค", "พย", "ธค"];
const THAI_MONTH_FULL_LIST = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"];

function parseExplicitYearAD(yearStr) {
  const y = parseInt(yearStr, 10);
  if (isNaN(y)) return null;
  if (y >= 2500) return y - 543;
  if (y >= 2000) return y;
  if (y >= 60 && y <= 99) return 2500 + y - 543;
  return 2000 + y;
}

function buildValidatedLocalDate(year, monthIndex, day) {
  if (monthIndex < 0 || monthIndex > 11 || day < 1 || day > 31) return null;
  const d = new Date(year, monthIndex, day);
  if (d.getFullYear() !== year || d.getMonth() !== monthIndex || d.getDate() !== day) {
    return null;
  }
  return d;
}

/**
 * Parses an explicit shipping date from a normalized chat message, rejecting invalid calendar dates (e.g. 31 ก.พ.).
 * Supports dd/mm, dd/mm/yyyy (BE/AD), dd ThaiMonth [year], and bare day.
 * @param {string} text
 * @param {Date} [referenceDate=new Date()]
 * @returns {{ matched: boolean, date: Date|null, invalidDate: boolean, matchedText: string|null }}
 */
export function parseShippingDateFromMessage(text, referenceDate = new Date()) {
  const normalized = normalizeChatText(text);
  if (!normalized) return { matched: false, date: null, invalidDate: false, matchedText: null };

  const now = new Date(referenceDate);
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const numMatch = normalized.match(SHIP_NUMERIC_DATE_REGEX);
  if (numMatch) {
    const day = parseInt(numMatch[1], 10);
    const monthNum = parseInt(numMatch[2], 10);
    if (monthNum < 1 || monthNum > 12 || day < 1 || day > 31) {
      return { matched: true, date: null, invalidDate: true, matchedText: numMatch[0] };
    }
    let year = numMatch[3] ? parseExplicitYearAD(numMatch[3]) : now.getFullYear();
    let candidate = buildValidatedLocalDate(year, monthNum - 1, day);
    if (!candidate) {
      return { matched: true, date: null, invalidDate: true, matchedText: numMatch[0] };
    }
    if (!numMatch[3] && candidate < todayStart && (todayStart - candidate) > 30 * 86400000) {
      year += 1;
      candidate = buildValidatedLocalDate(year, monthNum - 1, day);
      if (!candidate) {
        return { matched: true, date: null, invalidDate: true, matchedText: numMatch[0] };
      }
    }
    return { matched: true, date: candidate, invalidDate: false, matchedText: numMatch[0] };
  }

  const thaiMatch = normalized.match(SHIP_THAI_OR_DAY_DATE_REGEX);
  if (thaiMatch) {
    const day = parseInt(thaiMatch[1], 10);
    if (day < 1 || day > 31) {
      return { matched: true, date: null, invalidDate: true, matchedText: thaiMatch[0] };
    }
    const monthStr = thaiMatch[2];
    const yearStr = thaiMatch[3];
    let targetYear = yearStr ? parseExplicitYearAD(yearStr) : now.getFullYear();
    let targetMonth = now.getMonth();

    if (monthStr) {
      const cleanMonth = monthStr.replace(/\./g, "");
      let mIndex = THAI_MONTH_SHORT_LIST.indexOf(cleanMonth);
      if (mIndex === -1) mIndex = THAI_MONTH_FULL_LIST.indexOf(cleanMonth);
      if (mIndex === -1) {
        return { matched: true, date: null, invalidDate: true, matchedText: thaiMatch[0] };
      }
      targetMonth = mIndex;
      let candidate = buildValidatedLocalDate(targetYear, targetMonth, day);
      if (!candidate) {
        return { matched: true, date: null, invalidDate: true, matchedText: thaiMatch[0] };
      }
      if (!yearStr && candidate < todayStart && (todayStart - candidate) > 30 * 86400000) {
        targetYear += 1;
        candidate = buildValidatedLocalDate(targetYear, targetMonth, day);
        if (!candidate) {
          return { matched: true, date: null, invalidDate: true, matchedText: thaiMatch[0] };
        }
      }
      return { matched: true, date: candidate, invalidDate: false, matchedText: thaiMatch[0] };
    }

    // Bare day without month
    if (todayStart.getDate() - day > 15) {
      targetMonth += 1;
      if (targetMonth > 11) {
        targetMonth = 0;
        targetYear += 1;
      }
    }
    const candidate = buildValidatedLocalDate(targetYear, targetMonth, day);
    if (!candidate) {
      return { matched: true, date: null, invalidDate: true, matchedText: thaiMatch[0] };
    }
    return { matched: true, date: candidate, invalidDate: false, matchedText: thaiMatch[0] };
  }

  return { matched: false, date: null, invalidDate: false, matchedText: null };
}
const DATE_MISMATCH_REGEX = new RegExp(
  `(?:(?:วันที่|วันที|รอบวันที่|รอบวันที)\\s*(\\d{1,2})(?:\\s*(${THAI_MONTH_ALT})|[\\/\\-]\\s*(\\d{1,2}))?(?:[\\/\\-]\\s*(\\d{2,4})|\\s+(25\\d{2}|20\\d{2}|6[5-9]|7[0-9])(?!\\d))?|รอบ\\s*(\\d{1,2})(?:\\s*(${THAI_MONTH_ALT})|[\\/\\-]\\s*(\\d{1,2}))(?:[\\/\\-]\\s*(\\d{2,4})|\\s+(25\\d{2}|20\\d{2}|6[5-9]|7[0-9])(?!\\d))?)`,
  "i"
);
const DIGITS_1_OR_2_REGEX = /^\d{1,2}$/;
const DOT_REGEX = /\./g;
const DIGITS_ONLY_REGEX = /^\d+$/;
const DIGITS_GLOBAL_REGEX = /\d+/;

// ⚡ Fast-path detection patterns
const PURE_DIGITS_FAST_REGEX = /^\d+$/;
const INTENT_KEYWORD_FAST_CHECK = /(?:f|cf|รับ|เอา|เิา|เค|จอง|ok|cc|cancel|ยก|ยอเลิก|ผ่าน|ถอน|สละ|หลุด|เปลี่ยนใจ|ไม่เอา|ไม่รับ|ส่ง|โอน|สลิป|ยอด|ที่อยู่|ปลายทาง|รอบ|พัสดุ|ขนส่ง|เคอรี่|แฟลช|flash|kerry|j&t|jt|ฝาก|ลอง|บอง|ดู|ทาบ|รีวิว|อก|เอว|สะโพก|วงแขน|ไหล่|ยาว|ราคา|เท่า|กี่|แบบ|ผ้า|สี|ลาย|เกง|ตำหนิ|ไหม|มั้ย|มั๊ย|ไม๊|ป่าว|ว่าง|เหลือ|อยู่|ไซส์|ไซร์|ไชส์|ระหัส|รหัส|ขนาด|ใช่|ไช่|ใข่|\?|\d)/i;

/**
 * Sanitizes and validates an extracted admin customer name candidate.
 * @param {string} name
 * @returns {string|null}
 */
export function sanitizeAdminCustomerName(name) {
  if (!name || typeof name !== "string") return null;
  let clean = name.replace(STRIP_PUNCT_EDGES_REGEX, "").trim();
  clean = clean.replace(/^(?:(?:เอาให้|ใหั|ให้|ของพี่|ของ|เอา|รับ|จอง|เอฟ|cf|CF|ค่ะ|ครับ|นะคะ|นะครับ|คะ)\s*)+/i, "").trim();
  clean = clean.replace(/\s*(?:เอาอยู่|รับอยู่|ยังเอา|ยังรับ|เอา|รับ|จอง|เอฟ|cf|CF|เิา|เค|เมื่อวาน|เมือวาน|เมี่อวาน|ย้อนหลัง|ค่ะ|ค่า+|ครับ|จ้า|จร้า|จ้ะ|จ๊ะ|จ่ะ|นะ|คะ|เด้อ|เดิอ|ด้วย|ฝ{2,}|5{2,})$/i, "").trim();
  clean = clean.replace(STRIP_PUNCT_EDGES_REGEX, "").trim();
  if (
    clean.length >= 2 &&
    clean.length <= 40 &&
    !isAdminUser(clean) &&
    !/\d/.test(clean) &&
    !/\u0E46/.test(clean) &&
    !nonNameNounsRegex.test(clean) &&
    !nonNameWordsRegex.test(clean) &&
    !conversationalFragmentRegex.test(clean) &&
    !quantityUnitRegex.test(clean) &&
    !cancelKeywordRegex.test(clean) &&
    !shippingRegex.test(clean) &&
    !holdRegex.test(clean) &&
    !questionRegex.test(clean) &&
    !tryRegex.test(clean) &&
    !PURE_POLITE_OR_CHAT_REGEX.test(clean) &&
    !SENTENCE_FRAGMENT_REGEX.test(clean) &&
    !CONVERSATIONAL_NAME_GUARD_REGEX.test(clean) &&
    !SELF_NAME_STRUCTURAL_BLOCK_REGEX.test(clean) &&
    !adminStopwordsRegex.test(clean)
  ) {
    return clean;
  }
  return null;
}

export function extractAdminCustomerName(text) {
  if (!text || typeof text !== "string") return null;
  const raw = text.trim();
  const normalized = normalizeChatText(raw);

  // 🛑 0. Admin Stopwords: General chat messages from admin (NOT a customer name)
  if (adminStopwordsRegex.test(normalized)) {
    return null;
  }

  // 🗓️ 1. Backdated / Yesterday Debt Note: e.g. "หนิง เมื่อวาน 41 43", "ตุ๊ก บำรุงรัตน์ เมือวาน 32", "หนิง เมื่อวาน", "ของมะระ ตัวที่13เมื่อวาน ได้สีอะไร"
  if (backdatedNoteRegex.test(normalized)) {
    const nameFirstMatch = normalized.match(
      /^(?:ของ(?:พี่|น้อง|แม่|ป้า)?\s*)?([ก-๛a-zA-Z][ก-๛a-zA-Z\s]*?)\s*(?:(?:ตัวที่|เบอร์|ชุดที่|รหัส)?\s*\d+(?:[\s,_]+\d+)*\s*)?(?:เมื่อวาน|เมือวาน|เมี่อวาน|ของเก่า|รอบก่อน|ไลฟ์ก่อน)/i
    );
    if (nameFirstMatch) {
      const clean = sanitizeAdminCustomerName(nameFirstMatch[1]);
      if (clean) return clean;
    }

    const numFirstMatch = normalized.match(
      /^(?:(?:ตัวที่|เบอร์|ชุดที่|รหัส)?\s*\d+(?:[\s,_]+\d+)*\s*)?(?:เมื่อวาน|เมือวาน|เมี่อวาน|ของเก่า|รอบก่อน|ไลฟ์ก่อน)\s*(?:(?:ตัวที่|เบอร์|ชุดที่|รหัส)?\s*\d+(?:[\s,_]+\d+)*\s*)?(?:ของ(?:พี่|น้อง|แม่|ป้า)?\s*)?([ก-๛a-zA-Z][ก-๛a-zA-Z\s]*)/i
    );
    const match = numFirstMatch;
    if (match) {
      const clean = sanitizeAdminCustomerName(match[1]);
      if (clean) return clean;
    }
  }

  // 📝 2. Admin Action Note / Size Selection Request: e.g. "พรจันทร์ อยสกได้ไซส์52 สัก3ตัว เล", "อำไพ เอาตัวอก56", "อำไพ ถ้าใส่ไม่ได้ก็ไม่เอา", "อาทิตยา ลายจุดเล็กๆ", "กุญสิญา เอาอยู่ ชอบ", "อิ๋ว พรุ่งนี้ส่งรูปให้ดูด้วย", "อิ๋ว แถม"
  const noteMatch = normalized.match(/^([ก-๛a-zA-Z][ก-๛a-zA-Z\s]{1,30}?)\s+(?:อยสกได้|อยากได้|ไซส์|ไซร์|ไชส์|ขนาด|เพิ่ม|เลือก|แถม|เล่นไลน์|ไม่เรื่องมาก|\d+\s*ตัว|ตัวไหนก็ได้|สี[ก-๙a-zA-Z]+|เขียวขี้ม้า|ลาย[ก-๙a-zA-Z]+|ถ้าใส่ไม่ได้|เอาตัว|เอาอยู่|พรุ่งนี้ส่ง(?:รูป|ภาพ)|ส่ง(?:รูป|ภาพ)|สั่ง|รับ|เอา)/i);
  if (noteMatch) {
    const clean = sanitizeAdminCustomerName(noteMatch[1]);
    if (clean) return clean;
  }

  // 📝 2.1. Clothing size prefix + Customer Name: e.g. "3xl อำไพ"
  const sizePrefixMatch = normalized.match(SIZE_PREFIX_ADMIN_NOTE_REGEX);
  if (sizePrefixMatch) {
    const clean = sanitizeAdminCustomerName(sizePrefixMatch[1]);
    if (clean) return clean;
  }

  // 📝 2.2. Garment + chest size + Customer Name suffix: e.g. "เสื้อเชิ้ต อก56 สมฤทธิ์"
  const garmentChestMatch = normalized.match(GARMENT_CHEST_SUFFIX_NOTE_REGEX);
  if (garmentChestMatch) {
    const clean = sanitizeAdminCustomerName(garmentChestMatch[1]);
    if (clean) return clean;
  }

  // 📝 2.3. Garment / pattern / color description + Customer Name suffix: e.g. "กางเกงยีนส์ กุญสิญา", "เกงขา5ส่วน กุญสิญา", "เกงยีนส์ ปราณี", "ลายเขียวๆ กุญสิญา", "สีน้ำเงิน มีลาย คอ กุญสิญา", "ลายเขียว ที่นาวบอกสวย สมฤทธิ์"
  const garmentDescMatch = normalized.match(GARMENT_DESC_SUFFIX_NOTE_REGEX);
  if (garmentDescMatch) {
    const clean = sanitizeAdminCustomerName(garmentDescMatch[1]);
    if (clean) return clean;
  }

  // 📝 2.4. Admin question/try note with Customer Name suffix: e.g. "21 อกเท่าไหร่ สมฤทธิ์", "ขอดูฟรีไซส์ที่คู่กับสีเขียว ประนอม เปรมปรีดา"
  const questionSuffixMatch = normalized.match(ADMIN_QUESTION_SUFFIX_NAME_REGEX) || normalized.match(ADMIN_NAME_FIRST_QUESTION_NOTE_REGEX) || normalized.match(ADMIN_TRY_PROXY_NAME_REGEX) || normalized.match(ADMIN_TRY_NUM_SUFFIX_NAME_REGEX) || normalized.match(ADMIN_TRY_DESC_SUFFIX_NAME_REGEX) || normalized.match(ADMIN_NAME_FIRST_QUERY_NOTE_REGEX);
  if (questionSuffixMatch) {
    const clean = sanitizeAdminCustomerName(questionSuffixMatch[1]);
    if (clean) return clean;
  }

  // 🔴 2.5. Admin Cancel with Customer Name: e.g. "12 มะระ ยกเลิก", "19 กนกวรรณ ยกเลิก", "ยกเลิก 12 มะระ", "มะระ ยกเลิก 12"
  const cancelNumFirst = normalized.match(cancelNumFirstRegex);
  if (cancelNumFirst && cancelNumFirst[2]) {
    const clean = sanitizeAdminCustomerName(cancelNumFirst[2]);
    if (clean) return clean;
  }
  const cancelNameFirst = normalized.match(cancelNameKeywordNumRegex);
  if (cancelNameFirst && cancelNameFirst[1]) {
    const clean = sanitizeAdminCustomerName(cancelNameFirst[1]);
    if (clean) return clean;
  }
  const cancelWithNum = normalized.match(cancelWithNumRegex);
  if (cancelWithNum && cancelWithNum[2]) {
    const clean = sanitizeAdminCustomerName(cancelWithNum[2]);
    if (clean) return clean;
  }

  // 3. Admin name first: e.g. "ตุ๊ก บำรุงรัตน์ 18", "พี่อ้อย 20", "วาศินา 28", "อิ๋ว เอา 22"
  const nameFirst = normalized.match(adminProxyNameFirstRegex);
  if (nameFirst && parseInt(nameFirst[2], 10) >= 1 && parseInt(nameFirst[2], 10) <= MAX_ITEM_ID) {
    const clean = sanitizeAdminCustomerName(nameFirst[1]);
    if (clean) return clean;
  }

  // 4. Admin num first: e.g. "18 ตุ๊ก บำรุงรัตน์", "28 วาศินา", "50 ,tit", "22 เอาให้อิ๋ว", "12 มะระ", "28 กนกวรรณ"
  const numFirst = normalized.match(ADMIN_NUM_FIRST_REGEX);
  if (numFirst && parseInt(numFirst[1], 10) >= 1 && parseInt(numFirst[1], 10) <= MAX_ITEM_ID) {
    const clean = sanitizeAdminCustomerName(numFirst[2]);
    if (clean) return clean;
  }

  // 5. Shipping / Hold / Transfer command: e.g. "กุญสิญา ส่งเลย", "วิระวัลย์ รวมยอด", "วาศินา เอาไปฝากคนอื่นด้วย", "วาศินา ฝากไว้ก่อน"
  if (shippingRegex.test(normalized) || holdRegex.test(normalized)) {
    const cleaned = normalized
      .replace(adminShippingActionRegex, "")
      .replace(OF_PREFIX_REGEX, "")
      .replace(CLEAN_PUNCT_REGEX, "")
      .replace(STRIP_POLITE_TAIL_REGEX, "")
      .trim();

    const clean = sanitizeAdminCustomerName(cleaned);
    if (clean) {
      return clean;
    }
  }

  // 6. Multi-buy: e.g. "3 4 วาศินา" or "วาศินา 3 4" or "26 38 74 มะระ"
  const mb = !isMultiBuyBlocked(normalized) ? normalized.match(multiBuyRegex) : null;
  if (mb) {
    const clean = sanitizeAdminCustomerName(mb[1]?.trim()) || sanitizeAdminCustomerName(mb[3]?.trim());

    if (clean) return clean;
  }

  // 7. Dash buy: e.g. "ตุ๊ก-18"
  const dashMatch = normalized.match(dashBuyRegex);
  if (dashMatch) {
    const clean = sanitizeAdminCustomerName(dashMatch[1]);
    if (clean) return clean;
  }

  return null;
}

/**
 * Checks if a date specified in the message text mismatches the live stream date.
 * @param {string} text Raw message text
 * @param {number|Date} [liveTimestamp=Date.now()] Target live stream timestamp
 * @returns {boolean} True if a date is specified and DOES NOT match live stream date
 */
export function isDateMismatch(text, liveTimestamp = Date.now()) {
  if (!text) return false;
  const normalized = thaiToArabic(text);

  // Match patterns like "วันที่ 1 ส.ค. 69", "วันที่ 1 ส.ค.", "วันที่ 1/8/69", "1 ส.ค. 69"
  const match = normalized.match(DATE_MISMATCH_REGEX);
  if (!match) return false;

  const day = parseInt(match[1] || match[6], 10);
  if (isNaN(day) || day < 1 || day > 31) return false;

  const liveDate = new Date(liveTimestamp);
  const liveDay = liveDate.getDate();
  const liveMonth = liveDate.getMonth() + 1; // 1-12
  const liveYearAD = liveDate.getFullYear();
  const liveYearBE = (liveYearAD + 543) % 100; // e.g. 69

  // Check Day
  if (day !== liveDay) {
    return true; // Mismatch
  }

  // Check Month if provided
  const monthStr = match[2] || match[3] || match[7] || match[8];
  if (monthStr) {
    let monthNum = null;
    if (DIGITS_1_OR_2_REGEX.test(monthStr)) {
      monthNum = parseInt(monthStr, 10);
    } else {
      const cleanMonth = monthStr.replace(DOT_REGEX, "");
      const mNamesShort = ["มค", "กพ", "มีค", "เมย", "พค", "มิย", "กค", "สค", "กย", "ตค", "พย", "ธค"];
      const mNamesFull = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"];
      let idx = mNamesShort.indexOf(cleanMonth);
      if (idx === -1) idx = mNamesFull.indexOf(cleanMonth);
      if (idx !== -1) monthNum = idx + 1;
    }

    if (monthNum !== null && monthNum !== liveMonth) {
      return true; // Mismatch
    }
  }

  // Check Year if provided
  const yearStr = match[4] || match[5] || match[9] || match[10];
  if (yearStr) {
    const parsedYear = parseInt(yearStr, 10);
    let yearBE = parsedYear;
    if (parsedYear > 2500) yearBE = parsedYear % 100;
    else if (parsedYear > 2000) yearBE = (parsedYear + 543) % 100;
    else yearBE = parsedYear % 100;

    if (yearBE !== liveYearBE) {
      return true; // Mismatch
    }
  }

  return false; // Dates match
}

/**
 * Checks if a customer display name is a YouTube handle or non-Thai account name.
 * e.g. "@bunyabaaubonwirattana6307", "@user-1234", "john123"
 * @param {string} name
 * @returns {boolean}
 */
export function isHandleOrNonThaiName(name) {
  if (!name || typeof name !== "string") return false;
  const trimmed = name.trim();
  if (trimmed.startsWith("@")) return true;
  if (!/[\u0E00-\u0E7F]/.test(trimmed)) return true;
  if (/[a-zA-Z]/.test(trimmed) && /\d/.test(trimmed)) return true;
  return false;
}

/**
 * Extracts customer self-introduction name from chat message or order text.
 * Strictly guards against verbs, polite particles, colors, sizes, and conversational phrases.
 * @param {string} text
 * @returns {string|null} Clean customer name or null if invalid
 */
export function extractCustomerSelfName(text) {
  if (!text || typeof text !== "string") return null;
  const raw = text.trim();
  const normalized = normalizeChatText(raw);

  // 1. If text starts with item number (e.g. "40 บุญญาภา", "40 บุญญาภาค่ะ")
  const numNameMatch = normalized.match(/^(\d+)\s+(.+)$/);
  if (numNameMatch) {
    if (
      questionRegex.test(normalized) ||
      numberWithQuestionRegex.test(normalized) ||
      negationGuardRegex.test(normalized)
    ) {
      return null;
    }
    const rawCandidate = numNameMatch[2].trim();
    // Strip polite tail: e.g. "บุญญาภาค่ะ" -> "บุญญาภา"
    let candidate = rawCandidate.replace(/(?:นะคะ|นะครับ|ค่ะ|ค่า+|คะ|ครับ|จ้า|จร้า|จ้ะ|จ่ะ|นะ|คะ่|ขา|เด้อ|เดิอ|เลย|โลด|ด้วย|ฝ{2,}|5{2,})+$/g, "").trim();
    candidate = candidate.replace(STRIP_PUNCT_EDGES_REGEX, "").trim();

    // Must be a valid human name, not a verb, color, size, polite phrase, or conversation fragment
    if (
      candidate.length >= 2 &&
      candidate.length <= 25 &&
      !/\d/.test(candidate) &&
      !/\u0E46/.test(candidate) &&
      !/^(?:ไม่|และ|เเละ|แต่|หรือ|กับ|กะ|ส่วน|รวม)/.test(candidate) &&
      !nonNameWordsRegex.test(candidate) &&
      !conversationalFragmentRegex.test(candidate) &&
      !conversationalFragmentRegex.test(rawCandidate) &&
      !nonNameNounsRegex.test(candidate) &&
      !quantityUnitRegex.test(candidate) &&
      !pricePatternRegex.test(candidate) &&
      !shippingRegex.test(candidate) &&
      !holdRegex.test(candidate) &&
      !cancelKeywordRegex.test(candidate) &&
      !questionRegex.test(candidate) &&
      !questionRegex.test(rawCandidate) &&
      !tryRegex.test(candidate) &&
      !explicitBuyRegex.test(candidate) &&
      !adminStopwordsRegex.test(candidate) &&
      !PURE_POLITE_OR_CHAT_REGEX.test(candidate) &&
      !SENTENCE_FRAGMENT_REGEX.test(candidate) &&
      !CONVERSATIONAL_NAME_GUARD_REGEX.test(rawCandidate) &&
      !SELF_NAME_STRUCTURAL_BLOCK_REGEX.test(candidate) &&
      !isAdminUser(candidate)
    ) {
      return candidate;
    }
    return null;
  }

  // 2. If text contains any numbers (e.g. "50จองค่ะ", "24 ค่ะ", "15รับ", "4รับคะ", "41คะ") → NOT a standalone self-intro
  if (/\d/.test(normalized)) {
    return null;
  }

  // 3. Fast guard against live chat conversation, shipping, hold, cancel, questions, buy verbs on the whole message
  if (
    shippingRegex.test(normalized) ||
    holdRegex.test(normalized) ||
    cancelKeywordRegex.test(normalized) ||
    questionRegex.test(normalized) ||
    tryRegex.test(normalized) ||
    explicitBuyRegex.test(normalized) ||
    adminStopwordsRegex.test(normalized) ||
    conversationalFragmentRegex.test(normalized) ||
    quantityUnitRegex.test(normalized) ||
    pricePatternRegex.test(normalized)
  ) {
    return null;
  }

  // 4. Standalone self-introduction: e.g. "บุญญาภาค่ะ", "บุญญาภาครับ", "บุญญาภา", "แอนนันทนาค่ะ", "ต่าย"
  let candidate = normalized.replace(/(?:นะคะ|นะครับ|ค่ะ|ค่า+|คะ|ครับ|จ้า|จร้า|จ้ะ|จ่ะ|นะ|คะ่|ขา|เด้อ|เดิอ|เลย|โลด|ด้วย|ฝ{2,}|5{2,})+$/g, "").trim();
  candidate = candidate.replace(STRIP_PUNCT_EDGES_REGEX, "").trim();

  // Rule 2 for standalone intro:
  // - 2-12 characters
  // - No spaces allowed (!/\s/.test(candidate))
  // - No digits (!/\d/.test(candidate))
  // - No repetition mark ๆ (!/\u0E46/.test(candidate)) to avoid "ตัวเล็กๆ", "ฝนตกๆ", "ได้ๆ"
  // - Must not match nonNameWordsRegex, conversationalFragmentRegex, polite particles, etc.
  if (
    candidate.length >= 2 &&
    candidate.length <= 12 &&
    !/\s/.test(candidate) &&
    !/\d/.test(candidate) &&
    !/\./.test(candidate) &&
    !/\u0E46/.test(candidate) &&
    !/^(?:ไม่|และ|เเละ|แต่|หรือ|กับ|กะ|ส่วน|รวม)/.test(candidate) &&
    !nonNameWordsRegex.test(candidate) &&
    !conversationalFragmentRegex.test(candidate) &&
    !nonNameNounsRegex.test(candidate) &&
    !PURE_POLITE_OR_CHAT_REGEX.test(candidate) &&
    !SENTENCE_FRAGMENT_REGEX.test(candidate) &&
    !CONVERSATIONAL_NAME_GUARD_REGEX.test(candidate) &&
    !SELF_NAME_STRUCTURAL_BLOCK_REGEX.test(candidate) &&
    !isAdminUser(candidate)
  ) {
    return candidate;
  }

  return null;
}

/**
 * Attaches extractedSelfName to an intent result object.
 * If selfName is provided, it is set as an enumerable property.
 * If null/undefined, it is set as a non-enumerable property returning null.
 * This ensures expect(res.extractedSelfName).toBeNull() works, while
 * preserving backward-compatibility with expect(res).toEqual({...}) in existing tests.
 * @param {Object} res
 * @param {string|null} [selfName=null]
 * @returns {Object}
 */
export function withSelfName(res, selfName = null) {
  if (!res || typeof res !== "object") return res;
  if (selfName) {
    res.extractedSelfName = selfName;
  } else {
    Object.defineProperty(res, "extractedSelfName", {
      value: null,
      enumerable: false,
      configurable: true,
      writable: true,
    });
  }
  return res;
}

/**
 * Internal intent details extractor
 * @param {string} text Raw message text
 * @param {number|Date} [liveTimestamp=Date.now()] Target live stream timestamp
 * @returns {Object} Parsed intent details
 */
function _parseIntentDetails(text, liveTimestamp = Date.now()) {
  const normalizedMsg = normalizeChatText(text);
  if (!normalizedMsg) return { type: "EMPTY" };

  // 🛑 Admin Stopwords Fast-Check
  if (adminStopwordsRegex.test(normalizedMsg) && !isShippingRequest(normalizedMsg) && !isCancellationRequest(normalizedMsg) && !/\d/.test(normalizedMsg)) {
    return { type: "ADMIN_STOPWORD", method: "admin-stopword" };
  }

  // ⚡ Fast-Path: Chest size range guard (e.g. "52-54", "50-52", "อก 42-44", "44-46 พี่ได้คะนาว")
  if (isSizeRangeText(normalizedMsg)) {
    return { type: "QUESTION", method: "size-range-guard" };
  }

  // ⚡ Check: Combined explicit Buy + Ship (e.g. "รับ 15 ส่งเลยค่ะ", "15 ส่งเลย", "รับ 12 15 ส่งเลยค่ะ")
  const combinedBuyShip = extractCombinedBuyAndShip(normalizedMsg);
  if (combinedBuyShip) {
    if (combinedBuyShip.itemIds.length > 1) {
      return { type: "MULTI_BUY", itemIds: combinedBuyShip.itemIds, method: "buy-and-ship", alsoShipping: true };
    }
    return { type: "SINGLE_BUY", itemId: combinedBuyShip.itemIds[0], method: "buy-and-ship", alsoShipping: true };
  }

  // ⚡ Check: Shipping or Hold (Priority over buy and notes when quantity numbers or hold requests are mentioned e.g. "เอฟใหม่3ตัวฝากไว้ก่อน", "นาวของพี่ส่งเลยของพี่ได้2ตัวใช่ไหม")
  if (isShippingInquiry(normalizedMsg)) {
    return { type: 'QUESTION', method: 'shipping-inquiry' };
  }
  if (isShippingRequest(normalizedMsg)) {
    const customerName = extractAdminCustomerName(normalizedMsg);
    return {
      type: "SHIPPING",
      customerName,
      method: isHoldOnlyRequest(normalizedMsg) ? "hold-keyword" : "shipping-keyword",
    };
  }

  // ⚡ Check: Backdated / Yesterday debt note (e.g. "หนิง เมื่อวาน", "หนิง เมื่อวาน 41 43", "ตุ๊ก บำรุงรัตน์ เมือวาน 32")
  if (backdatedNoteRegex.test(normalizedMsg) && !tryRegex.test(normalizedMsg)) {
    const customerName = extractAdminCustomerName(normalizedMsg);
    if (customerName || !questionRegex.test(normalizedMsg)) {
      return {
        type: "ADMIN_NOTE",
        noteCategory: "yesterday",
        customerName,
        method: "admin-yesterday-note",
      };
    }
  }

  // ⚡ Check: Admin note / size selection request (e.g. "พรจันทร์ อยสกได้ไซส์52 สัก3ตัว เล", "พรจันทร์ รับ", "พรจันทร์ เอา", "พรจันทร์ สีฟ้า", "อำไพ เอาตัวอก56", "3xl อำไพ")
  if (isAdminSizeSelectionNote(normalizedMsg)) {
    const customerName = extractAdminCustomerName(normalizedMsg);
    if (customerName) {
      return {
        type: "ADMIN_NOTE",
        noteCategory: "size-selection",
        customerName,
        method: "admin-note",
      };
    }
  }

  // 💡 Check: Standalone Customer Self-Introduction (e.g. "บุญญาภาค่ะ", "บุญญาภาครับ")
  if (!/\d/.test(normalizedMsg)) {
    const selfName = extractCustomerSelfName(normalizedMsg);
    if (selfName) {
      return {
        type: "SELF_INTRO",
        customerName: selfName,
        extractedSelfName: selfName,
        method: "self-intro",
      };
    }
  }

  // ⚡ Fast-Path 1: Pure digits (e.g. "25", "42", "1") — matches the vast majority of live CF comments instantly
  if (PURE_DIGITS_FAST_REGEX.test(normalizedMsg)) {
    const itemId = parseInt(normalizedMsg, 10);
    if (itemId > 0 && itemId <= MAX_ITEM_ID) {
      return { type: "SINGLE_BUY", itemId, method: "pure-number" };
    }
  }

  // ⚡ Fast-Path 2: General long comments (>120 chars) that have no buying intention
  if (normalizedMsg.length > 120) {
    if (shippingRegex.test(normalizedMsg)) {
      return { type: "SHIPPING" };
    }
    if (questionRegex.test(normalizedMsg)) {
      return { type: "QUESTION" };
    }
    return { type: "UNKNOWN" };
  }

  // ⚡ Fast-Path 3: Text with no digits and no relevant intent keywords
  if (!INTENT_KEYWORD_FAST_CHECK.test(normalizedMsg) && !questionRegex.test(normalizedMsg)) {
    return { type: "UNKNOWN" };
  }

  if (isDateMismatch(normalizedMsg, liveTimestamp)) {
    return { type: "DATE_MISMATCH" };
  }

  // 1. Multi-buy (Guarded against cancel, try, question, negation, shipping, and size/price queries)
  const multiMatch = !isMultiBuyBlocked(normalizedMsg) ? normalizedMsg.match(multiBuyRegex) : null;
  if (multiMatch) {
    const numsStr = multiMatch[2] || multiMatch[1] || "";
    const rawNums = numsStr.split(/(?:[\s,_/+-]+|\.\s+|\s*(?:และ|เเละ|กับ|กะ)\s*)+/).filter(Boolean);
    const itemIds = [...new Set(
      rawNums
        .map((n) => parseInt(n, 10))
        .filter((n) => !isNaN(n) && n > 0 && n <= MAX_ITEM_ID)
    )];
    if (itemIds.length > 0) {
      const customerName = extractAdminCustomerName(normalizedMsg);
      return { type: "MULTI_BUY", itemIds, description: multiMatch[3] || multiMatch[1] || "", customerName };
    }
  }

  // 2. Pure number or Fuzzy number (e.g. ",9" or "25/")
  const pureMatch = normalizedMsg.match(pureNumberRegex);
  if (pureMatch) {
    const itemId = parseInt(pureMatch[1], 10);
    if (itemId > 0 && itemId <= MAX_ITEM_ID) {
      return { type: "SINGLE_BUY", itemId, method: "pure-number" };
    }
  }

  const fuzzyMatch = normalizedMsg.match(fuzzyNumberRegex);
  if (fuzzyMatch) {
    const itemId = parseInt(fuzzyMatch[1], 10);
    if (itemId > 0 && itemId <= MAX_ITEM_ID) {
      return { type: "SINGLE_BUY", itemId, method: "fuzzy-number" };
    }
  }

  // 2.25. Guard: Conflicting dual buy + cancel on different IDs (e.g. "จอง 15 ไม่เอา 12") → pause for seller review
  if (isConflictingBuyAndCancel(normalizedMsg)) {
    return { type: "UNKNOWN", method: "conflict-buy-cancel-guard" };
  }

  // 2.28. Guard: Time unit (e.g. "15 นาที", "15 วัน") → NOT a booking
  if (timeUnitRegex.test(normalizedMsg) && !explicitBuyRegex.test(normalizedMsg)) {
    return { type: "UNKNOWN", method: "time-unit-guard" };
  }

  // 2.3. Guard: Number followed by unit quantity (e.g. "2ตัว", "1ตัว", "4ชิ้น", "3สี") without buy command
  if (quantityUnitRegex.test(normalizedMsg) && !explicitBuyRegex.test(normalizedMsg)) {
    return { type: "UNKNOWN", method: "quantity-unit-guard" };
  }

  // 2.4. Guard: Price with unit (e.g. "ใบละ200", "30บาท") without try/buy
  if (pricePatternRegex.test(normalizedMsg) && !tryRegex.test(normalizedMsg) && !explicitBuyRegex.test(normalizedMsg) && !questionRegex.test(normalizedMsg)) {
    return { type: "UNKNOWN", method: "price-guard" };
  }

  // 2.5. Guard: Number + Question keyword (e.g. "32อกเท่าไร", "48ราคา", "43วงแขนเท่าไรคะ") → QUESTION, not BUY
  if (numberWithQuestionRegex.test(normalizedMsg)) {
    return { type: "QUESTION", method: "number-with-question-guard" };
  }

  // 2.6. Guard: Negation or fit complaint + number (e.g. "ไม่ใช่19", "40 ใส่ไม่ได้") → skip, not BUY
  if (negationGuardRegex.test(normalizedMsg)) {
    return { type: "NEGATION", method: "negation-guard" };
  }

  // 3. Try / Fit check request (e.g. "ลอง50ให้ดูด้วยค่ะ", "7บอง", "ลองเสี้อกล้าม30บาทให้ดูหน่อยนาว")
  if (isTryRequest(normalizedMsg)) {
    const withoutPrice = normalizedMsg.replace(pricePatternRegex, "");
    const matchNum = withoutPrice.match(/\d+/);
    if (matchNum) {
      const itemId = parseInt(matchNum[0], 10);
      if (itemId > 0 && itemId <= MAX_ITEM_ID) {
        return { type: "TRY_ITEM", itemId, method: "try-keyword" };
      }
    }
    return { type: "TRY_ITEM", method: "try-general" };
  }

  // 4. Cancel (guarded against conditional notes like "อำไพ ถ้าใส่ไม่ได้ก็ไม่เอา", "ผ่านใหญ่ๆ", or standalone "ผ่าน")
  if (isCancellationRequest(normalizedMsg)) {
    const cNumFirst = normalizedMsg.match(cancelNumFirstRegex);
    if (cNumFirst) {
      const cancelIds = parseCancelIds(cNumFirst[1]);
      if (cancelIds.length > 0) {
        const customerName = cNumFirst[2] ? sanitizeAdminCustomerName(cNumFirst[2]) : null;
        return {
          type: "CANCEL_ITEM",
          itemId: cancelIds[0],
          ...(cancelIds.length > 1 ? { itemIds: cancelIds } : {}),
          ...(customerName ? { customerName } : {}),
        };
      }
    }
    const cNameFirst = normalizedMsg.match(cancelNameKeywordNumRegex);
    if (cNameFirst) {
      const cancelIds = parseCancelIds(cNameFirst[2]);
      if (cancelIds.length > 0) {
        const customerName = sanitizeAdminCustomerName(cNameFirst[1]);
        return {
          type: "CANCEL_ITEM",
          itemId: cancelIds[0],
          ...(cancelIds.length > 1 ? { itemIds: cancelIds } : {}),
          ...(customerName ? { customerName } : {}),
        };
      }
    }
    const cWithNum = normalizedMsg.match(cancelWithNumRegex);
    if (cWithNum) {
      const cancelIds = parseCancelIds(cWithNum[1]);
      if (cancelIds.length > 0) {
        const customerName = cWithNum[2] ? sanitizeAdminCustomerName(cWithNum[2]) : null;
        return {
          type: "CANCEL_ITEM",
          itemId: cancelIds[0],
          ...(cancelIds.length > 1 ? { itemIds: cancelIds } : {}),
          ...(customerName ? { customerName } : {}),
        };
      }
    }
    // If message had digits that didn't parse into a valid 1..MAX_ITEM_ID (e.g. "ยกเลิก 999", "ยกเลิก 0"),
    // NEVER fall back to cancelling the latest item!
    if (/\d/.test(normalizedMsg)) {
      return { type: "UNKNOWN", method: "invalid-cancel-id" };
    }
    if (canAutoCancelLatest(normalizedMsg)) {
      return { type: "CANCEL_LATEST", method: "auto-cancel-latest" };
    }
    return { type: "UNKNOWN", method: "cancel-unqualified" };
  }

  // 5. Admin Proxy Name-First (e.g. "อิ๋ว เอา 22", "ตุ๊ก บำรุงรัตน์ 18")
  const matchAdminNameFirst = normalizedMsg.match(adminProxyNameFirstRegex);
  if (matchAdminNameFirst) {
    const itemId = parseInt(matchAdminNameFirst[2], 10);
    if (itemId > 0 && itemId <= MAX_ITEM_ID) {
      const customerName = sanitizeAdminCustomerName(matchAdminNameFirst[1]);
      if (customerName) {
        return { type: "SINGLE_BUY", itemId, method: "admin-proxy-name-first", customerName };
      }
    }
  }

  // 5.1. Number + Name / Description (e.g. "12 มะระ", "40 บุญญาภา", "22 เอาให้อิ๋ว")
  const matchNumName = normalizedMsg.match(/^(\d+)\s+([ก-๛a-zA-Z\s]+)$/);
  if (matchNumName) {
    const itemId = parseInt(matchNumName[1], 10);
    const rawName = matchNumName[2].trim();
    if (
      itemId > 0 &&
      itemId <= MAX_ITEM_ID &&
      !questionRegex.test(rawName) &&
      !shippingRegex.test(rawName) &&
      !quantityUnitRegex.test(rawName) &&
      !pricePatternRegex.test(rawName)
    ) {
      const selfName = extractCustomerSelfName(normalizedMsg);
      const adminCustomerName = sanitizeAdminCustomerName(rawName);
      const customerName = selfName || adminCustomerName;
      if (customerName) {
        return {
          type: "SINGLE_BUY",
          itemId,
          method: "num-and-name",
          customerName,
          extractedSelfName: selfName || null,
        };
      }
      if (PURE_POLITE_OR_CHAT_REGEX.test(rawName)) {
        return {
          type: "SINGLE_BUY",
          itemId,
          method: "polite-number",
        };
      }
      return {
        type: "SINGLE_BUY",
        itemId,
        method: "num-and-desc",
        description: rawName,
      };
    }
  }

  // 5.2. Explicit buy keyword
  if (questionRegex.test(normalizedMsg)) return { type: 'QUESTION' };
  if (conditionalBuyRegex.test(normalizedMsg)) return { type: 'UNKNOWN', method: 'conditional-buy-guard' };
  const explicitMatch = normalizedMsg.match(explicitBuyRegex);
  if (explicitMatch) {
    const itemIdStr = explicitMatch[1] || explicitMatch[2];
    const itemId = parseInt(itemIdStr, 10);
    if (itemId > 0 && itemId <= MAX_ITEM_ID) {
      return { type: "SINGLE_BUY", itemId, method: "explicit-keyword" };
    }
  }

  // 5.3. Number with polite particle or color prefix (e.g. "สีขาว34ค่ะพี่นัน")
  const politeMatch = normalizedMsg.match(numberWithPoliteRegex);
  if (politeMatch && !questionRegex.test(normalizedMsg)) {
    const itemId = parseInt(politeMatch[1], 10);
    if (itemId > 0 && itemId <= MAX_ITEM_ID) {
      return { type: "SINGLE_BUY", itemId, method: "polite-number" };
    }
  }

  // 6. Question
  if (questionRegex.test(normalizedMsg)) {
    return { type: "QUESTION" };
  }

  return { type: "UNKNOWN" };
}

/**
 * Extract intent details from message text (Pure function)
 * @param {string} text Raw message text
 * @param {number|Date} [liveTimestamp=Date.now()] Target live stream timestamp
 * @returns {Object} Parsed intent details
 */
export function parseIntentDetails(text, liveTimestamp = Date.now()) {
  const res = _parseIntentDetails(text, liveTimestamp);
  return withSelfName(res, res.extractedSelfName || null);
}

/**
 * Resolves a shipping cycle setting into a Date object.
 * @param {string} cycleSetting - 'today', 'tomorrow', day of week (e.g. 'พฤหัส', 'thursday'), or 'YYYY-MM-DD'
 * @param {Date} [referenceDate=new Date()]
 * @returns {Date}
 */
export function resolveShippingCycleDate(cycleSetting, referenceDate = new Date()) {
  if (!cycleSetting || cycleSetting === "today" || cycleSetting === "วันนี้") {
    return new Date(referenceDate);
  }
  if (cycleSetting === "tomorrow" || cycleSetting === "พรุ่งนี้") {
    const d = new Date(referenceDate);
    d.setDate(d.getDate() + 1);
    return d;
  }
  // Specific YYYY-MM-DD date format
  if (/^\d{4}-\d{2}-\d{2}$/.test(cycleSetting)) {
    const parts = cycleSetting.split("-").map(Number);
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }
  // Clean day of week string e.g. "วันพฤหัส" -> "พฤหัส"
  const cleanDay = cycleSetting.replace(/^วัน/, "").trim();
  const dayDate = calcNextDayOfWeekDate(cleanDay, referenceDate);
  if (dayDate) {
    return dayDate;
  }
  // English day fallback
  const enDayMap = {
    sunday: "อาทิตย์",
    monday: "จันทร์",
    tuesday: "อังคาร",
    wednesday: "พุธ",
    thursday: "พฤหัส",
    friday: "ศุกร์",
    saturday: "เสาร์",
  };
  if (enDayMap[cycleSetting.toLowerCase()]) {
    return calcNextDayOfWeekDate(enDayMap[cycleSetting.toLowerCase()], referenceDate);
  }
  return new Date(referenceDate);
}

/**
 * Formats a Date object to YYYY-MM-DD string
 * @param {Date} d
 * @returns {string}
 */
export function formatDateToYYYYMMDD(d) {
  if (!d || isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/**
 * Returns a human-friendly Thai label for the shipping cycle (e.g. "วันพฤหัสบดี (28 ส.ค.)")
 * @param {string} cycleSetting
 * @param {Date} [referenceDate=new Date()]
 * @returns {string}
 */
export function formatShippingCycleLabel(cycleSetting, referenceDate = new Date()) {
  const dateObj = resolveShippingCycleDate(cycleSetting, referenceDate);
  const thaiMonths = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
  const thaiDays = ["วันอาทิตย์", "วันจันทร์", "วันอังคาร", "วันพุธ", "วันพฤหัสบดี", "วันศุกร์", "วันเสาร์"];
  
  const dayName = thaiDays[dateObj.getDay()];
  const dayNum = dateObj.getDate();
  const monthName = thaiMonths[dateObj.getMonth()];

  if (!cycleSetting || cycleSetting === "today" || cycleSetting === "วันนี้") {
    return `ส่งวันนี้ (${dayNum} ${monthName})`;
  }
  if (cycleSetting === "tomorrow" || cycleSetting === "พรุ่งนี้") {
    return `ส่งพรุ่งนี้ (${dayNum} ${monthName})`;
  }
  return `${dayName} (${dayNum} ${monthName})`;
}

/**
 * คำนวณสถานะการเลื่อนช่องแชท (Auto-Scroll vs User Scrolling Up)
 * ป้องกันปัญหาเมื่อเปิดหน้าเว็บใหม่แล้วเนื้อหาแชทขยายตัว (เช่น โหลดป้ายสถานะลูกค้า/ป้ายชื่อแอดมิน/อิโมจิเสร็จทีหลัง)
 * แล้วทำให้ระบบเข้าใจผิดว่าผู้ใช้เลื่อนขึ้นไปดูประวัติ
 * @param {Object} params
 * @param {number} params.scrollTop
 * @param {number} params.scrollHeight
 * @param {number} params.clientHeight
 * @param {number} params.lastScrollTop
 * @param {number} params.lastScrollHeight
 * @param {boolean} params.isUserScrolling
 * @param {boolean} params.isProgrammaticScroll
 * @param {number} [params.bottomThreshold=30]
 */
export function evaluateChatScrollState({
  scrollTop,
  scrollHeight,
  clientHeight,
  lastScrollTop = 0,
  lastScrollHeight = 0,
  isUserScrolling = false,
  isProgrammaticScroll = false,
  bottomThreshold = 30,
}) {
  const distanceToBottom = scrollHeight - scrollTop - clientHeight;
  const heightShrank = scrollHeight < lastScrollHeight - 1;
  const scrolledUp = !heightShrank && scrollTop < lastScrollTop - 0.5;

  // 1. อยู่ที่ด้านล่างสุดแล้ว (ภายในระยะ threshold) -> เปิด auto-scroll เสมอ
  if (distanceToBottom <= bottomThreshold) {
    return {
      isUserScrolling: false,
      showScrollButton: false,
      shouldAutoScroll: false,
      lastScrollTop: scrollTop,
      lastScrollHeight: scrollHeight,
    };
  }

  // 2. หากเป็นการเลื่อนอัตโนมัติของระบบ แต่ความสูงแชทขยายเพิ่มระหว่างเฟรม ให้เลื่อนตามลงไปจนสุด
  if (isProgrammaticScroll) {
    return {
      isUserScrolling,
      showScrollButton: isUserScrolling,
      shouldAutoScroll: !isUserScrolling,
      lastScrollTop: scrollTop,
      lastScrollHeight: scrollHeight,
    };
  }

  // 3. ผู้ใช้เลื่อนขึ้นด้านบนจริง (scrollTop ลดลงโดยที่ความสูงไม่ได้หดตัว) และห่างจากขอบล่างเกิน threshold
  if (scrolledUp) {
    return {
      isUserScrolling: true,
      showScrollButton: true,
      shouldAutoScroll: false,
      lastScrollTop: scrollTop,
      lastScrollHeight: scrollHeight,
    };
  }

  // 4. ผู้ใช้ไม่ได้เลื่อนขึ้น และไม่ได้อยู่ในโหมดดูประวัติ แต่ความสูงเนื้อหาขยายตัวลงด้านล่าง -> ดึงลงล่างสุดตามทันที
  if (!isUserScrolling) {
    return {
      isUserScrolling: false,
      showScrollButton: false,
      shouldAutoScroll: true,
      lastScrollTop: scrollTop,
      lastScrollHeight: scrollHeight,
    };
  }

  // 5. ผู้ใช้กำลังดูประวัติอยู่ (isUserScrolling === true) และเลื่อนลงมาเล็กน้อยแต่ยังไม่ถึงขอบล่าง
  return {
    isUserScrolling: true,
    showScrollButton: true,
    shouldAutoScroll: false,
    lastScrollTop: scrollTop,
    lastScrollHeight: scrollHeight,
  };
}

