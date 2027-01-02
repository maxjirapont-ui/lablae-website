import test from 'node:test';
import assert from 'node:assert/strict';
import { campaignParameters, pageCampaignFields, isPublicAnalyticsPath, isGoogleAnalyticsPath, websiteLinkAction, trackWebsiteAction } from '../src/lib/website-analytics.ts';

test('GA4 uses the site choice for every action even on shared paths, without sharing changes with Meta', () => {
  const events = [], meta = [];
  const previous = globalThis.window;
  try {
    globalThis.window = { location: new URL('https://www.lablae.net/menu?private=value#secret'),
      dispatchEvent: e => meta.push(e.detail), gtag: (...args) => events.push(args) };
    for (const language of ['en', 'zh', 'th']) {
      for (const action of ['language_change','menu_click','phone_click','directions_click','booking_click','booking_request_submitted']) {
        trackWebsiteAction(action, language);
        const [type, name, params] = events.at(-1);
        assert.equal(type, 'event');
        assert.equal(name, action);
        assert.equal(params.content_group, language);
        assert.equal(params.site_language, language);
        assert.equal(params.page_location, 'https://www.lablae.net/menu');
      }
    }
    assert.equal(events.length,18);
    assert.equal(meta.length,15);
    assert.ok(!meta.includes('language_change'));
    assert.equal(isPublicAnalyticsPath('/travel'),false);
    assert.equal(isGoogleAnalyticsPath('/travel'),true);
    globalThis.window.location = new URL('https://www.lablae.net/travel');
    trackWebsiteAction('directions_click','en');
    assert.equal(meta.length,15);
    assert.equal(events.length,19);
    for (const path of ['/admin','/shop/orders/private','/booking/ABC123']) {
      globalThis.window.location = new URL(path,'https://www.lablae.net');
      trackWebsiteAction('language_change','zh');
    }
    assert.equal(events.length,19);
  } finally {
    if (previous === undefined) delete globalThis.window;
    else globalThis.window = previous;
  }
});

test('only public restaurant pages can be measured', () => {
  for (const path of ['/', '/shop', '/menu', '/directions', '/blog/chapter-22-khao-phan-phak', '/visit', '/visit/khantoke-for-two']) assert.equal(isPublicAnalyticsPath(path), true);
  for (const path of ['/admin', '/admin/bookings', '/booking/ABC123', '/shop/orders/'+'a'.repeat(48), '/api/bookings', '/blog/name@example.com']) assert.equal(isPublicAnalyticsPath(path), false);
});

test('campaign attribution drops unknown labels and personal query values', () => {
  assert.deepEqual(campaignParameters('?utm_source=google&utm_medium=organic&utm_campaign=business_profile&utm_content=menu&phone=0950000000&email=customer@example.com'), {
    utm_source: 'google', utm_medium: 'organic', utm_campaign: 'business_profile', utm_content: 'menu',
  });
  assert.deepEqual(campaignParameters('?utm_source=customer@example.com&booking=secret'), {});
});

test('links measure intent without confusing external pages or unrelated hashes', () => {
  const origin = 'https://www.lablae.net';
  assert.equal(websiteLinkAction('/en#booking', origin), 'booking_click');
  assert.equal(websiteLinkAction('/zh#booking', origin), 'booking_click');
  assert.equal(websiteLinkAction('https://maps.app.goo.gl/PcogZoYFxaPPAV2J8?g_st=ic', origin), 'directions_click');
  assert.equal(websiteLinkAction('https://maps.app.goo.gl/HQpRWVM8qFobGHxL6?g_st=ic', origin), null);
  for (const [href, expected] of [['/menu?category=food','menu_click'], ['/directions','directions_page_click'], ['/#booking','booking_click'], ['tel:0956283125','phone_click'], ['https://maps.app.goo.gl/8xsKvMFqaAMfE3K87','directions_click'], ['https://example.com/menu',null], ['/#about',null], ['javascript:void(0)',null]]) {
    assert.equal(websiteLinkAction(href, origin), expected);
  }
});

test('events exclude private routes, test hosts, queries and booking details', () => {
  const calls = [];
  const previous = globalThis.window;
  try {
    globalThis.window = {location: new URL('https://www.lablae.net/?phone=0950000000#private'), dispatchEvent: () => true, gtag: (...args) => calls.push(args)};
    trackWebsiteAction('booking_request_submitted', 'th');
    assert.equal(calls.length, 1);
    assert.equal(calls[0][2].page_location, 'https://www.lablae.net/');
    assert.equal(JSON.stringify(calls).includes('0950000000'), false);
    globalThis.window.location = new URL('https://www.lablae.net/admin');
    trackWebsiteAction('phone_click', 'th');
    globalThis.window.location = new URL('http://localhost:3005/menu');
    trackWebsiteAction('menu_click', 'th');
    assert.equal(calls.length, 1);
  } finally {
    if (previous === undefined) delete globalThis.window;
    else globalThis.window = previous;
  }
});

