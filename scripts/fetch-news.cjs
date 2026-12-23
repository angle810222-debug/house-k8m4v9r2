// Fetches Google News TW RSS (8 categories) + default Yahoo Finance quotes
// into static JSON files served directly by GitHub Pages (zero CORS proxy needed).
'use strict';

const fs = require('fs');
const path = require('path');

const NEWS_FEEDS = {
  daily: [
    { label: '焦點', url: 'https://news.google.com/rss?hl=zh-TW&gl=TW&ceid=TW:zh-Hant' },
    { label: '科技', url: 'https://news.google.com/rss/headlines/section/topic/TECHNOLOGY?hl=zh-TW&gl=TW&ceid=TW:zh-Hant' },
    { label: '國際', url: 'https://news.google.com/rss/headlines/section/topic/WORLD?hl=zh-TW&gl=TW&ceid=TW:zh-Hant' },
    { label: '生活', url: 'https://news.google.com/rss/search?q=%E5%8F%B0%E7%81%A3+%E7%94%9F%E6%B4%BB&hl=zh-TW&gl=TW&ceid=TW:zh-Hant' }
  ],
  finance: [
    { label: '財經', url: 'https://news.google.com/rss/headlines/section/topic/BUSINESS?hl=zh-TW&gl=TW&ceid=TW:zh-Hant' },
    { label: '台股', url: 'https://news.google.com/rss/search?q=%E5%8F%B0%E8%82%A1+ETF&hl=zh-TW&gl=TW&ceid=TW:zh-Hant' },
    { label: '美股', url: 'https://news.google.com/rss/search?q=%E7%BE%8E%E8%82%A1+%E8%81%AF%E6%BA%96%E6%9C%83&hl=zh-TW&gl=TW&ceid=TW:zh-Hant' },
    { label: '加密', url: 'https://news.google.com/rss/search?q=%E6%AF%94%E7%89%B9%E5%B9%A3+%E5%8A%A0%E5%AF%86%E8%B2%A8%E5%B9%A3&hl=zh-TW&gl=TW&ceid=TW:zh-Hant' }
  ]
};

const DEFAULT_SYMBOLS = ['AAPL', 'MSFT', 'NVDA', 'TSM', 'SPY', 'QQQ', '2330.TW', '0050.TW', '006208.TW'];

function decodeXml(s) {
  return String(s || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .trim();
}

function splitHeadline(raw) {
  const idx = raw.lastIndexOf(' - ');
  return idx > 8 ? { title: raw.slice(0, idx).trim(), src: raw.slice(idx + 3).trim() } : { title: raw.trim(), src: '' };
}

function parseRssXml(xml) {
  const items = [];
  const re = /<item>([\s\S]*?)<\/item>/g;
  let m;
  while ((m = re.exec(xml)) && items.length < 12) {
    const block = m[1];
    const get = (tag) => {
      const tm = block.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i'));
      return tm ? decodeXml(tm[1]) : '';
    };
    const rawTitle = get('title');
    if (!rawTitle) continue;
    const sp = splitHeadline(rawTitle);
    const src = get('source') || sp.src || '新聞來源';
    const link = get('link');
    if (!/^https?:\/\//i.test(link)) continue;
    const ts = Date.parse(get('pubDate'));
    items.push({
      title: sp.title,
      src,
      link,
      ts: Number.isFinite(ts) ? ts : Date.now()
    });
  }
  return items;
}

async function fetchText(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; AnimeRoomBot/1.0)' },
    signal: AbortSignal.timeout(12000)
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
  return res.text();
}

async function fetchNews() {
  const feeds = { daily: [], finance: [] };
  for (const kind of Object.keys(NEWS_FEEDS)) {
    for (const tab of NEWS_FEEDS[kind]) {
      try {
        const xml = await fetchText(tab.url);
        const items = parseRssXml(xml);
        console.log(`[news] ${kind}/${tab.label}: ${items.length} items`);
        feeds[kind].push({ label: tab.label, items });
      } catch (err) {
        console.warn(`[news] WARN ${kind}/${tab.label}: ${err.message}`);
        feeds[kind].push({ label: tab.label, items: [] });
      }
    }
  }
  return { updatedAt: Date.now(), feeds };
}

async function fetchQuotes() {
  const quotes = {};
  for (const sym of DEFAULT_SYMBOLS) {
    try {
      const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?interval=1d&range=5d`;
      const j = JSON.parse(await fetchText(url));
      const res = j?.chart?.result?.[0];
      const m = res?.meta;
      const closes = (res?.indicators?.quote?.[0]?.close || []).filter(Number.isFinite);
      const price = m?.regularMarketPrice;
      if (!Number.isFinite(price)) continue;
      const prev = m.chartPreviousClose ?? m.previousClose ?? closes[closes.length - 2] ?? price;
      const pct = prev ? ((price - prev) / prev) * 100 : 0;
      quotes[sym] = {
        symbol: sym,
        name: m.shortName || m.longName || sym,
        price,
        prev,
        pct,
        currency: m.currency || 'USD',
        closes
      };
      console.log(`[quote] ${sym}: ${price} (${pct.toFixed(2)}%)`);
    } catch (err) {
      console.warn(`[quote] WARN ${sym}: ${err.message}`);
    }
  }
  return { updatedAt: Date.now(), quotes };
}

async function main() {
  const outDir = process.argv[2] || path.join(process.cwd(), 'public', 'data');
  fs.mkdirSync(outDir, { recursive: true });

  const news = await fetchNews();
  const totalNews = [...news.feeds.daily, ...news.feeds.finance].reduce((s, f) => s + f.items.length, 0);
  if (totalNews > 0) {
    fs.writeFileSync(path.join(outDir, 'news.json'), JSON.stringify(news), 'utf8');
    console.log(`Wrote news.json (${totalNews} total items)`);
  } else {
    throw new Error('Failed to fetch any RSS items');
  }

  const quotes = await fetchQuotes();
  if (Object.keys(quotes.quotes).length > 0) {
    fs.writeFileSync(path.join(outDir, 'quotes.json'), JSON.stringify(quotes), 'utf8');
    console.log(`Wrote quotes.json (${Object.keys(quotes.quotes).length} symbols)`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
