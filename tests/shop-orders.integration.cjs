/* eslint-disable @typescript-eslint/no-require-imports -- Standalone Node integration runner. */
// Run after the production build: NODE_PATH=<runtime packages> node tests/shop-orders.integration.cjs
// Uses the built original checkout, temporary databases, and local test servers.
// Creates only temporary databases and local test servers. Never sends LINE messages or payments.
const {chromium} = require('playwright');
const {spawn} = require('node:child_process');
const {mkdtempSync, copyFileSync, writeFileSync, readFileSync} = require('node:fs');
const {tmpdir} = require('node:os');
const path = require('node:path');
const {randomBytes,createHmac} = require('node:crypto');
const sqlite3 = require('sqlite3');
const {open} = require('sqlite');
const assert = require('node:assert/strict');
const children = [];
let browser;
const password = '1555';
async function fillShippingAddress(page, values) {
  for (const [id, value] of Object.entries(values)) {
    const field = page.locator('#shop-' + id);
    if (id === 'note' && !(await field.isVisible())) {
      await page.getByText('เพิ่มหมายเหตุ (ถ้ามี)', {exact: true}).click();
    }
    await field.fill(value);
  }
}
async function assertCheckoutLocked(page) {
  for (const id of ['quantity', 'name', 'phone', 'address', 'subdistrict', 'district', 'province', 'postcode', 'note', 'bundle-3', 'bundle-6', 'bundle-9']) {
    assert(await page.locator('#shop-' + id).isDisabled(), `Pending order locks ${id}`);
  }
  for (const name of ['กรอกที่อยู่จัดส่ง', 'เพิ่มจำนวน 1 แพ็ก', 'ลดจำนวน 1 แพ็ก']) {
    assert(await page.getByRole('button', {name, exact: true}).isDisabled(), `Pending order locks ${name}`);
  }
}
async function main() {
  const directory=mkdtempSync(path.join(tmpdir(),'lablae-orders-'));
  const databasePath=path.join(directory,'test.db');
  copyFileSync('database/seed.db',databasePath);
  const db=await open({filename:databasePath,driver:sqlite3.Database});
  await db.run("DELETE FROM settings WHERE key IN ('admin_password','admin_password_hash')");
  const reservationsBefore=(await db.get('SELECT COUNT(*) AS count FROM reservations')).count;
  function start(port,enabled,extra={}) {
    const proc=spawn(process.execPath,['node_modules/next/dist/bin/next','start','-p',String(port)],{env:{...process.env,DATABASE_PATH:databasePath,UPLOAD_DIR:path.join(directory,'uploads'),ADMIN_PASSWORD:password,ADMIN_PASSWORD_RESET:password,ADMIN_PASSWORD_RESET_VERSION:'test-reset-1',ADMIN_SESSION_SECRET:password,SHOP_ORDERS_ENABLED:enabled,WEBSITE_ANALYTICS_ENABLED:'0',LINE_CHANNEL_ACCESS_TOKEN:'',LINE_CHANNEL_SECRET:'booking-only-secret',SHOP_LINE_CHANNEL_SECRET:'test-line-secret',SHOP_LINE_CHANNEL_ACCESS_TOKEN:'',LINE_GROUP_ID:'booking-group',...extra},stdio:'ignore'});
    children.push(proc);return proc;
  }
  async function ready(base) {
    for(let i=0;i<60;i++){try{await fetch(base+'/robots.txt');return;}catch{await new Promise(r=>setTimeout(r,200));}}
    throw Error('Local server did not start');
  }
  start(3031,'0'); start(3032,'1');
  const closed='http://localhost:3031', base='http://localhost:3032';
  await Promise.all([ready(closed),ready(base)]);
  assert.equal((await fetch(closed+'/shop')).status,404);
  assert.equal((await fetch(closed+'/api/shop/orders',{method:'POST',headers:{origin:closed,'content-type':'application/json'},body:'{}'})).status,403);
  const login=await fetch(base+'/api/admin/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({password,remember:true})});
  assert.equal(login.status,200);
  assert(login.headers.get('set-cookie').includes('Max-Age=2592000'));
  assert.equal((await db.get("SELECT value FROM settings WHERE key='admin_password_reset_version'")).value,require('node:crypto').createHash('sha256').update('test-reset-1\0'+password).digest('hex'));
  const cookie=login.headers.get('set-cookie').split(';')[0];
  const requestKey=randomBytes(24).toString('hex');
  const address={name:'ผู้รับทดสอบ',phone:'0812345678',address:'ข้อมูลสมมติ 1',subdistrict:'ทดสอบ',district:'ทดสอบ',province:'อุตรดิตถ์',postcode:'53130',note:'ออเดอร์ทดสอบ ห้ามจัดส่ง'};
  const input={requestKey,quantity:3,address,goodsBaht:1,shippingBaht:0,status:'paid'};
  const post=(body,origin=base)=>fetch(base+'/api/shop/orders',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(body)});
  assert.equal((await post(input,'https://example.com')).status,403);
  assert.equal((await post({...input,quantity:0},'https://www.lablae.net')).status,400);
  assert.equal((await post(input,'https://www.lablae.net.evil.example')).status,403);
  assert.equal((await post({...input,quantity:1.5})).status,400);
  assert.equal((await post({...input,quantity:0})).status,400);
  const responses=await Promise.all([post(input),post(input),post(input)]);
  assert(responses.every(r=>r.status===201));
  const created=await Promise.all(responses.map(r=>r.json()));
  assert(created.every(r=>r.url===created[0].url));
  assert.equal((await post({...input,quantity:4})).status,409);
  let order=await db.get('SELECT * FROM shop_orders');
  assert.equal((await db.get('SELECT COUNT(*) AS count FROM shop_orders')).count,1);
  assert.equal(order.unit_price,339);assert.equal(order.goods_baht,999);assert.equal(order.shipping_baht,0);assert.equal(order.status,'requested');
  const update=(body,authenticated=true,origin=base)=>fetch(base+'/api/admin/shop-orders',{method:'POST',headers:{origin,'content-type':'application/json',...(authenticated?{cookie}:{})},body:JSON.stringify({id:order.id,version:order.version,...body})});
  assert.equal((await update({action:'paid',confirmed:true},false)).status,401);
  assert.equal((await update({action:'paid',confirmed:true},true,'https://example.com')).status,403);
  assert.equal((await update({action:'paid',confirmed:true})).status,409);
  assert.equal((await update({action:'quote',shippingBaht:210})).status,400);
  browser=await chromium.launch({channel:'chrome',headless:true});
  const context=await browser.newContext({viewport:{width:390,height:844}});
  await context.addCookies([{name:'admin_session',value:cookie.slice('admin_session='.length),domain:'localhost',path:'/',httpOnly:true,sameSite:'Strict'}]);
  const page=await context.newPage();
  await page.goto(base+'/admin/shop');
  await page.getByRole('button',{name:'ทั้งหมด',exact:true}).click();
  assert.equal(await page.getByLabel('ค่าส่ง (บาท)',{exact:true}).inputValue(),'0');
  assert.equal(await page.getByLabel('ค่าส่ง (บาท)',{exact:true}).getAttribute('readonly'),'');
  await page.getByLabel('ขนส่งและรอบส่งที่ยืนยัน',{exact:true}).fill('นิ่ม — รอบทดสอบ ห้ามส่งจริง');
  await page.getByLabel('ช่องทางรับเงินและชื่อบัญชี',{exact:true}).fill('ช่องทางทดสอบเท่านั้น ไม่ใช่บัญชีรับเงินจริง');
  await page.getByRole('checkbox',{name:'ตรวจสินค้าพร้อมส่ง'}).check();
  await page.getByRole('button',{name:'ยืนยันยอดให้ลูกค้า',exact:true}).click();
  await page.getByRole('button',{name:'ยืนยันรับเงินแล้ว',exact:true}).waitFor();
  assert.equal(await page.getByRole('button',{name:'ยืนยันยอดให้ลูกค้า',exact:true}).isVisible(),false);
  await page.getByText('แก้ไขยอดหรือข้อมูลจัดส่ง',{exact:true}).click();
  assert(await page.getByRole('button',{name:'ยืนยันยอดให้ลูกค้า',exact:true}).isVisible());
  await page.getByText('แก้ไขยอดหรือข้อมูลจัดส่ง',{exact:true}).click();
  assert.equal((await update({action:'cancel'})).status,409); // stale version
  order=await db.get('SELECT * FROM shop_orders');assert.equal(order.status,'quoted');assert.equal(order.shipping_baht,0);
  const customer=await browser.newPage({viewport:{width:390,height:844}});
  const response=await customer.goto(base+created[0].url);
  assert(response.headers()['cache-control'].includes('no-store'));
  assert.equal(response.headers()['referrer-policy'],'no-referrer');
  assert.equal(await customer.getByText('ยอดรวม 999 บาท',{exact:true}).count(),1);
  assert.equal(await customer.locator('script[src*="googletagmanager"]').count(),0);
  await page.getByRole('checkbox',{name:'ตรวจเงินเข้าบัญชีจริงครบ'}).check();
  await page.getByRole('button',{name:'ยืนยันรับเงินแล้ว',exact:true}).click();
  await page.getByLabel('ชื่อขนส่งและเลขพัสดุ',{exact:true}).fill('นิ่ม TEST-ONLY-0001');
  await page.getByRole('button',{name:'บันทึกการจัดส่ง',exact:true}).click();
  await page.getByText('จัดส่ง: นิ่ม TEST-ONLY-0001',{exact:true}).waitFor();
  await customer.reload();
  assert.equal(await customer.getByText('นิ่ม TEST-ONLY-0001',{exact:true}).count(),1);
  assert(await customer.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  // Mobile and desktop prices show the promotion and keep larger quantities selectable.
  await customer.goto(base+'/shop');
  await customer.getByRole('button',{name:'กรอกที่อยู่จัดส่ง',exact:true}).click();
  await customer.waitForFunction(()=>document.activeElement?.id==='shop-name');
  assert.equal(await customer.locator('#shop-quantity').inputValue(),'3');
  assert.equal(await customer.evaluate(()=>document.activeElement?.id),'shop-name');
  for (const [quantity, total] of [[3,999],[6,1998],[9,2997]]) {
    const radio=customer.getByRole('radio',{name:`${quantity} แพ็ก`,exact:true});
    await radio.locator('..').click(); // Customers select the visible card; the radio is visually hidden.
    assert.equal(await radio.isChecked(),true);
    assert.equal(await customer.getByTestId('selected-total').innerText(),await customer.getByTestId('shop-total').innerText());
    await customer.getByRole('button',{name:'กรอกที่อยู่จัดส่ง',exact:true}).click();
    assert.equal(await customer.evaluate(()=>document.activeElement?.id),'shop-name');
    assert.equal(await customer.locator('#shop-quantity').inputValue(),String(quantity));
    assert.equal(await customer.getByTestId('shop-total').innerText(),`${total.toLocaleString('th-TH')} บาท`);
  }
  await customer.locator('#shop-quantity').fill('2');
  assert.equal(await customer.getByTestId('shop-total').innerText(),'878 บาท');
  await customer.locator('#shop-address').fill('ทดสอบการเก็บที่อยู่');
  await customer.goto(base+'/');
  await customer.locator('.book-delivery a').click();
  await customer.getByRole('heading',{name:'ครั้งก่อนเลือกไว้ 2 แพ็ก'}).waitFor();
  assert(await customer.locator('button[type=submit]').isDisabled());
  await customer.getByRole('button',{name:/ใช้จำนวนเดิม 2 แพ็ก/}).click();
  assert.equal(await customer.getByTestId('shop-total').innerText(),'878 บาท');
  await customer.reload();
  await customer.getByRole('button',{name:/ใช้โปร 3 แพ็ก/}).click();
  assert.equal(await customer.locator('#shop-address').inputValue(),'ทดสอบการเก็บที่อยู่');
  assert.equal(await customer.getByTestId('shop-total').innerText(),'999 บาท');
  await customer.locator('#shop-address').fill('');
  await customer.locator('#shop-quantity').fill('2');
  await customer.getByRole('button',{name:'เลือก 3 แพ็ก',exact:true}).click();
  assert.equal(await customer.locator('#shop-quantity').inputValue(),'3');
  assert.equal(await customer.getByTestId('shop-total').innerText(),'999 บาท');
  await customer.locator('#shop-quantity').fill('9');
  assert.equal(await customer.getByRole('button',{name:'เพิ่มจำนวน 1 แพ็ก',exact:true}).isDisabled(),false);
  assert(await customer.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await customer.locator('#shop-quantity-heading').scrollIntoViewIfNeeded();
  await customer.screenshot({path:path.join(directory,'shop-mobile.png')});
  await customer.setViewportSize({width:1440,height:1000});
  await customer.evaluate(()=>scrollTo(0,0));
  await customer.screenshot({path:path.join(directory,'shop-desktop.png')});
  console.log('Screenshots: '+directory);
  assert(await customer.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await customer.setViewportSize({width:390,height:844});
  // A customer's click flow creates a separate request and a reload preserves it.
  await customer.goto(base+'/shop');
  await customer.getByRole('button',{name:/ใช้จำนวนเดิม 9 แพ็ก/}).click();
  await customer.getByRole('radio',{name:'3 แพ็ก',exact:true}).locator('..').click();
  await customer.getByRole('radio',{name:'9 แพ็ก',exact:true}).locator('..').click();
  await customer.getByRole('button',{name:'เพิ่มจำนวน 1 แพ็ก',exact:true}).click();
  assert.equal(await customer.locator('#shop-quantity').inputValue(),'10');
  await customer.locator('#shop-quantity').fill('20');
  assert.equal(await customer.getByTestId('shop-total').innerText(),'6,672 บาท');
  assert.equal(await customer.getByText('รอร้านยืนยัน',{exact:true}).count(),0);
  const beforeInvalidSubmit=(await db.get('SELECT COUNT(*) AS count FROM shop_orders')).count;
  await customer.getByRole('button',{name:'สั่งซื้อ · ไปชำระเงิน',exact:true}).click();
  await customer.waitForFunction(()=>document.activeElement?.id==='shop-name');
  assert(await customer.locator('#shop-name').getAttribute('aria-invalid')==='true');
  assert.equal((await db.get('SELECT COUNT(*) AS count FROM shop_orders')).count,beforeInvalidSubmit);
  await fillShippingAddress(customer,{...address,phone:'0891234567'});
  // Enter in an address input submits directly; no separate review page intervenes.
  await customer.locator('#shop-postcode').press('Enter');
  await customer.waitForURL('**/shop/orders/*');
  const savedUrl=customer.url();await customer.reload();assert.equal(customer.url(),savedUrl);
  assert.equal(await customer.getByRole('status').innerText(),'รอร้านยืนยันสินค้าและรอบส่ง');
  assert.equal((await db.get('SELECT COUNT(*) AS count FROM shop_orders')).count,2);
  assert.equal((await db.get('SELECT COUNT(*) AS count FROM reservations')).count,reservationsBefore);
  assert.equal((await customer.goto(base+'/shop/orders/'+randomBytes(24).toString('hex'))).status(),404);
  const bulkOrder=await db.get('SELECT * FROM shop_orders WHERE phone=?','0891234567');
  assert.equal(bulkOrder.quantity,20);assert.equal(bulkOrder.goods_baht,6672);assert.equal(bulkOrder.shipping_baht,0);
  assert.equal((await update({id:bulkOrder.id,version:bulkOrder.version,action:'quote',shippingBaht:0,paymentInstructions:'บัญชีทดสอบเท่านั้น ห้ามโอนเงินจริง',dispatchNote:'วางแผนผลิตสำหรับรอบทดสอบ',confirmed:true})).status,200);
  await customer.goto(savedUrl);
  assert.equal(await customer.getByText('ยอดรวม 6,672 บาท',{exact:true}).count(),1);
  // Rate limit is persistent; attempts cannot create arbitrarily many requests for one phone.
  for(let i=0;i<4;i++) assert.equal((await post({...input,requestKey:randomBytes(24).toString('hex')})).status,201);
  assert.equal((await post({...input,requestKey:randomBytes(24).toString('hex')})).status,429);
  assert.equal((await db.get('SELECT COUNT(*) AS count FROM shop_order_events WHERE order_id=?',order.id)).count,4);
  // Payment QR: only quoted private orders receive the original image.
  const sharp=require('sharp');
  const firstQr=await sharp({create:{width:120,height:120,channels:3,background:'white'}}).png().toBuffer();
  const nextQr=await sharp({create:{width:120,height:120,channels:3,background:'black'}}).png().toBuffer();
  const uploadQr=async(bytes,version,authenticated=true,origin=base)=>{
    const form=new FormData();form.set('recipient','ชื่อผู้รับทดสอบเท่านั้น');form.set('version',String(version));
    form.set('file',new File([bytes],'test-only.png',{type:'image/png'}));
    return fetch(base+'/api/admin/shop-payment',{method:'POST',headers:{origin,...(authenticated?{cookie}:{})},body:form});
  };
  assert.equal((await fetch(base+'/api/admin/shop-payment')).status,401);
  assert.equal((await uploadQr(firstQr,0,false)).status,401);
  assert.equal((await uploadQr(firstQr,0,true,'https://example.com')).status,403);
  assert.equal((await uploadQr(Buffer.from('invalid image'),0)).status,400);
  assert.equal((await uploadQr(firstQr,0)).status,200);
  for (const [quantity, goods, shipping] of [[1,339,200],[2,678,200],[3,999,0],[4,1338,0],[6,1998,0],[9,2997,0],[10,3336,0],[20,6672,0],[21,6993,0]]) {
    const res = await post({...input,quantity,requestKey:randomBytes(24).toString('hex'),address:{...address,phone:'08700000'+String(quantity).padStart(2,'0')}});
    assert.equal(res.status,201);
    const data=await res.json();
    const fresh=await db.get('SELECT * FROM shop_orders WHERE token=?',data.url.split('/').pop());
    assert.equal(fresh.unit_price,339);
    assert.equal(fresh.goods_baht,goods);
    assert.equal(fresh.shipping_baht,shipping);
    assert.equal(fresh.status,shipping===null?'requested':'quoted');
    assert.equal((await fetch(base+data.url+'/payment-qr')).status,shipping===null?404:200);
    if(shipping!==null) assert(JSON.parse(fresh.payment_qr_json).recipient);
  }

  const paymentConfig=await db.get('SELECT * FROM shop_payment_config WHERE id=1');
  assert.equal((await fetch(savedUrl+'/payment-qr')).status,404); // manual quote
  let bulk=await db.get('SELECT * FROM shop_orders WHERE id=?',bulkOrder.id);
  const qrQuote={id:bulk.id,version:bulk.version,action:'quote',shippingBaht:0,paymentMethod:'qr',paymentQrFilename:paymentConfig.filename,dispatchNote:'รอบส่งทดสอบ',confirmed:true};
  assert.equal((await update({...qrQuote,paymentQrFilename:'wrong'})).status,409);
  assert.equal((await update(qrQuote)).status,200);
  await customer.goto(savedUrl);
  const qrImage=customer.getByRole('img',{name:'QR พร้อมเพย์ของ ชื่อผู้รับทดสอบเท่านั้น',exact:true});
  await qrImage.waitFor();
  assert.equal(await qrImage.evaluate(async img=>{await img.decode();return img.naturalWidth>0;}),true);
  assert.equal(await customer.getByRole('link',{name:'บันทึกรูป QR',exact:true}).count(),1);
  let qrResponse=await fetch(savedUrl+'/payment-qr?download=1');
  assert(qrResponse.headers.get('cache-control').includes('no-store'));
  assert(qrResponse.headers.get('content-disposition').includes('attachment'));
  assert.deepEqual(Buffer.from(await qrResponse.arrayBuffer()),firstQr);
  assert.equal((await uploadQr(nextQr,1)).status,200);
  assert.equal((await uploadQr(firstQr,1)).status,400); // stale settings version
  // Updating the default cannot change the recipient/image of an existing quote.
  qrResponse=await fetch(savedUrl+'/payment-qr');
  assert.deepEqual(Buffer.from(await qrResponse.arrayBuffer()),firstQr);
  // Slips stay private, idempotent, and never mark an order paid.
  const slipKey=randomBytes(24).toString('hex');
  const uploadSlip=(bytes,key=slipKey,token=bulk.token,origin=base,fileOptions={})=>{
    const form=new FormData();form.set('requestKey',key);form.set('file',new File([bytes],fileOptions.name||'slip.png',{type:fileOptions.type===undefined?'image/png':fileOptions.type}));
    return fetch(base+'/api/shop/orders/'+token+'/slip',{method:'POST',headers:{origin},body:form});
  };
  assert.equal((await uploadSlip(firstQr,slipKey,bulk.token,'https://example.com')).status,403);
  assert.equal((await uploadSlip(Buffer.from('bad'))).status,400);
  assert.equal((await uploadSlip(firstQr,slipKey,randomBytes(24).toString('hex'))).status,404);
  const slipResponses=await Promise.all([uploadSlip(firstQr),uploadSlip(firstQr)]);
  assert(slipResponses.every(r=>r.status===200));
  const slipResults=await Promise.all(slipResponses.map(r=>r.json()));assert.equal(slipResults[0].id,slipResults[1].id);
  assert.equal((await uploadSlip(nextQr)).status,409);
  const slipUrl=base+'/api/admin/shop-orders/'+bulk.id+'/slip/'+slipResults[0].id;
  assert.equal((await fetch(slipUrl)).status,401);
  const privateSlip=await fetch(slipUrl,{headers:{cookie}});assert.equal(privateSlip.status,200);
  assert(privateSlip.headers.get('cache-control').includes('no-store'));assert.deepEqual(Buffer.from(await privateSlip.arrayBuffer()),firstQr);
  assert.equal((await db.get('SELECT status FROM shop_orders WHERE id=?',bulk.id)).status,'quoted');
  assert.equal((await db.get("SELECT COUNT(*) n FROM shop_line_outbox WHERE event_key=?",'slip:'+slipResults[0].id)).n,1);
  await customer.reload();assert.equal(await customer.getByLabel('รูปหรือไฟล์สลิป',{exact:true}).count(),1);
  await customer.goto(savedUrl);
  await customer.getByText('ต้องการแนบสลิปเพิ่มเติม',{exact:true}).click();
  const slipInput=customer.getByLabel('รูปหรือไฟล์สลิป',{exact:true});
  assert(await slipInput.isVisible());
  const pick=customer.waitForEvent('filechooser');
  await slipInput.click();
  await (await pick).setFiles({name:'test-slip.png',mimeType:'image/png',buffer:nextQr});
  assert(await customer.getByText('เลือกแล้ว: test-slip.png',{exact:true}).isVisible());
  // Cancelling/clearing the native picker must not lose the previously selected File.
  const cancelPick=customer.waitForEvent('filechooser');
  await slipInput.click();
  await (await cancelPick).setFiles([]);
  assert(await customer.getByText('เลือกแล้ว: test-slip.png',{exact:true}).isVisible());
  assert.equal(await customer.getByRole('button',{name:'ส่งสลิปให้ร้านตรวจสอบ',exact:true}).isDisabled(),false);
  // The server can commit an upload before the connection is lost. A retry must
  // retain the File and request key and produce one slip and one notification.
  const slipAttempts=[];
  await customer.route('**/slip',async route=>{
    const payload=route.request().postDataBuffer().toString('latin1');
    slipAttempts.push({key:payload.match(/name="requestKey"\r\n\r\n([a-f0-9]{48})/)?.[1],hasFilename:payload.includes('filename="test-slip.png"')});
    await route.fetch();
    await route.abort('internetdisconnected');
  });
  await customer.getByRole('button',{name:'ส่งสลิปให้ร้านตรวจสอบ',exact:true}).click();
  await customer.getByText(/เชื่อมต่อไม่สำเร็จ/).waitFor();
  assert(await customer.getByText('เลือกแล้ว: test-slip.png',{exact:true}).isVisible());
  const slipCountBeforeRetry=(await db.get('SELECT COUNT(*) n FROM shop_order_slips WHERE order_id=?',bulk.id)).n;
  assert.equal(slipCountBeforeRetry,2);
  await customer.unroute('**/slip');
  await customer.route('**/slip',async route=>{
    const payload=route.request().postDataBuffer().toString('latin1');
    slipAttempts.push({key:payload.match(/name="requestKey"\r\n\r\n([a-f0-9]{48})/)?.[1],hasFilename:payload.includes('filename="test-slip.png"')});
    await route.continue();
  });
  const browserSlipResponse=customer.waitForResponse(response=>response.url().endsWith('/slip')&&response.request().method()==='POST');
  await customer.getByRole('button',{name:'ส่งสลิปให้ร้านตรวจสอบ',exact:true}).click();
  assert.equal((await browserSlipResponse).status(),200);
  await customer.unroute('**/slip');
  assert.equal(slipAttempts.length,2);assert(slipAttempts.every(attempt=>attempt.hasFilename));
  assert.match(slipAttempts[0].key,/^[a-f0-9]{48}$/);assert.equal(slipAttempts[0].key,slipAttempts[1].key);
  assert.equal((await db.get('SELECT COUNT(*) n FROM shop_order_slips WHERE order_id=?',bulk.id)).n,slipCountBeforeRetry);
  assert.equal((await db.get("SELECT COUNT(*) n FROM shop_line_outbox WHERE event_key LIKE 'slip:%' AND order_id=?",bulk.id)).n,slipCountBeforeRetry);
  assert.equal((await db.get('SELECT status FROM shop_orders WHERE id=?',bulk.id)).status,'quoted');
  await customer.getByText('ได้รับสลิปแล้ว · รอร้านตรวจเงิน',{exact:true}).waitFor();
  assert.equal(await customer.getByRole('link',{name:'บันทึกรูป QR',exact:true}).isVisible(),false);
  await customer.screenshot({path:path.join(directory,'slip-received-mobile.png')});
  // Bank apps may export a WebP image, a PDF, or an image without its MIME type.
  const validationRes=await post({...input,quantity:1,requestKey:randomBytes(24).toString('hex'),address:{...address,phone:'0860000050'}});
  assert.equal(validationRes.status,201);
  const validationOrder=await db.get('SELECT * FROM shop_orders WHERE token=?',(await validationRes.json()).url.split('/').pop());
  const formatUpload=(bytes,options)=>uploadSlip(bytes,randomBytes(24).toString('hex'),validationOrder.token,base,options);
  assert.equal((await formatUpload(Buffer.from('not a PDF'),{name:'slip.pdf',type:'application/pdf'})).status,400);
  assert.equal((await formatUpload(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>'),{name:'slip.svg',type:'image/svg+xml'})).status,400);
  const gif=await sharp(firstQr).gif().toBuffer();
  assert.equal((await formatUpload(gif,{name:'slip.gif',type:'image/gif'})).status,400);
  assert.equal((await formatUpload(Buffer.alloc(10*1024*1024+1),{name:'large.png',type:'image/png'})).status,400);
  const unknownMimeResponse=await formatUpload(firstQr,{name:'bank-slip.png',type:''});
  assert.equal(unknownMimeResponse.status,200);
  const webp=await sharp(nextQr).webp().toBuffer();
  const webpResponse=await formatUpload(webp,{name:'bank-slip.webp',type:'image/webp'});
  assert.equal(webpResponse.status,200);
  const webpId=(await webpResponse.json()).id;
  const webpRead=await fetch(base+'/api/admin/shop-orders/'+validationOrder.id+'/slip/'+webpId,{headers:{cookie}});
  assert.equal(webpRead.headers.get('content-type'),'image/webp');
  assert.deepEqual(Buffer.from(await webpRead.arrayBuffer()),webp);
  const pdfObjects=[
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 100 100] /Contents 4 0 R >>',
    '<< /Length 0 >>\nstream\n\nendstream',
  ];
  let pdfText='%PDF-1.4\n';const offsets=[0];
  for(let i=0;i<pdfObjects.length;i++){offsets.push(Buffer.byteLength(pdfText));pdfText+=`${i+1} 0 obj\n${pdfObjects[i]}\nendobj\n`;}
  const xrefOffset=Buffer.byteLength(pdfText);
  pdfText+='xref\n0 5\n0000000000 65535 f \n'+offsets.slice(1).map(offset=>String(offset).padStart(10,'0')+' 00000 n \n').join('');
  pdfText+=`trailer\n<< /Size 5 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  const pdf=Buffer.from(pdfText);
  const pdfResponse=await formatUpload(pdf,{name:'bank-slip.pdf',type:'application/pdf'});
  assert.equal(pdfResponse.status,200);
  const pdfId=(await pdfResponse.json()).id;
  const pdfUrl=base+'/api/admin/shop-orders/'+validationOrder.id+'/slip/'+pdfId;
  assert.equal((await fetch(pdfUrl)).status,401);
  const pdfRead=await fetch(pdfUrl,{headers:{cookie}});
  assert.equal(pdfRead.status,200);assert.equal(pdfRead.headers.get('content-type'),'application/pdf');
  assert(pdfRead.headers.get('content-disposition').includes('attachment'));
  assert(pdfRead.headers.get('content-security-policy').includes('sandbox'));
  assert.equal(pdfRead.headers.get('x-content-type-options'),'nosniff');
  assert(pdfRead.headers.get('cache-control').includes('no-store'));
  assert.deepEqual(Buffer.from(await pdfRead.arrayBuffer()),pdf);
  assert.equal((await formatUpload(nextQr,{name:'fourth.png',type:'image/png'})).status,429);
  assert.equal((await db.get('SELECT status FROM shop_orders WHERE id=?',validationOrder.id)).status,'quoted');
  const largeRes=await post({...input,quantity:1,requestKey:randomBytes(24).toString('hex'),address:{...address,phone:'0860000051'}});
  assert.equal(largeRes.status,201);const largeToken=(await largeRes.json()).url.split('/').pop();
  const overOldLimit=Buffer.concat([firstQr,Buffer.alloc(5*1024*1024)]);
  assert(overOldLimit.length>5*1024*1024&&overOldLimit.length<10*1024*1024);
  assert.equal((await uploadSlip(overOldLimit,randomBytes(24).toString('hex'),largeToken)).status,200);
  console.log('PASS: visible native slip picker, retained selection after cancel/failure, committed-upload retry without duplicate slips, WebP/PDF/unknown-MIME image acceptance, 10 MB file validation and private PDF attachment delivery.');
  // Signed pairing is one-time and cannot overwrite the booking group.
  const lineAction=(action,authenticated=true)=>fetch(base+'/api/admin/shop-line',{method:'POST',headers:{origin:base,'content-type':'application/json',...(authenticated?{cookie}:{})},body:JSON.stringify({action})});
  assert.equal((await lineAction('pair',false)).status,401);
  const pair=await (await lineAction('pair')).json();
  const webhook=async(group,text,signed=true)=>{
    const body=JSON.stringify({events:[{type:'message',webhookEventId:randomBytes(12).toString('hex'),source:{type:'group',groupId:group},message:{type:'text',text}}]});
    return fetch(base+'/api/shop/line/webhook',{method:'POST',headers:{'content-type':'application/json','x-line-signature':signed?createHmac('sha256','test-line-secret').update(body).digest('base64'):'invalid'},body});
  };
  assert.equal((await webhook('shop-group',pair.command,false)).status,401);
  assert.equal((await webhook('booking-group',pair.command)).status,200);
  assert.equal((await db.get('SELECT group_id FROM shop_line_config')).group_id,'');
  assert.equal((await webhook('shop-group',pair.command)).status,200);
  assert.equal((await db.get('SELECT group_id FROM shop_line_config')).group_id,'shop-group');
  await webhook('wrong-group',pair.command);
  assert.equal((await db.get('SELECT group_id FROM shop_line_config')).group_id,'shop-group');
  assert.equal((await db.get("SELECT COUNT(*) n FROM shop_line_outbox WHERE state!='pending'")).n,0);
  // A separate process intercepts every LINE request; no external messages can be sent.
  const mockPath=path.join(directory,'mock-line.cjs'), logPath=path.join(directory,'line-requests.jsonl'), modePath=path.join(directory,'line-mode');
  writeFileSync(modePath,'500');
  writeFileSync(mockPath,`const fs=require('node:fs');const original=global.fetch;global.fetch=async(input,init)=>{const url=String(input);if(url.startsWith('https://api.line.me/')){fs.appendFileSync(${JSON.stringify(logPath)},JSON.stringify({body:init.body,key:init.headers['X-Line-Retry-Key']})+'\\n');const status=Number(fs.readFileSync(${JSON.stringify(modePath)},'utf8'));return new Response('{}',{status,headers:status===409?{'x-line-accepted-request-id':'test-accepted'}:{}});}return original(input,init);};`);
  start(3033,'1',{SHOP_LINE_CHANNEL_ACCESS_TOKEN:'FAKE-NONFUNCTIONAL-TOKEN',NODE_OPTIONS:'--require='+mockPath});
  const mockBase='http://localhost:3033';await ready(mockBase);
  const retryMock=()=>fetch(mockBase+'/api/admin/shop-line',{method:'POST',headers:{origin:mockBase,cookie,'content-type':'application/json'},body:JSON.stringify({action:'retry'})});
  assert.equal((await retryMock()).status,200);
  assert((await db.get("SELECT COUNT(*) n FROM shop_line_outbox WHERE state='retry'")).n>0);
  const beforeRetry=(await db.get('SELECT retry_key FROM shop_line_outbox ORDER BY id LIMIT 1')).retry_key;
  writeFileSync(modePath,'409');await db.run("UPDATE shop_line_outbox SET next_attempt=0 WHERE state='retry'");
  assert.equal((await retryMock()).status,200);
  const accepted=await db.get('SELECT * FROM shop_line_outbox ORDER BY id LIMIT 1');assert.equal(accepted.state,'accepted');assert.equal(accepted.retry_key,beforeRetry);
  const calls=readFileSync(logPath,'utf8').trim().split('\n').map(line=>JSON.parse(line));
  const same=calls.filter(call=>call.key===beforeRetry);assert.equal(same.length,2);assert.equal(same[0].body,same[1].body);
  assert(!same[0].body.includes(order.token));assert(!same[0].body.includes(address.phone));
  await retryMock();assert.equal(readFileSync(logPath,'utf8').trim().split('\n').map(line=>JSON.parse(line)).filter(call=>call.key===beforeRetry).length,2);
  console.log('PASS: mocked LINE failure retry, immutable retry key/payload, accepted duplicate handling, no resending accepted jobs.');
  console.log('PASS: private slip uploads, concurrent deduplication, unpaid status preserved, durable outbox, signed one-time group pairing and booking isolation.');
  bulk=await db.get('SELECT * FROM shop_orders WHERE id=?',bulkOrder.id);
  assert.equal((await update({id:bulk.id,version:bulk.version,action:'paid',confirmed:true})).status,200);
  assert.equal((await fetch(savedUrl+'/payment-qr')).status,404);
  console.log('PASS: private QR setup, upload validation, original bytes, download, quoted-only access, immutable order payment details, stale settings and paid-order QR hiding.');
  // Recover drafts and legacy review links, then retry a committed request whose response was lost.
  await customer.goto(base+'/shop');
  await customer.locator('#shop-quantity').fill('3');
  const recoveryAddress={...address,phone:'0860000042'};
  await fillShippingAddress(customer,recoveryAddress);
  await customer.waitForFunction(()=>JSON.parse(sessionStorage.getItem('lablae-shop-draft-v1')||'null')?.address?.phone==='0860000042');
  await customer.reload();
  await customer.waitForFunction(()=>document.querySelector('#shop-phone')?.value==='0860000042');
  assert.equal(await customer.locator('#shop-name').inputValue(),address.name);
  assert.equal(await customer.locator('#shop-quantity').inputValue(),'3');
  for(const [id,value] of Object.entries(recoveryAddress)) assert.equal(await customer.locator('#shop-'+id).inputValue(),value);
  await customer.goto(base+'/');
  await customer.goBack();
  await customer.waitForFunction(()=>document.querySelector('#shop-phone')?.value==='0860000042');
  assert.equal(await customer.locator('#shop-quantity').inputValue(),'3');
  for(const [id,value] of Object.entries(recoveryAddress)) assert.equal(await customer.locator('#shop-'+id).inputValue(),value);
  await customer.goto(base+'/shop#review');
  await customer.reload(); // A legacy link can arrive as a full page load.
  await customer.waitForFunction(()=>document.activeElement?.id==='shop-summary');
  assert.equal(await customer.getByRole('heading',{name:'ตรวจสอบรายการของคุณ',exact:true}).count(),0);
  assert.equal(await customer.locator('#shop-phone').inputValue(),'0860000042');
  assert.equal(await customer.getByTestId('shop-total').innerText(),'999 บาท');
  await customer.goto(base+'/shop');
  let committedUrl='';
  let releaseLostResponse;
  let reportCommitted;
  const committed=new Promise(resolve=>{reportCommitted=resolve;});
  const orderAttempts=[];
  await customer.route('**/api/shop/orders',async route=>{
    orderAttempts.push(JSON.parse(route.request().postData()));
    const response=await route.fetch();committedUrl=(await response.json()).url;
    await new Promise(resolve=>{releaseLostResponse=resolve;reportCommitted();});
    await route.abort('internetdisconnected');
  });
  await customer.getByRole('button',{name:'สั่งซื้อ · ไปชำระเงิน',exact:true}).click();
  await Promise.race([committed,new Promise((_,reject)=>{
    const timeout=setTimeout(()=>reject(new Error('The isolated order did not commit within 20 seconds')),20_000);
    timeout.unref();
  })]);
  await assertCheckoutLocked(customer);
  assert(await customer.getByRole('button',{name:'กำลังบันทึก…',exact:true}).isDisabled());
  releaseLostResponse();
  await customer.getByText('เชื่อมต่อไม่สำเร็จ กดลองอีกครั้งได้ ระบบจะตรวจรายการเดิมให้โดยไม่สั่งซ้ำ',{exact:true}).waitFor();
  await assertCheckoutLocked(customer);
  assert(await customer.getByRole('button',{name:'ลองส่งรายการเดิมอีกครั้ง',exact:true}).isEnabled());
  await customer.unroute('**/api/shop/orders');
  const beforeRecovery=(await db.get('SELECT COUNT(*) n FROM shop_orders WHERE phone=?','0860000042')).n;
  assert.equal(beforeRecovery,1);
  await customer.reload();
  await customer.getByRole('button',{name:'ลองส่งรายการเดิมอีกครั้ง',exact:true}).waitFor();
  await assertCheckoutLocked(customer);
  for(const [id,value] of Object.entries(recoveryAddress)) assert.equal(await customer.locator('#shop-'+id).inputValue(),value);
  await customer.route('**/api/shop/orders',async route=>{orderAttempts.push(JSON.parse(route.request().postData()));await route.continue();});
  await customer.getByRole('button',{name:'ลองส่งรายการเดิมอีกครั้ง',exact:true}).click();
  await customer.waitForURL(base+committedUrl);
  await customer.unroute('**/api/shop/orders');
  assert.equal(orderAttempts.length,2);
  assert.match(orderAttempts[0].requestKey,/^[a-f0-9]{48}$/);
  assert.deepEqual(orderAttempts[1],orderAttempts[0]);
  assert.equal((await db.get('SELECT COUNT(*) n FROM shop_orders WHERE phone=?','0860000042')).n,1);
  assert.equal(await customer.evaluate(()=>sessionStorage.getItem('lablae-shop-draft-v1')),null);
  assert.equal(await customer.locator('script[src*="googletagmanager"]').count(),0);
  await customer.getByLabel('รูปหรือไฟล์สลิป',{exact:true}).setInputFiles({name:'recovered-order-slip.png',mimeType:'image/png',buffer:firstQr});
  await customer.route('**/slip',route=>route.abort('internetdisconnected'));
  await customer.getByRole('button',{name:'ส่งสลิปให้ร้านตรวจสอบ',exact:true}).click();
  await customer.getByText('เชื่อมต่อไม่สำเร็จ กดส่งสลิปอีกครั้งได้ ไม่ต้องเลือกไฟล์ใหม่',{exact:true}).waitFor();
  await customer.unroute('**/slip');
  await customer.getByRole('button',{name:'ส่งสลิปให้ร้านตรวจสอบ',exact:true}).click();
  await customer.getByText('ได้รับสลิปแล้ว · รอร้านตรวจเงิน',{exact:true}).waitFor();
  assert.equal(await customer.getByRole('link',{name:'บันทึกรูป QR',exact:true}).isVisible(),false);
  await customer.screenshot({path:path.join(directory,'received-default.png'),fullPage:true});
  await customer.getByRole('button',{name:'คัดลอกลิงก์ออเดอร์',exact:true}).click();
  await customer.locator('[role="status"]').filter({hasText:/คัดลอก|แตะช่อง/}).waitFor();
  await customer.goto(base+'/shop');
  assert.equal(await customer.getByRole('link',{name:/ดูออเดอร์ล่าสุด/}).getAttribute('href'),committedUrl);
  await customer.locator('#shop-quantity').fill('21');
  await fillShippingAddress(customer,{...address,phone:'0860000043'});
  assert.equal(await customer.getByTestId('shop-total').innerText(),'6,993 บาท');
  assert(await customer.getByRole('button',{name:'สั่งซื้อ · ไปชำระเงิน',exact:true}).isVisible());
  await customer.getByRole('button',{name:'สั่งซื้อ · ไปชำระเงิน',exact:true}).click();
  await customer.waitForURL('**/shop/orders/*');
  const largeRequest=await db.get('SELECT * FROM shop_orders WHERE phone=?','0860000043');
  assert.equal(largeRequest.quantity,21);assert.equal(largeRequest.goods_baht,6993);assert.equal(largeRequest.shipping_baht,0);
  // Queue counts reflect distinct orders, including slips on old active orders.
  await page.reload();
  const expectedReview=(await db.get("SELECT COUNT(*) n FROM shop_orders o WHERE status='quoted' AND EXISTS(SELECT 1 FROM shop_order_slips s WHERE s.order_id=o.id)")).n;
  assert.equal(Number(await page.getByTestId('shop-count-review').innerText()),expectedReview);
  await page.getByRole('button',{name:'รอตรวจสลิป',exact:true}).click();
  assert.equal(await page.locator('section[id^="order-"]').count(),expectedReview);
  console.log('PASS: draft reload/legacy review link, sending/uncertain locks, immutable retry without duplicate orders, private-page analytics isolation, recent order link, bulk submission and slip-review queue counts.');
  for(let i=0;i<205;i++) await db.run("INSERT INTO shop_orders(token,request_key,fingerprint,quantity,product_name,unit_price,goods_baht,address_json,phone,status) VALUES(?,?,?,1,'ทดสอบประวัติ',250,250,?,'0800000000','cancelled')",randomBytes(24).toString('hex'),randomBytes(24).toString('hex'),'test',JSON.stringify(address));
  await page.reload();
  await page.getByRole('button',{name:'รอตรวจสลิป',exact:true}).click();
  assert.equal(Number(await page.getByTestId('shop-count-review').innerText()),expectedReview);
  assert.equal(await page.locator('section[id^="order-"]').count(),expectedReview);
  const ui=await browser.newPage({viewport:{width:390,height:844}});
  await ui.goto(base+'/');
  await ui.getByRole('button',{name:'เพิ่มเติม',exact:true}).focus();
  await ui.keyboard.press('Tab');
  assert.equal(await ui.evaluate(()=>!!document.activeElement.closest('#restaurant-mobile-menu')),false);
  await ui.getByRole('button',{name:'เพิ่มเติม',exact:true}).click();
  assert.equal(await ui.getByRole('button',{name:'เพิ่มเติม · ปิดเมนู',exact:true}).getAttribute('aria-expanded'),'true');
  await ui.keyboard.press('Escape');
  assert.equal(await ui.getByRole('button',{name:'เพิ่มเติม',exact:true}).getAttribute('aria-expanded'),'false');
  const layout=[];
  for(const [width,height] of [[320,740],[390,844],[768,1024],[1440,1000]]) {
    await ui.setViewportSize({width,height}); await ui.goto(base+'/shop');
    await ui.getByRole('button',{name:'สั่งซื้อ · ไปชำระเงิน',exact:true}).waitFor();
    assert(await ui.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    layout.push(await ui.evaluate(()=>({width:innerWidth,height:document.documentElement.scrollHeight,quantity:document.querySelector('#shop-quantity').getBoundingClientRect().top,address:document.querySelector('#shop-name').getBoundingClientRect().top})));
    await ui.screenshot({path:path.join(directory,`shop-default-${width}.png`),fullPage:width===390});
  }
  await ui.evaluate(()=>sessionStorage.setItem('lablae-shop-draft-v1',JSON.stringify({quantityText:'9',address:{name:'expired'},expiresAt:Date.now()-1,pending:null})));
  await ui.reload();
  assert.equal(await ui.locator('#shop-name').inputValue(),'');
  assert.equal(await ui.locator('#shop-quantity').inputValue(),'3');
  await ui.addInitScript(()=>Object.defineProperty(window,'sessionStorage',{get(){throw new Error('Storage blocked');}}));
  await ui.reload();
  await fillShippingAddress(ui,{...address,phone:'0860000044'});
  await ui.getByRole('button',{name:'สั่งซื้อ · ไปชำระเงิน',exact:true}).click();
  await ui.waitForURL('**/shop/orders/*');
  const storageDisabledOrder=await db.get('SELECT * FROM shop_orders WHERE phone=?','0860000044');
  assert.equal(storageDisabledOrder.quantity,3);assert.equal(storageDisabledOrder.goods_baht,999);assert.equal(storageDisabledOrder.shipping_baht,0);assert.equal(storageDisabledOrder.status,'quoted');
  console.log('PASS: active orders and slips older than 200 completed orders, keyboard menu/escape, 320–1440 px layouts, expired drafts and storage-disabled checkout.');
  console.log('Layout: '+JSON.stringify(layout));
  await ui.close();
  await db.close();
  console.log('PASS: closed production gate, validation, concurrent retries, server prices, authorization, stale edits, quote/payment/shipping workflow, private customer status, browser checkout, persistence, rate limiting and reservation isolation.');
}
main().catch(error=>{console.error(error);process.exitCode=1;}).finally(async()=>{if(browser)await browser.close();for(const child of children)child.kill('SIGTERM');});
