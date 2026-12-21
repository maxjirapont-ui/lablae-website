import test from 'node:test';
import assert from 'node:assert/strict';
import { campaignParameters, isPublicAnalyticsPath, isGoogleAnalyticsPath, websiteLinkAction, trackWebsiteAction } from '../src/lib/website-analytics.ts';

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
  for (const [href, expected] of [['/menu?category=food','menu_click'], ['/directions','directions_click'], ['/#booking','booking_click'], ['tel:0956283125','phone_click'], ['https://maps.app.goo.gl/8xsKvMFqaAMfE3K87','directions_click'], ['https://example.com/menu',null], ['/#about',null], ['javascript:void(0)',null]]) {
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