test('shop events use only public names and a clean public URL', () => {
  const calls=[]; const previous=globalThis.window;
  try {
    globalThis.window={location:new URL('https://www.lablae.net/shop?phone=0812345678#review'),dispatchEvent: () => true, gtag:(...args)=>calls.push(args)};
    for(const name of ['shop_begin_checkout','shop_review_order','shop_order_created']) trackWebsiteAction(name, 'th');
    assert.equal(calls.length,3);
    assert(calls.every(call=>call[2].page_location==='https://www.lablae.net/shop'));
    assert(!JSON.stringify(calls).includes('0812345678'));
    globalThis.window.location=new URL('https://www.lablae.net/shop/orders/'+'a'.repeat(48));
    trackWebsiteAction('shop_order_created', 'th');
    assert.equal(calls.length,3);
  } finally { if(previous===undefined) delete globalThis.window; else globalThis.window=previous; }
});

test('booking steps are GA4 only and contain no contact details or chosen values', () => {
  const previous = globalThis.window;
  const events = [], meta = [];
  try {
    globalThis.window = {
      location: new URL('https://www.lablae.net/zh?phone=0800000000#booking'),
      gtag: (...args) => events.push(args),
      dispatchEvent: event => meta.push(event.detail),
    };
    const steps = ['booking_form_view', 'booking_form_start', 'booking_time_selected',
      'booking_contact_start', 'booking_no_slots', 'booking_availability_error',
      'booking_validation_error', 'booking_submit_attempt', 'booking_submit_error'];
    for (const step of steps) trackWebsiteAction(step, 'zh');
    assert.deepEqual(events.map(e => e[1]), steps);
    for (const [, , fields] of events) {
      assert.deepEqual(fields, {send_to: 'G-8ZCYCYC7JY', content_group: 'zh',
        site_language: 'zh', page_location: 'https://www.lablae.net/zh'});
    }
    assert.deepEqual(meta, []);
    globalThis.window.location = new URL('https://www.lablae.net/booking/123456');
    trackWebsiteAction('booking_submit_error', 'th');
    assert.equal(events.length, steps.length);
  } finally {
    if (previous === undefined) delete globalThis.window;
    else globalThis.window = previous;
  }
});

const paidTags = {
  utm_source: 'facebook', utm_medium: 'paid_social',
  utm_campaign: '120248966220012345', utm_content: '120248966220012349',
};

test('campaign and ad IDs retain all digits only on paid Meta links', () => {
  for (const source of ['facebook', 'instagram', 'meta']) {
    const tags = { ...paidTags, utm_source: source };
    const query = new URLSearchParams({ ...tags, fbclid: 'hidden-click-id', utm_term: '0800000000', utm_id: 'unknown' });
    assert.deepEqual(campaignParameters(query.toString()), tags);
  }
  for (const text of ['0812345678', '66812345678', '1234567890123', '1202489662200123490',
    '012345678901234567', '12024896622001234a', '{{ad.id}}', '0800000000@foo.com']) {
    const query = new URLSearchParams({ ...paidTags, utm_campaign: text, utm_content: text });
    assert.deepEqual(campaignParameters(query.toString()), { utm_source: 'facebook', utm_medium: 'paid_social' });
  }
  for (const overrides of [{utm_source: 'tiktok'}, {utm_medium: 'organic_social'}, {utm_source: ''}, {utm_medium: ''}]) {
    const query = new URLSearchParams({ ...paidTags, ...overrides });
    assert(!campaignParameters(query.toString()).utm_campaign);
    assert(!campaignParameters(query.toString()).utm_content);
  }
  for (const key of Object.keys(paidTags)) {
    const query = new URLSearchParams(paidTags);
    query.append(key, 'unknown');
    assert.deepEqual(campaignParameters(query.toString()), {});
  }
});

test('tags for social profiles, event guests, queue, tables, and LINE remain distinct', () => {
  for (const [utm_source, utm_medium, utm_campaign, utm_content] of [
    ...['tiktok', 'facebook', 'instagram', 'line'].map(source => [source, 'organic_social', 'restaurant_visit', 'profile']),
    ['line', 'organic_social', 'restaurant_visit', 'queue_chat'],
    ['shop_queue', 'qr', 'restaurant_visit', 'menu'],
    ['shop_table', 'qr', 'restaurant_visit', 'menu'],
    ['event', 'qr', 'khantoke_sri_phanommat', 'guest_home'],
  ]) {
    const tags = { utm_source, utm_medium, utm_campaign, utm_content };
    const query = new URLSearchParams({ ...tags, booking: 'code', ttclid: 'hidden', table: 'number' });
    assert.deepEqual(campaignParameters(query.toString()), tags);
  }
  assert.deepEqual(campaignParameters('?utm_source=shop_queue&utm_medium=qr&utm_campaign=menu'), {
    utm_source: 'shop_queue', utm_medium: 'qr', utm_campaign: 'menu',
  });
  assert.deepEqual(campaignParameters('?utm_source=event&utm_medium=qr&utm_campaign=event_family_name&utm_content=guest_123'), {
    utm_source: 'event', utm_medium: 'qr',
  });
});

