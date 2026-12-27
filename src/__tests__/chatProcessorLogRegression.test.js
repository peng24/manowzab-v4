import { beforeEach, afterEach, describe, it, expect, vi } from 'vitest';
import { useChatProcessor } from '../composables/useChatProcessor';

const state = vi.hoisted(() => ({
  stock: { stockSize: 50, stockData: {}, processOrder: vi.fn(), processCancel: vi.fn(),
    updateStockSize: vi.fn(), findMostRecentItemForUser: vi.fn() },
  chat: { seenMessageIds: {}, sendMessageToFirebase: vi.fn() },
  system: { currentVideoId: 'log-regression', shippingCycle: 'today', isSoundOn: false },
  nick: { nicknames: {}, hasNickname: vi.fn(), getNickname: vi.fn(), getPhoneticName: vi.fn() },
  banned: false, update: vi.fn(), push: vi.fn(), queueAudio: vi.fn(),
}));
vi.mock('../stores/stock', () => ({ useStockStore: () => state.stock }));
vi.mock('../stores/chat', () => ({ useChatStore: () => state.chat }));
vi.mock('../stores/system', () => ({ useSystemStore: () => state.system }));
vi.mock('../stores/nickname', () => ({ useNicknameStore: () => state.nick }));
vi.mock('../stores/voiceLearning', () => ({ useVoiceLearningStore: () => ({}) }));
vi.mock('../stores/blacklist', () => ({ useBlacklistStore: () => ({ isBanned: () => state.banned }) }));
vi.mock('../composables/useFirebase', () => ({ db: {} }));
vi.mock('../composables/useAudio', () => ({ useAudio: () => ({ queueAudio: state.queueAudio, playSfx: vi.fn(), resetVoice: vi.fn() }) }));
vi.mock('../services/YouTubeLiveChat', () => ({ extractMessageRuns: () => null }));
vi.mock('../utils/deliverySync', () => ({ resolveDeliveryUid: vi.fn().mockResolvedValue('delivery-test') }));
vi.mock('../utils/smartAnswerUtils', () => ({ isSmartQuestionText: () => false }));
vi.mock('../utils/logger', () => ({ logger: new Proxy({}, { get: () => vi.fn() }) }));
vi.mock('sweetalert2', () => ({ default: { mixin: () => ({ fire: vi.fn() }), fire: vi.fn() } }));
vi.mock('firebase/database', () => ({
  ref: (_db, path) => ({ path }), update: (...args) => state.update(...args), push: (...args) => state.push(...args),
  set: vi.fn(), get: vi.fn(), onValue: vi.fn(), onChildAdded: vi.fn(), query: vi.fn(), limitToLast: vi.fn(),
}));
let processor, seq = 0;
beforeEach(() => {
  vi.useFakeTimers(); vi.clearAllMocks(); state.banned = false;
  state.system.currentVideoId = 'log-regression';
  state.stock.stockData = { 15: { uid: 'test-user', owner: 'ลูกค้าทดสอบ', price: 100, time: Date.now() } };
  state.stock.processOrder.mockResolvedValue({ success: true, action: 'claimed' });
  state.stock.processCancel.mockResolvedValue({ success: true, previousOwner: 'ลูกค้าทดสอบ' });
  state.stock.findMostRecentItemForUser.mockReturnValue(99);
  state.chat.sendMessageToFirebase.mockResolvedValue(); state.update.mockResolvedValue(); state.push.mockResolvedValue();
  state.nick.hasNickname.mockReturnValue(true); state.nick.getNickname.mockReturnValue('ลูกค้าทดสอบ');
  state.nick.getPhoneticName.mockImplementation((_uid, name) => name);
  processor = useChatProcessor();
});
afterEach(() => vi.useRealTimers());
async function process(text, admin = false) {
  let failure;
  const result = processor.processMessage({ id: `log-${++seq}`, snippet: { displayMessage: text, publishedAt: new Date().toISOString() },
    authorDetails: { channelId: 'test-user', displayName: admin ? 'Manowzab' : 'ลูกค้าทดสอบ', isChatOwner: admin } }).catch(error => { failure = error; });
  await vi.advanceTimersByTimeAsync(90); await result;
  if (failure) throw failure;
  return state.chat.sendMessageToFirebase.mock.calls.at(-1)?.[1];
}

