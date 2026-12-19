/* eslint-disable @typescript-eslint/no-require-imports -- Isolated Node HTTP integration tests. */
// Run after npm run build. Uses only a temporary seed database and loopback server.
const assert = require('node:assert/strict');
const {spawn} = require('node:child_process');
const fs = require('node:fs/promises');
const path = require('node:path');
const {tmpdir} = require('node:os');
const {randomUUID} = require('node:crypto');
const sqlite3 = require('sqlite3');
const {open} = require('sqlite');
const {parse} = require('next/dist/compiled/node-html-parser');

const root = path.resolve(__dirname, '..');
const base = 'http://127.0.0.1:3048';
const passed = [];
let directory, db, server, log = '';
const request = (url, options = {}) => fetch(base + url, {...options, signal: AbortSignal.timeout(20000)});
const post = (body) => request('/api/reservations', {method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify(body)});
const pass = description => { passed.push(description); console.log('PASS: ' + description); };
const htmlText = html => html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

async function main() {
  directory = await fs.mkdtemp(path.join(tmpdir(), 'lablae-whole-ux-fix-'));
  const filename = path.join(directory, 'test.db');
  const uploads = path.join(directory, 'uploads');
  await fs.mkdir(uploads);
  await fs.copyFile(path.join(root, 'database/seed.db'), filename);
  db = await open({filename, driver:sqlite3.Database});
  await db.exec('DELETE FROM reservations');
  await db.run("DELETE FROM settings WHERE key IN ('admin_password','admin_password_hash','admin_password_reset_version')");
  server = spawn(process.execPath, ['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p','3048'], {
    cwd:root, env:{...process.env, NODE_ENV:'production', NODE_OPTIONS:'',
      DATA_DIR:directory, DATABASE_PATH:filename, UPLOAD_DIR:uploads, SITE_URL:base,
      WEBSITE_ANALYTICS_ENABLED:'0', SHOP_ORDERS_ENABLED:'1', HOME_DESIGN_PREVIEW:'0',
      ADMIN_PASSWORD:'1555', ADMIN_PASSWORD_RESET:'1555', ADMIN_PASSWORD_RESET_VERSION:'whole-ux-fix-test-only',
      ADMIN_SESSION_SECRET:'whole-ux-fix-session-test-only',
      LINE_CHANNEL_ACCESS_TOKEN:'', LINE_CHANNEL_SECRET:'', LINE_GROUP_ID:'',
      SHOP_LINE_CHANNEL_ACCESS_TOKEN:'', SHOP_LINE_CHANNEL_SECRET:'', SHOP_LINE_NOTIFICATIONS_ENABLED:'0',
    }, stdio:['ignore','pipe','pipe'],
  });
  server.stdout.on('data', data => { log += data.toString(); });
  server.stderr.on('data', data => { log += data.toString(); });
  let ready = false;
  for (let i=0; i<100; i++) {
    if (server.exitCode !== null) throw new Error(log);
    try { ready = (await request('/robots.txt')).ok; } catch { /* server starting */ }
    if (ready) break;
    await new Promise(resolve => setTimeout(resolve,100));
  }
  assert(ready, 'Isolated server started');
  const tomorrow = new Intl.DateTimeFormat('en-CA', {timeZone:'Asia/Bangkok',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(Date.now()+86400000));
  const availability = async date => (await (await request('/api/reservations/availability?days=1' + (date ? '&date='+date : ''))).json()).days[0];
  const lead = await db.get("SELECT value FROM settings WHERE key='booking_minimum_lead_minutes'");
  await db.run("INSERT OR REPLACE INTO settings(key,value) VALUES ('booking_minimum_lead_minutes','1440')");
  const past = await availability();
  assert.equal(past.unavailableReason, 'cutoff');
  assert.equal(past.tomorrow, tomorrow);
  assert(past.slots.every(slot => slot.maxGuests === 0));
  if (lead) await db.run("UPDATE settings SET value=? WHERE key='booking_minimum_lead_minutes'",lead.value);
  else await db.run("DELETE FROM settings WHERE key='booking_minimum_lead_minutes'");
  const openDay = await availability(tomorrow);
  assert.equal(openDay.unavailableReason, undefined);
  assert(openDay.slots.some(slot => slot.maxGuests >= 2));
  await db.run("INSERT INTO booking_blocks(date,time) VALUES (?, '*')", tomorrow);
  assert.equal((await availability(tomorrow)).unavailableReason, 'closed');
  await db.run("DELETE FROM booking_blocks WHERE date=? AND time='*'",tomorrow);
  for (const slot of openDay.slots) {
    await db.run("INSERT INTO reservations(name, phone, date, time, guests, tables_required, status) VALUES ('Capacity test','',?,?,500,100,'confirmed')", tomorrow, slot.time);
  }
  assert.equal((await availability(tomorrow)).unavailableReason, 'full');
  await db.run("DELETE FROM reservations WHERE name='Capacity test'");
  pass('Booking cutoff, closed dates, capacity and tomorrow are distinct');
  const input = {name:'ทดสอบ ห้ามจัดโต๊ะ',phone:'๐๘๖๑๑๑๒๒๓๓',date:tomorrow,time:'12:00',guests:2,notes:'ข้อมูลสมมติ ไม่แจ้งเตือน LINE',requestKey:randomUUID()};
  const first = await post(input); assert.equal(first.status,200);
  const receipt = await first.json(); assert.match(receipt.statusUrl,/^\/booking\/\d{6}$/);
  const record = await db.get('SELECT * FROM reservations WHERE booking_code=?',receipt.bookingCode);
  assert.equal(record.phone,'0861112233'); assert.equal(record.status,'pending');
  pass('Thai phone digits create one pending booking with a persistent status URL');
  const repeated = await post(input); assert.equal(repeated.status,200); assert.equal((await repeated.json()).bookingCode,receipt.bookingCode);
  assert.equal((await db.get('SELECT COUNT(*) n FROM reservations')).n,1);
  pass('Retrying the same request recovers the original booking without a second row');
  const changed = await post({...input,name:'ข้อมูลอื่น'}); assert.equal(changed.status,400);
  assert(!(await changed.text()).includes(receipt.bookingCode));
  const duplicate = await post({...input,requestKey:randomUUID()}); assert.equal(duplicate.status,400);
  assert(!(await duplicate.text()).includes(receipt.bookingCode));
  assert.equal((await db.get('SELECT COUNT(*) n FROM reservations')).n,1);
  pass('Changed or unrelated requests cannot recover someone else’s booking code');
  for (let i=0;i<2;i++) {
    const page = await request(receipt.statusUrl); assert.equal(page.status,200);
    const html = await page.text(); assert(html.includes(receipt.bookingCode)); assert.match(htmlText(html),/รอทางร้านยืนยัน/);
  }
  pass('Opening the booking receipt again keeps its code, details, and pending status');
  const redirect = await request('/admin/shop?order=LL-123', {redirect:'manual'});
  assert.equal(redirect.status,307);
  assert.equal(redirect.headers.get('location'),'/admin/login?next=%2Fadmin%2Fshop%3Forder%3DLL-123');
  const bad = await request('/admin/shop?order=https%3A%2F%2Fevil.example', {redirect:'manual'});
  assert.equal(bad.headers.get('location'),'/admin/login?next=%2Fadmin%2Fshop');
  pass('Signed-out order links keep a safe destination through login');
  const {adminReturnPath} = await import('../src/lib/admin-return-path.ts');
  assert.equal(adminReturnPath('/admin/shop?order=LL-123#order-123'),'/admin/shop?order=LL-123#order-123');
  for (const candidate of ['https://evil.example','//evil.example','/admin/../shop','/admin/shop?order=LL-1&next=//evil.example','/admin\\shop','/admin/shop%0a']) assert.equal(adminReturnPath(candidate),'/admin');
  pass('Login return paths reject external URLs, traversal, and appended parameters');
  const denied = await request('/api/admin/reservations',{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({id:record.id,status:'confirmed'})});
  assert.equal(denied.status,401);
  const login = await request('/api/admin/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({password:'1555',remember:false})});
  assert.equal(login.status,200); const cookie=login.headers.get('set-cookie').split(';')[0];
  const update = await request('/api/admin/reservations',{method:'PUT',headers:{cookie,'content-type':'application/json'},body:JSON.stringify({id:record.id,status:'confirmed'})});
  assert.equal(update.status,200); assert.equal((await db.get('SELECT status FROM reservations WHERE id=?',record.id)).status,'confirmed');
  assert.match(htmlText(await (await request(receipt.statusUrl)).text()),/ยืนยันโต๊ะแล้ว/);
  pass('Admin authorization stays required and a test status update reaches the saved receipt');
  const pdf=Buffer.from('%PDF-1.4\n% TEST ONLY\n%%EOF\n');
  await fs.writeFile(path.join(uploads,'ux-test-only.pdf'),pdf);
  const file=await request('/uploads/ux-test-only.pdf'); assert.equal(file.status,200);
  assert.equal(file.headers.get('content-type'),'application/pdf'); assert.equal(file.headers.get('content-disposition'),'inline');
  assert.deepEqual(Buffer.from(await file.arrayBuffer()),pdf);
  pass('Uploaded PDFs retain their bytes and open with the correct inline content type');
  const getHome = async () => parse(await (await request('/')).text());
  const tray = await db.get('SELECT * FROM menus WHERE name=?','ขันโตกบ้าน 100 ปี');
  const selectedHouse = await db.get("SELECT value FROM settings WHERE key='home_about_image'");
  const home = await getHome();
  const notice = await db.get("SELECT value FROM settings WHERE key='announcement_text'");
  const dismissNotice = '.site-head button[aria-label="ปิดประกาศ"]';
  try {
    await db.run("UPDATE settings SET value=? WHERE key='announcement_text'",
      'ยินดีต้อนรับสู่บ้าน 100 ปี ลำลำลับแล  เปิดทุกวัน 10.00-20.00 ทุกวันครับ');
    assert(!(await getHome()).querySelector(dismissNotice));
    await db.run("UPDATE settings SET value=? WHERE key='announcement_text'", 'วันหยุดนี้แนะนำให้จองโต๊ะล่วงหน้า');
    assert((await getHome()).querySelector(dismissNotice));
  } finally {
    await db.run("UPDATE settings SET value=? WHERE key='announcement_text'", notice.value);
  }
  pass('Extra spaces in the duplicate hours do not add a banner, and custom notices remain visible');
  for (const [path, language] of [['/', 'th'], ['/?view=kitchen', 'th'], ['/en', 'en'], ['/zh', 'zh'], ['/shop', 'th']]) {
    const page = path === '/' ? home : parse(await (await request(path)).text());
    if (path !== '/shop') {
      assert(page.querySelector('.family-book .cover-house img'), path);
      assert(!page.querySelector('.design-options'));
      assert(!page.querySelector('a[href*="?view="]'));
      assert.equal(page.querySelector('#restaurant-mobile-menu a[href="/visit"]').text,
        {th:"ก่อนมาร้าน", en:"Before your visit", zh:"到店前须知"}[language]);
      assert(!page.querySelector('.guide-links a[href="/visit"]'));
    }
    const controls = page.querySelectorAll('.language-switch select');
    assert.equal(controls.length, 1);
    assert(controls[0].getAttribute('aria-label'));
    assert.deepEqual(controls[0].querySelectorAll('option').map(o => o.getAttribute('value')), ['th', 'en', 'zh']);
    assert.equal(controls[0].querySelector('option[selected]').getAttribute('value'), language);
  }
  pass('One language picker with all three options and the correct default for each entry page');
  const cover = home.querySelector('.title-page .cover-house img');
  assert.equal(home.querySelector('.family-book img'),cover);
  assert.equal(home.querySelectorAll('.cover-house').length,1);
  assert(decodeURIComponent(cover.getAttribute('src')).includes(selectedHouse.value));
  assert.equal(cover.getAttribute('loading'),'eager');
  assert.equal(cover.getAttribute('fetchpriority'),'high');
  assert.equal(home.querySelector('.title-page h1').text,(await db.get("SELECT value FROM settings WHERE key='hero_title'")).value);
  assert.equal(home.querySelector('.title-page .imprint').text,(await db.get("SELECT value FROM settings WHERE key='hero_subtitle'")).value);
  assert(home.querySelector('.cover-links a[href="#khantoke"]'));
  assert(home.querySelector('.cover-links a[href="#booking"]'));
  assert(home.querySelector('#booking'));
  const set = home.querySelector('.title-page + #khantoke');
  assert.equal(set.querySelector('img').getAttribute('alt'),tray.name);
  const imagePath = image => decodeURIComponent(image.getAttribute('src'));
  const trayPhoto = set.querySelector('img');
  assert(imagePath(trayPhoto).includes('/images/table/khantoke-hang-le.webp'));
  assert.equal(trayPhoto.getAttribute('width'), '1296');
  assert.equal(trayPhoto.getAttribute('height'), '1728');
  assert(imagePath(home.querySelector('#chosen-dish img')).includes('/images/table/hang-le-at-table.webp'));
  const menuPhotos = parse(await (await request('/menu')).text());
  assert(menuPhotos.querySelectorAll('main img').some(img => imagePath(img).includes(tray.image_url)));
  try {
    await db.run('UPDATE menus SET image_url=? WHERE id=?','/uploads/new-tray.jpg',tray.id);
    assert(imagePath((await getHome()).querySelector('#khantoke img')).includes('/uploads/new-tray.jpg'));
  } finally {
    await db.run('UPDATE menus SET image_url=? WHERE id=?',tray.image_url,tray.id);
  }
  pass('Home photos leave the menu intact and respect replacement uploads');
  assert.equal(set.querySelector('img').getAttribute('loading'),'lazy');
  assert.equal(set.querySelector('h2').text,tray.name);
  assert.equal(set.querySelector('.set-heading b').text,tray.price + ' บาท');
  assert(set.querySelector('a[href="#set-contents"]'));
  assert.equal(set.querySelectorAll('#set-contents li').length,tray.description.split(',').length);
  assert(set.querySelector('#set-contents').text.includes('ข้าวเหนียว 2 ที่'));
  assert(set.querySelector('#set-contents a[href="/visit/khantoke-for-two"]'));
  assert(set.querySelector('.set-actions a[href="#booking"]'));
  assert(home.querySelector('#booking').text.includes('มา 2 คนก็จองได้ครับ'));
  const delivery = home.querySelector('#khantoke + .book-memory + .table-menu + .book-delivery');
  assert(delivery.querySelector('a[href="/shop"]'));
  assert.match(delivery.text,/3 แพ็ก\s*999 บาท/);
  assert(home.querySelector('.book-delivery + .guestbook'));
  assert.equal(home.querySelectorAll('.guestbook blockquote').length,1);
  assert.equal(home.querySelectorAll('.family-book #khantoke').length,1);
  assert(home.querySelector('aside.quick-links a[href="/menu"]'));
  pass('The selected house opens the book, immediately followed by the featured tray, family and dishes');
  try {
    const snippet = page => [page.querySelector('title').text, page.querySelector('meta[name=description]').getAttribute('content')];
    await db.run('UPDATE menus SET price=487 WHERE id=?', tray.id);
    const changed = await getHome();
    assert(snippet(changed).every(value => value.includes('487 บาท')));
    assert.equal(changed.querySelector('.set-heading b').text, '487 บาท');
    await db.run('UPDATE menus SET available=0, description=? WHERE id=?','รายการวันนี้เปลี่ยนตามวัตถุดิบ',tray.id);
    const soldOut = await getHome();
    assert(snippet(soldOut).every(value => !value.includes('487 บาท')));
    assert.equal(soldOut.querySelector('.set-heading b').text,'หมดชั่วคราว');
    assert.equal(soldOut.querySelector('#set-contents p').text,'รายการวันนี้เปลี่ยนตามวัตถุดิบ');
    await db.run('UPDATE menus SET is_visible=0, available=1 WHERE id=?',tray.id);
    const fallback = await getHome();
    assert(snippet(fallback).every(value => !value.includes('487 บาท')));
    assert(!fallback.querySelector('#khantoke'));
    assert(!fallback.querySelector('.cover-links a[href="#khantoke"]'));
    assert(fallback.querySelector('.cover-links a[href="/menu"]'));
    assert(fallback.querySelector('.title-page + .book-memory'));
    assert.equal(fallback.querySelector('.title-page .cover-house img').getAttribute('loading'),'eager');
    assert.equal(fallback.querySelectorAll('.cover-house').length,1);
  } finally {
    await db.run('UPDATE menus SET price=?, available=?, is_visible=?, description=? WHERE id=?',tray.price,tray.available,tray.is_visible,tray.description,tray.id);
  }
  pass('Sold-out and hidden sets preserve the original house cover');
  const [family, visit, chapter] = await Promise.all(['/about','/visit','/blog/chapter-1-mountains-came-first']
    .map(async url => parse(await (await request(url)).text())));
  const frames = family.querySelectorAll('.family-cover img').map(img => decodeURIComponent(img.getAttribute('src')));
  assert.equal(frames.length, 2);
  assert(frames[0].includes('1788592002037_zb5jkf.jpg') && frames[1].includes('1788592023714_iolkch.jpg'));
  assert(visit.querySelector('main .visit-lead[href="/visit/khantoke-for-two"]'));
  assert(visit.querySelector('main a[href="/travel"]'));
  assert(!chapter.querySelector('.page-imprint'));
  assert(!chapter.querySelector('main').text.includes('ตอนที่ 2 จาก'));
  assert(chapter.querySelector('main a[href="/blog"]'));
  pass('The family portraits, first visitor question and simplified article navigation are present');
  const menu=await (await request('/menu')).text(); assert(menu.includes('aria-label="ค้นหาเมนูอาหาร"')); assert(menu.includes('เลือกหมวดอาหาร'));
  const menuPage = parse(menu);
  assert(!menuPage.querySelector('.book-shortcuts'));
  assert.equal(menuPage.querySelectorAll('a[href="/#booking"]').length,2);
  assert(menuPage.querySelector('.menu-tools a[href="/#booking"]'));
  assert(menuPage.querySelector('aside.quick-links a[href="/#booking"]'));
  assert(menuPage.querySelector('nav a[href="/shop"]'));
  pass('Menu booking links are limited to desktop tools and the mobile bar, and delivery is in navigation');
  const dishCount = html => (html.split('</main>')[0].match(/<h4\b/g) || []).length;
  const counts = await db.get("SELECT COUNT(*) total, SUM(is_recommended) picks FROM menus WHERE is_visible=1");
  assert.equal(dishCount(menu),counts.picks);
  const fullMenu = await (await request('/menu?category='+encodeURIComponent('ทั้งหมด'))).text();
  assert.equal(dishCount(fullMenu),counts.total);
  await db.run('UPDATE menus SET is_recommended=0');
  assert.equal(dishCount(await (await request('/menu')).text()),counts.total);
  pass('Menu opens with restaurant picks, respects full menu links and falls back to all dishes');
  const travel=await (await request('/travel')).text(); assert.match(travel,/<details class="travel-history"/);
  const directions=await (await request('/directions')).text(); assert(directions.indexOf('เปิด Google Maps เพื่อนำทาง')<directions.indexOf('<iframe'));
  assert(directions.includes('มีที่จอดรถที่ร้าน') && directions.indexOf('มีที่จอดรถที่ร้าน')<directions.indexOf('<iframe'));
  assert(travel.includes('ค้นหาและเลือกย่าน'));
  const guide = parse(travel);
  const map = guide.querySelector('a.map-image');
  assert(map.querySelector('img'));
  assert.equal(map.getAttribute('href'),guide.querySelector('a.map-enlarge').getAttribute('href'));
  assert(guide.querySelectorAll('a.travel-hotspot').length > 0);
  const shopForm = parse(await (await request('/shop')).text()).querySelector('form');
  const shopSteps = ['id="shop-quantity"', 'กรอกที่อยู่จัดส่ง', 'id="shop-name"', 'id="shop-summary"', 'type="submit"'].map(key=>shopForm.toString().indexOf(key));
  assert(shopSteps.every((pos,i)=>pos >= 0 && (!i || pos > shopSteps[i-1])));
  pass('Live design without preview links, direct visit navigation, map zoom and quantity before shipping');
  const book=await (await request('/blog')).text();
  for (const part of [1,4,5]) {
    assert(book.includes('href="#part-'+part+'"'));
    assert(book.includes('id="part-'+part+'"'));
  }
  pass('Public menu, travel shortcuts, linked book sections, parking and navigation before the map');
  const concurrentInput = {...input,phone:'0861112244',time:'13:00',requestKey:randomUUID()};
  const concurrent = await Promise.all([post(concurrentInput),post(concurrentInput)]);
  for (const response of concurrent) assert.equal(response.status,200);
  const concurrentReceipts = await Promise.all(concurrent.map(response => response.json()));
  assert.equal(concurrentReceipts[0].bookingCode,concurrentReceipts[1].bookingCode);
  const concurrentRecord = await db.get('SELECT * FROM reservations WHERE booking_code=?',concurrentReceipts[0].bookingCode);
  assert.equal((await db.get('SELECT COUNT(*) n FROM reservations')).n,2);
  pass('Two simultaneous copies of a request return one booking without overlapping transactions');
  const removed = await request(`/api/admin/reservations?id=${record.id}`, {method:'DELETE',headers:{cookie}});
  assert.equal(removed.status,200);
  assert.equal((await db.get('SELECT COUNT(*) n FROM reservation_requests WHERE reservation_id=?',record.id)).n,0);
  assert.equal((await request(`/api/admin/reservations?id=${concurrentRecord.id}`, {method:'DELETE',headers:{cookie}})).status,200);
  assert.equal((await db.get('SELECT COUNT(*) n FROM reservation_requests')).n,0);
  assert.equal((await request(receipt.statusUrl)).status,404);
  pass('Removing a simulated reservation also cleans its retry key without blocking the admin action');
  assert(!log.includes('api.line.me'));
  await fs.writeFile(path.join(directory,'results.json'),JSON.stringify({passed,productionMutations:0,lineCredentials:false},null,2));
  console.log(JSON.stringify({groups:passed.length,directory},null,2));
}

main().catch(error => { console.error(error); process.exitCode=1; }).finally(async () => {
  if (server && server.exitCode === null) {
    const exited = new Promise(resolve => server.once('exit',resolve)); server.kill('SIGTERM'); await exited;
  }
  if (db) await db.close();
});