test('landing tags follow home, menu, language change and booking in the same tab without tagging internal URLs', () => {
  const previous = globalThis.window;
  const events = [];
  const now = Date.now;
  let time = now();
  try {
    Date.now = () => time;
    const query = new URLSearchParams(paidTags).toString();
    const url = new URL('https://www.lablae.net/?' + query + '&phone=0812345678&fbclid=hidden#secret');
    globalThis.window = { location: url, dispatchEvent: () => true, gtag: (...args) => events.push(args) };
    const expected = {
      campaign_source: 'facebook', campaign_medium: 'paid_social', campaign_name: paidTags.utm_campaign,
      campaign_id: paidTags.utm_campaign, campaign_content: paidTags.utm_content,
    };
    assert.deepEqual(pageCampaignFields(url.search, true), { query, fields: expected });
    trackWebsiteAction('menu_click', 'th');
    globalThis.window.location = new URL('/menu?category=secret', url);
    assert.deepEqual(pageCampaignFields('?category=secret', false), { query: '', fields: expected });
    trackWebsiteAction('language_change', 'zh');
    trackWebsiteAction('booking_click', 'zh');
    globalThis.window.location = new URL('/zh#booking', url);
    assert.deepEqual(pageCampaignFields('', false), { query: '', fields: expected });
    trackWebsiteAction('booking_request_submitted', 'zh');
    assert.equal(events.length, 4);
    for (const [, , fields] of events) {
      for (const [key, value] of Object.entries(expected)) assert.equal(fields[key], value);
      assert(!fields.page_location.includes('?'));
    }
    assert.doesNotMatch(JSON.stringify(events), /0812345678|hidden|secret/);
    time += 30 * 60 * 1000;
    trackWebsiteAction('phone_click', 'zh');
    assert(!events.at(-1)[2].campaign_source);
    pageCampaignFields(query, true);
    const next = pageCampaignFields('?utm_source=shop_table&utm_medium=qr&utm_campaign=menu', false);
    assert.deepEqual(next.fields, { campaign_source: 'shop_table', campaign_medium: 'qr', campaign_name: 'menu' });
    assert.deepEqual(pageCampaignFields('', true).fields, {});
  } finally {
    Date.now = now;
    if (previous === undefined) delete globalThis.window;
    else globalThis.window = previous;
  }
});

test('GA4 separates the internal directions page from the real restaurant pin and does not count reviews', () => {
  const origin = 'https://www.lablae.net';
  const ignored = [
    'https://www.google.com/maps/place//data=!4m4!3m3!1s0x30df2e54274d8879:0x8a39c25532d25159!9m1!1b1',
    'https://maps.app.goo.gl/HQpRWVM8qFobGHxL6',
    'https://www.google.com/maps/dir/?destination=17.729332,99.977984',
    'https://maps.google.com/?q=unrelated',
    'https://www.google.com/maps?cid=9960205722087215449&output=embed',
    'https://maps.app.goo.gl.evil.example/8xsKvMFqaAMfE3K87',
  ];
  for (const link of ignored) assert.equal(websiteLinkAction(link, origin), null, link);
  for (const link of [
    'https://www.google.com/maps/dir/?api=1&destination=17.658693%2C100.040908',
    'https://maps.google.com/?q=17.6586925,100.0409076',
    'https://www.google.com/maps?cid=9960205722087215449',
  ]) assert.equal(websiteLinkAction(link, origin), 'directions_click', link);
  const previous = globalThis.window;
  const events = [], meta = [];
  try {
    globalThis.window = { location: new URL(origin), dispatchEvent: e => meta.push(e.detail), gtag: (...args) => events.push(args) };
    trackWebsiteAction(websiteLinkAction('/directions?ignored=true', origin), 'th');
    trackWebsiteAction(websiteLinkAction('https://maps.app.goo.gl/8xsKvMFqaAMfE3K87', origin), 'th', 'no-slots');
    trackWebsiteAction('phone_click', 'th', 'paused');
    trackWebsiteAction('phone_click', 'th', 'error');
    trackWebsiteAction('phone_click', 'th', '0812345678');
    trackWebsiteAction('menu_click', 'th', 'paused');
    assert.deepEqual(events.map(e => e[1]), ['directions_page_click', 'directions_click', 'phone_click', 'phone_click', 'phone_click', 'menu_click']);
    assert.deepEqual(meta, ['directions_click', 'phone_click', 'phone_click', 'phone_click', 'menu_click']);
    assert.deepEqual(events.map(e => e[2].booking_fallback), [undefined, 'no-slots', 'paused', 'error', undefined, undefined]);
    assert.doesNotMatch(JSON.stringify(events), /0812345678|ignored|goo.gl/);
  } finally {
    if (previous === undefined) delete globalThis.window;
    else globalThis.window = previous;
  }
});
