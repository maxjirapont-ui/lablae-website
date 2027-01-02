/* eslint-disable @typescript-eslint/no-require-imports -- Isolated production HTTP checks. */
// Run after npm run build. Seed-only data, no orders, payments, or notifications.
const assert = require('node:assert/strict');
const {parse} = require('next/dist/compiled/node-html-parser');
const {spawn} = require('node:child_process');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');

async function check(enabled, port) {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'lablae-seo-'));
  await fs.copyFile(path.join(process.cwd(), 'database/seed.db'), path.join(directory, 'test.db'));
  const base = `http://127.0.0.1:${port}`;
  let log = '';
  const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', String(port)], {
    env: {...process.env, NODE_ENV: 'production', NODE_OPTIONS: '',
      DATABASE_PATH: path.join(directory, 'test.db'), UPLOAD_DIR: path.join(directory, 'uploads'),
      SHOP_ORDERS_ENABLED: enabled ? '1' : '0', WEBSITE_ANALYTICS_ENABLED: '0',
      LINE_CHANNEL_ACCESS_TOKEN: '', LINE_CHANNEL_SECRET: '', LINE_GROUP_ID: '',
      SHOP_LINE_CHANNEL_ACCESS_TOKEN: '', SHOP_LINE_CHANNEL_SECRET: '', SHOP_LINE_NOTIFICATIONS_ENABLED: '0'},
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  server.stdout.on('data', data => { log += data; });
  server.stderr.on('data', data => { log += data; });
  const request = url => fetch(base + url, {signal: AbortSignal.timeout(15000)});
  try {
    let ready = false;
    for (let i = 0; i < 80; i++) {
      if (server.exitCode !== null) throw new Error(log);
      try { ready = (await request('/robots.txt')).ok; } catch { /* Starting. */ }
      if (ready) break;
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    assert(ready, log);
    const homeResponse = await request('/');
    const home = await homeResponse.text();
    const root = parse(home);
    assert.match(root.querySelector("title").text, /^ร้านอาหารลับแล ขันโตก 2 คน /);
    const price = root.querySelector(".set-heading b").text;
    assert(root.querySelector("title").text.includes(price));
    assert(root.querySelector("meta[name=description]").getAttribute("content").includes(price));
    const menu = parse(await (await request('/menu?category=' + encodeURIComponent('ทั้งหมด'))).text());
    assert(menu.querySelector('main h1'));
    assert(menu.querySelector('.menu-section h2'));
    const dishes = menu.querySelectorAll('.menu-row');
    assert(dishes.length > 0 && dishes.every(dish => dish.querySelector('h3')));
    const homes = {th: "", en: "/en", "zh-Hans": "/zh", "x-default": ""};
    for (const [tag, path] of Object.entries(homes)) {
      if (tag === "x-default") continue;
      const page = path ? parse(await (await request(path)).text()) : root;
      assert.equal(page.querySelector("html").getAttribute("lang"), tag);
      assert.equal(page.querySelector('link[rel=canonical]').getAttribute('href'), 'https://www.lablae.net' + path);
      for (const [other, target] of Object.entries(homes)) {
        const alt = page.querySelector('link[hreflang="' + other + '"]');
        assert.equal(alt.getAttribute("href"), 'https://www.lablae.net' + target);
        if (other !== 'x-default') assert(page.querySelector('footer a[href="' + (target || '/') + '"]'));
      }
      assert(page.querySelector("#booking"));
      assert.match(page.querySelector('#contact').text, /659.*53130/);
      const reviews = page.querySelector('.guestbook a').getAttribute('href');
      assert.match(reviews, /0x30df2e54274d8879:0x8a39c25532d25159!9m1!1b1$/);
      assert.equal(page.querySelector('footer a[aria-label="Google Reviews"]').getAttribute('href'), reviews);
      assert.equal(page.querySelector('#contact a').getAttribute('href'), 'https://maps.app.goo.gl/8xsKvMFqaAMfE3K87');
      if (path) {
        assert.match(page.querySelector("h1").text, tag === 'en' ? /100-Year House/ : /百年木屋/);
        assert.match(page.querySelector("#set-title").text, tag === 'en' ? /khantoke/ : /套餐/);
        assert.match(page.querySelector("#booking").text, tag === 'en' ? /Visit date/ : /到店日期/);
        assert.match(page.querySelector("#contact").text, tag === 'en' ? /parking/ : /停车/);
        page.querySelectorAll('script,style,[translate=no]').forEach(node => node.remove());
        assert.doesNotMatch(page.querySelector('main').structuredText, /[ก-๛]/);
      }
    }
    assert(home.includes('id="local-restaurant-title"'));
    const directions = parse(await (await request('/directions')).text());
    const schema = JSON.parse(directions.querySelector('script[type="application/ld+json"]').text);
    assert.equal(schema.address.streetAddress, '659 ถ.ม่อนธาตุ ต.ศรีพนมมาศ');
    assert.deepEqual(schema.geo, {'@type': 'GeoCoordinates', latitude: 17.6586925, longitude: 100.0409076});
    assert.equal(schema.hasMap, 'https://maps.app.goo.gl/8xsKvMFqaAMfE3K87');
    const frame = directions.querySelector('main iframe');
    assert.equal(frame.getAttribute('loading'), 'lazy');
    assert.equal(new URL(frame.getAttribute('src')).searchParams.get('cid'), '9960205722087215449');
    assert.equal(directions.querySelector('meta[property="og:image"]').getAttribute('content'), 'https://www.lablae.net/images/visit/house.jpg');
    assert.match(directions.querySelector('main').text, /659.*53130/);
    assert(home.includes('อาหารล้านนาผสมสุโขทัย'));
    assert.equal((home.match(/<h1\b/g) || []).length, 1);
    const hero = home.match(/<figure class="cover-house">\s*(<img\b[^>]+>)/)?.[1];
    assert(hero?.includes('loading="eager"') && hero.includes('fetchPriority="high"'));
    const picks = parse(await (await request('/menu')).text());
    const leadDish = picks.querySelector('.menu-row img');
    assert.equal(leadDish.getAttribute('loading'), 'eager');
    assert.equal(leadDish.getAttribute('fetchpriority'), 'high');
    const fontPreloads = (homeResponse.headers.get('link') || '').split(',').filter(link => link.includes('as="font"'));
    assert.equal(fontPreloads.length, 5, 'Only the Thai display face and four Thai Sarabun weights should be preloaded');
    const logo = (home.match(/<img\b[^>]+>/g) || []).find(tag => tag.includes('alt="บ้าน 100 ปี ลำลำลับแล"') && tag.includes('aria-hidden="true"'));
    if (logo) assert(logo.includes('sizes="40px"') && logo.includes('width="40"'));
    const trackedHome = await (await request('/?utm_source=google')).text();
    assert(trackedHome.includes('<link rel="canonical" href="https://www.lablae.net"'));
    const blog = await (await request('/blog/chapter-22-khao-phan-phak')).text();
    const blogSchemas = [...blog.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].flatMap(match => {
      const value = JSON.parse(match[1]); return value['@graph'] || [value];
    });
    assert(blogSchemas.some(value => value['@type'] === 'Article'));
    assert(blogSchemas.some(value => value['@type'] === 'BreadcrumbList'));
    assert(blog.includes('ลำลำลับแล ร้านอาหารลับแล'));
    const optimized = await request('/_next/image?url=%2Fimages%2Fmenu%2Fkhantoke_100years.jpg&w=640&q=75');
    assert.equal(optimized.status, 200);
    assert(optimized.headers.get('content-type').startsWith('image/'));
    const optimizedBytes = (await optimized.arrayBuffer()).byteLength;
    assert(optimizedBytes < 200000, `Optimized image unexpectedly large: ${optimizedBytes}`);
    console.log(`PASS: local restaurant copy, canonical, article schema and image resizing (${optimizedBytes} bytes)`);
    const sitemapResponse = await request('/sitemap.xml');
    assert.equal(sitemapResponse.status, 200);
    const sitemap = await sitemapResponse.text();
    const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
    assert.equal(home.includes('href="/shop"'), enabled);
    assert.equal(urls.includes('https://www.lablae.net/shop'), enabled);
    assert.equal(new Set(urls).size, urls.length);
    assert(!urls.some(url => /\/admin|\/shop\/orders|\/booking\//.test(url)));
    assert(urls.includes('https://www.lablae.net/directions'));
    console.log(`PASS: ${enabled ? 'public' : 'closed'} shop sitemap follows runtime flag and contains only public canonical pages`);
    const response = await request('/shop');
    const html = await response.text();
    assert.equal(response.status, enabled ? 200 : 404);
    const directives = html.match(/<meta\b[^>]*name="(?:robots|googlebot)"[^>]*>/g) || [];
    assert(directives.length > 0);
    if (enabled) {
      assert(directives.every(tag => !tag.includes('noindex') && !tag.includes('nofollow')));
      assert(html.includes('<link rel="canonical" href="https://www.lablae.net/shop"'));
      const schemas = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map(match => JSON.parse(match[1]));
      const products = schemas.flatMap(schema => schema['@graph'] || []).filter(item => item['@type'] === 'Product');
      assert.deepEqual(products.map(product => product.offers.price), [339, 999]);
      assert(products.every(product => product.offers.url === 'https://www.lablae.net/shop'));
      console.log('PASS: public product is indexable, self-canonical, and keeps both verified prices');
    } else {
      assert(directives.some(tag => tag.includes('noindex')));
      console.log('PASS: closed shop stays unavailable and noindex');
    }
  } finally {
    const stopped = new Promise(resolve => server.once('exit', resolve));
    server.kill('SIGTERM');
    await stopped;
    await fs.rm(directory, {recursive: true, force: true});
  }
}

(async () => { await check(true, 3051); await check(false, 3052); })().catch(error => { console.error(error); process.exitCode = 1; });