describe('actual chat processor log safety', () => {
  it.each(['พุง54คะนาว ถ้าถคงใส่ได้คะ รบกวนด้วยคะ', 'นาววัดพุง', '51คะได้ไซด์พี่ไหมคะ'])
    ('does not send measurement questions into stock: %s', async text => {
      const chat = await process(text);
      expect(state.stock.processOrder).not.toHaveBeenCalled();
      expect(state.stock.processCancel).not.toHaveBeenCalled();
      expect(chat.type).toBe('question');
    });
  it.each(['มีฝากไหมนาว', 'ขอสอบถามค่ะ.มีเก็บเงินปลายทางรึเปล่าค่ะ.', 'ส่งวันเสาร์ได้ไหมคะ', 'ส่งแล้วหรือยังคะ'])
    ('does not mark shipping readiness or create a date for an inquiry: %s', async text => {
      const chat = await process(text);
      expect(chat.type).toBe('question');
      expect(state.update).not.toHaveBeenCalled(); expect(state.push).not.toHaveBeenCalled();
    });
  it.each(['เก็บไว้ก่อนนะคะ', 'ยังไม่ส่งวันเสาร์นะคะ', 'ฝากไว้ก่อนแต่ส่งพรุ่งนี้'])
    ('does not assign delivery date to a hold: %s', async text => {
      await process(text);
      expect(state.update.mock.calls.some(([ref]) => ref.path.startsWith('delivery_customers/'))).toBe(false);
      expect(state.stock.processOrder).not.toHaveBeenCalled();
    });
  it.each([['เอาๆ6', 6], ['ได้คะ43', 43], ['16 เอานะชอบลองดู', 16]])
    ('books the intended number from explicit commitment: %s', async (text, id) => {
      await process(text); expect(state.stock.processOrder).toHaveBeenCalledTimes(1);
      expect(state.stock.processOrder.mock.calls[0][0]).toBe(id);
    });
  it('keeps the released-colour admin note out of cancellation', async () => {
    const chat = await process('สีน้ำเงิน ที่หลุดจอง มะระ', true);
    expect(state.stock.processCancel).not.toHaveBeenCalled();
    expect(state.stock.findMostRecentItemForUser).not.toHaveBeenCalled();
    expect(chat).toMatchObject({ type: 'note', proxyCustomerName: 'มะระ' });
  });
  it.each(['คืน15ค่ะ', 'ถอน15', 'สละสิทธิ์15'])
    ('cancels the written ID instead of falling back to the latest one: %s', async text => {
      await process(text); expect(state.stock.processCancel.mock.calls[0]?.[0]).toBe(15);
      expect(state.stock.findMostRecentItemForUser).not.toHaveBeenCalled();
    });
  it.each(['เก็บไว้ก่อนนะคะ', 'แอดใด้แล้วค่ะ', 'ตัดขอบ', 'อาทิตยก็ได้จ้า'])
    ('never writes a conversational nickname: %s', async text => {
      state.nick.hasNickname.mockReturnValue(false); await process(text);
      expect(state.update.mock.calls.some(([ref]) => ref.path.startsWith('nicknames/'))).toBe(false);
    });
  it('preserves the shared-audio invariant and banned-user stock protection', async () => {
    state.banned = true; await process('เอาๆ6');
    expect(state.stock.processOrder).not.toHaveBeenCalled();
    expect(state.queueAudio).not.toHaveBeenCalled();
    expect(state.chat.sendMessageToFirebase.mock.calls.at(-1)[1]).toMatchObject({ type: 'banned', ttsText: '', sfxType: null });
  });
  it('processes the entire first-poll-batch in timestamp order', async () => {
    state.system.currentVideoId = 'first-batch-live';
    const finished = [];
    const enqueue = (id, time) => processor.processMessage({ id: `batch-${id}`, snippet: { displayMessage: String(id), publishedAt: time },
      authorDetails: { channelId: 'test-user', displayName: 'ลูกค้าทดสอบ' } }).then(() => finished.push(id));
    const a = enqueue(6, '2026-10-31T10:00:01Z');
    const b = enqueue(7, '2026-10-31T10:00:00Z');
    await vi.advanceTimersByTimeAsync(100);
    expect(state.stock.processOrder.mock.calls.map(call => call[0])).toEqual([7, 6]);
    expect(finished).toHaveLength(2);
    await Promise.all([a, b]);
  });
  it('settles queued old-session messages without writing into a new live', async () => {
    state.system.currentVideoId = 'old-live';
    const enqueue = id => processor.processMessage({ id: `session-${id}`, snippet: { displayMessage: String(id), publishedAt: new Date().toISOString() },
      authorDetails: { channelId: 'test-user', displayName: 'ลูกค้าทดสอบ' } });
    const old = enqueue(8);
    state.system.currentVideoId = 'new-live';
    const active = enqueue(9);
    await vi.advanceTimersByTimeAsync(100);
    expect(state.stock.processOrder.mock.calls.map(call => call[0])).toEqual([9]);
    await Promise.all([old, active]);
  });

  it.each([
    'ได้แล้วคะมาตอนฝนตกตั้งไว้บนตู้จดหมายไม่โทรบอกเลย คนส่งคนเดียวกันแน่เลย',
    'นาววันนี้ทำไมไม่เหมือนเดิมพี่พิมพ์ส่งได้ได้เหมือนเดิม',
  ])('does not trigger shipping readiness or delivery date on คนส่ง / พิมพ์ส่ง: %s', async text => {
    await process(text);
    expect(state.update).not.toHaveBeenCalled();
    expect(state.push).not.toHaveBeenCalled();
    expect(state.stock.processOrder).not.toHaveBeenCalled();
  });

  it.each([
    '65 นะคะคุณอ้อยถามว่า 65',
    '52ยายใส่ดัยบ่อนาง',
    'ขายให่แม่มัย',
  ])('does not book stock on reported or dialect questions: %s', async text => {
    const chat = await process(text);
    expect(state.stock.processOrder).not.toHaveBeenCalled();
    expect(chat.type).toBe('question');
  });

  it.each([
    ['77สีขาวค่ะ 60', 77],
    ['สนใจรายการที่9', 9],
    ['ปุยฝ้ายอยากได้เสื้อตัวเบอร์ 5 นะคะ:person-turqouise-waving::person-turqouise-waving::person-turqouise-waving::person-turqouise-waving::person-turqouise-waving::face-blue-wide-eyes::face-blue-wide-eyes::face-blue-wide-eyes::face-blue-wide-eyes:', 5],
  ])('books the intended item for Oct 31 – Nov 7 order patterns: %s', async (text, id) => {
    await process(text);
    expect(state.stock.processOrder).toHaveBeenCalledTimes(1);
    expect(state.stock.processOrder.mock.calls[0][0]).toBe(id);
  });

  it.each([
    ['วาสนา แก้วใหญ่ 31 อกเท่าไหร่', 'วาสนา แก้วใหญ่'],
    ['อาทิตยา 50 อกเท่าไหร่', 'อาทิตยา'],
  ])('processes name-first admin chest-size note with proxyCustomerName and without booking stock: %s', async (text, customerName) => {
    const chat = await process(text, true);
    expect(state.stock.processOrder).not.toHaveBeenCalled();
    expect(chat).toMatchObject({ type: 'note', noteCategory: 'size-selection', proxyCustomerName: customerName });
  });

  it.each([
    ['12 15', false, 'รายการที่ สิบสอง รายการที่ สิบห้า ทั้งหมด สอง รายการ'],
    ['เอา 6 7 8', false, 'เอา รายการที่ หก รายการที่ เจ็ด รายการที่ แปด ทั้งหมด สาม รายการ'],
    ['พี่อ้อย 26 38 74', true, 'พี่อ้อย รายการที่ ยี่สิบหก รายการที่ สามสิบแปด รายการที่ เจ็ดสิบสี่ ทั้งหมด สาม รายการ'],
    ['๑๒ ๑๕', false, 'รายการที่ สิบสอง รายการที่ สิบห้า ทั้งหมด สอง รายการ'],
  ])('prepends รายการที่ before every item number in multi-buy TTS: %s', async (text, asAdmin, expectedTts) => {
    const chat = await process(text, asAdmin);
    expect(chat).toMatchObject({ type: 'buy', detectionMethod: 'multi-buy', ttsText: expectedTts });
  });

  it.each([
    'พี่มดไม่เหมาะกับ21',
    'โอ้จยยเอ็นดู64อิอิ',
    'พี่ได้ไห๊มคะ 46น้องนาว',
    'ได้ๆ23',
    'อ๋อๆๆ22',
  ])('does not falsely book stock on Nov 8 – Nov 15 negation/question/chat noise: %s', async text => {
    await process(text);
    expect(state.stock.processOrder).not.toHaveBeenCalled();
  });

  it('books พี่กวาง 19 ด้วย for proxy customer พี่กวาง without leaking ด้วย', async () => {
    const chat = await process('พี่กวาง 19 ด้วย', true);
    expect(state.stock.processOrder).toHaveBeenCalledTimes(1);
    expect(state.stock.processOrder.mock.calls[0][0]).toBe(19);
    expect(state.stock.processOrder.mock.calls[0][1]).toBe('พี่กวาง');
    expect(chat.proxyCustomerName).toBe('พี่กวาง');
  });

  it('records พี่พัช เขียวขี้ม้า as admin note without writing conversational nicknames', async () => {
    state.nick.hasNickname.mockReturnValue(false);
    const chat = await process('พี่พัช เขียวขี้ม้า', true);
    expect(chat).toMatchObject({ type: 'note', proxyCustomerName: 'พี่พัช' });
    await process('จำผิดเบอร์ค่ะ');
    expect(state.update.mock.calls.some(([ref]) => ref.path.startsWith('nicknames/'))).toBe(false);
  });

  it('does not cancel #12 on จะยกให้พี่สาว, does not learn ดู as nickname, and treats นาว13สีอาไร as question', async () => {
    state.nick.hasNickname.mockReturnValue(false);
    await process('พี่รับค่ะ 12');
    expect(state.stock.processOrder).toHaveBeenCalledTimes(1);
    expect(state.stock.processOrder.mock.calls[0][0]).toBe(12);

    await process('ไม่เป็นไรค่ะ ถ้าพี่ใส่ไม่ได้ จะยกให้พี่สาว');
    expect(state.stock.processCancel).not.toHaveBeenCalled();

    await process('ดู');
    expect(state.update.mock.calls.some(([ref]) => ref.path.startsWith('nicknames/'))).toBe(false);

    const qChat = await process('นาว13สีอาไร');
    expect(state.stock.processOrder).toHaveBeenCalledTimes(1);
    expect(qChat.type).toBe('question');
  });

  it('handles Nov 21 hold (รอดูไลฟ์พรุ่งนี้ก่อน...ส่งทีเดียว) without setting deliveryDate, and blocks รับทราบค่าา nickname', async () => {
    state.nick.hasNickname.mockReturnValue(false);
    await process('รับทราบค่าา');
    expect(state.update.mock.calls.some(([ref]) => ref.path.startsWith('nicknames/'))).toBe(false);

    await process('ของพี่รอดูไลฟ์พรุ่งนี้ก่อนนะคะเผื่อต้องการเพิ่มจะได้ส่งทีเดียว');
    expect(state.update.mock.calls.some(([ref]) => ref.path.startsWith('delivery_customers/'))).toBe(false);

    await process('พี่รับค่ะ ที่2');
    expect(state.stock.processOrder).toHaveBeenCalledTimes(1);
    expect(state.stock.processOrder.mock.calls[0][0]).toBe(2);
  });

  it('books dash/slash multi-buy (11-14, 6/7) with Thai multi-buy TTS and blocks Nov 27 false self-names from writing nicknames', async () => {
    state.nick.hasNickname.mockReturnValue(false);
    const dashChat = await process('11-14');
    expect(state.stock.processOrder).toHaveBeenCalledTimes(2);
    expect(state.stock.processOrder.mock.calls.map(c => c[0])).toEqual([11, 14]);
    expect(dashChat).toMatchObject({
      type: 'buy',
      detectionMethod: 'multi-buy',
      ttsText: 'รายการที่ สิบเอ็ด รายการที่ สิบสี่ ทั้งหมด สอง รายการ',
    });

    state.stock.processOrder.mockClear();
    const slashChat = await process('6/7');
    expect(state.stock.processOrder.mock.calls.map(c => c[0])).toEqual([6, 7]);
    expect(slashChat).toMatchObject({
      type: 'buy',
      detectionMethod: 'multi-buy',
      ttsText: 'รายการที่ หก รายการที่ เจ็ด ทั้งหมด สอง รายการ',
    });

    state.stock.processOrder.mockClear();
    await process('52-54');
    expect(state.stock.processOrder).not.toHaveBeenCalled();

    for (const noise of ['ห่นเทาไร่', 'ให้หลานสาวคะ', 'เน็ตเสีย', 'ทา']) {
      await process(noise);
    }
    expect(state.update.mock.calls.some(([ref]) => ref.path.startsWith('nicknames/'))).toBe(false);
  });

  it('auto-schedules Nov 29 shipping typo สง่เเลยคะ, books 39ด้วยนะ, and blocks ใด้จ้า/สง่เเลยคะ from nicknames', async () => {
    state.nick.hasNickname.mockReturnValue(false);
    const shipChat = await process('สง่เเลยคะ');
    expect(shipChat.type).toBe('shipping');
    expect(state.update.mock.calls.some(([ref]) => ref.path.startsWith('delivery_customers/'))).toBe(true);
    expect(state.update.mock.calls.some(([ref]) => ref.path.startsWith('nicknames/'))).toBe(false);

    state.stock.processOrder.mockClear();
    const buyChat = await process('39ด้วยนะ');
    expect(state.stock.processOrder).toHaveBeenCalledTimes(1);
    expect(state.stock.processOrder.mock.calls[0][0]).toBe(39);
    expect(buyChat.type).toBe('buy');

    state.update.mockClear();
    await process('ใด้จ้า');
    expect(state.update.mock.calls.some(([ref]) => ref.path.startsWith('nicknames/'))).toBe(false);
  });

  it('books Dec 1 dot-space multi-buy (18. 39 รับ 2 ตัวจ๊ะ) for both items and blocks โอเคค่ะน้อง / จัดไปพี่ from nicknames', async () => {
    state.nick.hasNickname.mockReturnValue(false);
    const mbChat = await process('18. 39 รับ 2 ตัวจ๊ะ');
    expect(state.stock.processOrder).toHaveBeenCalledTimes(2);
    expect(state.stock.processOrder.mock.calls.map(c => c[0])).toEqual([18, 39]);
    expect(mbChat).toMatchObject({
      type: 'buy',
      detectionMethod: 'multi-buy',
      ttsText: 'รายการที่ สิบแปด รายการที่ สามสิบเก้า รับ สอง ตัวจ๊ะ ทั้งหมด สอง รายการ',
    });

    state.update.mockClear();
    await process('โอเคค่ะน้อง');
    await process('จัดไปพี่');
    expect(state.update.mock.calls.some(([ref]) => ref.path.startsWith('nicknames/'))).toBe(false);

    const tryChat = await process('ขอดู 16 มะลิ', true);
    expect(tryChat).toMatchObject({ type: 'question', proxyCustomerName: 'มะลิ' });
  });

  it('books Dec 5 digit-typo proxy (13ิ พี่กวาง), blocks น่าจะเล็ก from nicknames, and never extracts แค่ as proxy on เอาแค่ 22', async () => {
    state.nick.hasNickname.mockReturnValue(false);
    const typoChat = await process('13ิ พี่กวาง', true);
    expect(state.stock.processOrder).toHaveBeenCalledTimes(1);
    expect(state.stock.processOrder.mock.calls[0][0]).toBe(13);
    expect(state.stock.processOrder.mock.calls[0][1]).toBe('พี่กวาง');
    expect(typoChat.proxyCustomerName).toBe('พี่กวาง');

    state.stock.processOrder.mockClear();
    const onlyChat = await process('เอาแค่ 22', true);
    expect(state.stock.processOrder).toHaveBeenCalledTimes(1);
    expect(state.stock.processOrder.mock.calls[0][0]).toBe(22);
    expect(onlyChat.proxyCustomerName || null).toBeNull();

    state.update.mockClear();
    await process('น่าจะเล็ก');
    expect(state.update.mock.calls.some(([ref]) => ref.path.startsWith('nicknames/'))).toBe(false);
  });

  it('enforces Dec 14-17 processor safety: blocks 52พี่ไม่ได้เอฟนะ / 44-46 พี่ได้คะนาว / 19 ยืดใหม่คะ / ขอส่งหลังปีใหม่ auto-ship, books plus-sign multi-buy & รับค่ะ///26ดูชัดๆๆ, and preserves admin try suffix', async () => {
    state.nick.hasNickname.mockReturnValue(false);

    // Must NOT book on negation, chest-range fit, comparison question, or ยืดใหม่คะ
    for (const nonBuy of [
      '52พี่ไม่ได้เอฟนะ',
      'น้องนาว 17 กับ 35 แบบเหมือนกันไม่ค่ะ',
      '44-46 พี่ได้คะนาว',
      '19 ยืดใหม่คะ',
    ]) {
      state.stock.processOrder.mockClear();
      state.update.mockClear();
      await process(nonBuy);
      expect(state.stock.processOrder).not.toHaveBeenCalled();
      expect(state.update.mock.calls.some(([ref]) => ref.path.startsWith('nicknames/'))).toBe(false);
    }

    // Must NOT auto-schedule deliveryDate or ready flag for "ขอส่งหลังปีใหม่นะค่ะ"
    state.update.mockClear();
    const holdChat = await process('ขอส่งหลังปีใหม่นะค่ะ');
    expect(holdChat.type).toBe('shipping');
    expect(state.update.mock.calls.some(([ref]) => ref.path.startsWith('delivery_customers/'))).toBe(false);
    expect(state.update.mock.calls.some(([ref]) => ref.path.startsWith('system/shipping/'))).toBe(false);

    // Must book all 8 items in plus-sign multi-buy
    state.stock.processOrder.mockClear();
    const multiChat = await process('38 และ42และ 48_7+15+19+27+32');
    expect(state.stock.processOrder.mock.calls.map(c => c[0])).toEqual([38, 42, 48, 7, 15, 19, 27, 32]);
    expect(multiChat.type).toBe('buy');

    // Must book #26 on "รับค่ะ///26ดูชัดๆๆ"
    state.stock.processOrder.mockClear();
    const slashBuy = await process('รับค่ะ///26ดูชัดๆๆ');
    expect(state.stock.processOrder).toHaveBeenCalledTimes(1);
    expect(state.stock.processOrder.mock.calls[0][0]).toBe(26);
    expect(slashBuy.type).toBe('buy');

    // Must NOT auto-learn fake self-names
    state.update.mockClear();
    await process('ไม่เทจ้า');
    await process('และเสือคลุมด้วย');
    await process('ตัวไหนคะ');
    expect(state.update.mock.calls.some(([ref]) => ref.path.startsWith('nicknames/'))).toBe(false);

    // Admin try note with customer suffix must carry proxyCustomerName
    const adminNote = await process('ขอดูฟรีไซส์ที่คู่กับสีเขียว ประนอม เปรมปรีดา', true);
    expect(adminNote.proxyCustomerName).toBe('ประนอม เปรมปรีดา');
  });

  it('prevents Dec 22-23 nickname corruption ("ติดตามแล้วค่ะ") and cancels on typo "ยกเลิ17" without re-booking', async () => {
    state.nick.hasNickname.mockReturnValue(false);

    // Must NOT auto-learn any false self-names from Dec 22-23 live chat
    state.update.mockClear();
    for (const text of ['ติดตามแล้วค่ะ', 'กดติดตามแล้วค่ะ', 'งาม', 'คนงาม', 'เลอออค่าาา', 'เลอเริ่ด', 'ใหญ่ไปจ้า', 'ยาวไปจ้า']) {
      await process(text);
    }
    expect(state.update.mock.calls.some(([ref]) => ref.path.startsWith('nicknames/'))).toBe(false);

    // Must cancel #17 (never re-book #17) when customer types "ยกเลิ17"
    state.stock.stockData[17] = { uid: 'test-user', owner: 'ลูกค้าทดสอบ', price: 80, time: Date.now() };
    state.stock.processOrder.mockClear();
    state.stock.processCancel.mockClear();
    const cancelRes = await process('ยกเลิ17');
    expect(state.stock.processOrder).not.toHaveBeenCalled();
    expect(state.stock.processCancel).toHaveBeenCalledTimes(1);
    expect(state.stock.processCancel.mock.calls[0][0]).toBe(17);
    expect(cancelRes.type).toBe('cancel');

    // Colloquial "น้องนาวส่งเสื้อให้พี่ยังคะ" must NOT write deliveryDate or shipping readiness
    state.update.mockClear();
    const inquiryRes = await process('น้องนาวส่งเสื้อให้พี่ยังคะ');
    expect(inquiryRes.type).toBe('question');
    expect(state.update.mock.calls.some(([ref]) => ref.path.startsWith('delivery_customers/'))).toBe(false);
    expect(state.update.mock.calls.some(([ref]) => ref.path.startsWith('system/shipping/'))).toBe(false);
  });

  it('never drops admin proxy shipping ("สมฤทธิ์ ส่งเลย") when nicknames has both UC... and @handle for the same customer', async () => {
    state.nick.nicknames = {
      UC_somrit_123456: { nick: 'สมฤทธิ์', realName: '@somrit_handle' },
      '@somrit_handle': { nick: 'สมฤทธิ์', realName: '@somrit_handle' },
    };
    processor = useChatProcessor();
    state.update.mockClear();
    state.chat.sendMessageToFirebase.mockClear();

    const sameCustomerMsg = await process('สมฤทธิ์ ส่งเลย', true);
    expect(sameCustomerMsg).toMatchObject({
      text: 'สมฤทธิ์ ส่งเลย',
      type: 'shipping',
      proxyCustomerName: 'สมฤทธิ์',
    });
    expect(state.update.mock.calls.some(([ref]) => ref.path.startsWith('delivery_customers/'))).toBe(true);
    state.nick.nicknames = {};
  });

  it('skips auto-ship on genuine duplicate UC... channels for "สมฤทธิ์ ส่งเลย" while STILL displaying the chat message', async () => {
    state.nick.nicknames = {
      UC_somrit_111111: { nick: 'สมฤทธิ์', realName: '@somrit_one' },
      UC_somrit_222222: { nick: 'สมฤทธิ์', realName: '@somrit_two' },
    };
    processor = useChatProcessor();
    state.update.mockClear();
    state.chat.sendMessageToFirebase.mockClear();

    const dupCustomerMsg = await process('สมฤทธิ์ ส่งเลย', true);
    expect(dupCustomerMsg).toMatchObject({
      text: 'สมฤทธิ์ ส่งเลย',
      type: 'shipping',
      proxyCustomerName: 'สมฤทธิ์',
    });
    expect(state.update.mock.calls.some(([ref]) => ref.path.startsWith('delivery_customers/'))).toBe(false);
    state.nick.nicknames = {};
  });

  it('guarantees EVERY live chat message (customer & admin across all intents) is dispatched to Firebase chat without silent drops', async () => {
    const samples = [
      ['ทักทาย', false],
      ['สมฤทธิ์ สีเหลืองคอจีน', true],
      ['สมฤทธิ์ ส่งเลย', true],
      ['12 สมฤทธิ์', true],
      ['รอแปป', true],
      ['มะระ เมื่อวาน 39', true],
      ['ยกเลิก 999', false],
      ['จอง 15 ไม่เอา 12', false],
      ['ส่งเลยนาว', false],
      ['วันที่ 1 ม.ค. 69 12', false],
    ];
    for (const [text, isAdmin] of samples) {
      state.chat.sendMessageToFirebase.mockClear();
      await process(text, isAdmin);
      expect(state.chat.sendMessageToFirebase).toHaveBeenCalledTimes(1);
      expect(state.chat.sendMessageToFirebase.mock.calls[0][1].text).toBe(text);
    }
  });
});
