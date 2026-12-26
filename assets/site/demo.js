(function () {
  'use strict';

  var PREFIX = window.__DEMO_PREFIX || './';
  var LS_CART = 'skinrosy_demo_cart';
  var catalogCache = null;

  function readCart() {
    try {
      var v = JSON.parse(localStorage.getItem(LS_CART) || '[]');
      return Array.isArray(v) ? v : [];
    } catch (e) {
      return [];
    }
  }

  function writeCart(items) {
    try { localStorage.setItem(LS_CART, JSON.stringify(items)); } catch (e) {}
  }

  function money(n) {
    return '\u09f3\u00a0' + Math.round(Number(n || 0)).toLocaleString('en-US');
  }

  function cartSummary(items) {
    var count = 0, subtotal = 0, lines = {};
    items.forEach(function (it) {
      var q = Number(it.qty || 1);
      var p = Number(it.price || 0);
      count += q;
      subtotal += q * p;
      lines[it.key] = {
        key: it.key,
        id: it.id,
        qty: q,
        price: p,
        total: money(q * p)
      };
    });
    return { count: count, subtotal: subtotal, total: money(subtotal), lines: lines };
  }

  function hydrateEE() {
    if (!window.EE) return;
    var sum = cartSummary(readCart());
    window.EE.cartCount = sum.count;
    window.EE.cartTotal = sum.total;
  }

  function loadCatalog() {
    if (catalogCache) return Promise.resolve(catalogCache);
    return origFetch(PREFIX + 'assets/site/demo-catalog.json')
      .then(function (r) { return r.json(); })
      .then(function (d) { catalogCache = Array.isArray(d) ? d : []; return catalogCache; })
      .catch(function () { return []; });
  }

  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function buildDrawerHtml(items) {
    if (!items.length) {
      return '<div style="padding:36px 20px;text-align:center;color:#666">' +
        '<p style="margin:0 0 12px;font-weight:600;color:#111">Your cart is empty</p>' +
        '<p style="margin:0 0 18px;font-size:14px">Add products from the shop to preview the static demo cart.</p>' +
        '<a href="' + PREFIX + 'shop/index.html" class="btn btn-primary" style="display:inline-block;padding:10px 20px;border-radius:999px;background:#111;color:#fff;text-decoration:none">Browse Shop</a>' +
        '</div>';
    }
    var sum = cartSummary(items);
    var rows = items.map(function (it) {
      var img = it.image ? (PREFIX + it.image.replace(/^\/+/, '')) : '';
      return '<div class="cd-item" data-line="' + esc(it.key) + '" data-qty="' + it.qty + '" style="display:flex;gap:12px;padding:12px 0;border-bottom:1px solid #eee;align-items:center">' +
        (img ? '<img src="' + esc(img) + '" alt="" style="width:56px;height:56px;object-fit:cover;border-radius:8px;background:#f7f7f7;flex-shrink:0">' : '') +
        '<div style="flex:1;min-width:0">' +
          '<a href="' + PREFIX + 'product/' + esc(it.slug) + '/index.html" style="display:block;font-weight:600;font-size:14px;color:#111;text-decoration:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(it.name) + '</a>' +
          (it.variant ? '<div style="font-size:12px;color:#777">' + esc(it.variant) + '</div>' : '') +
          '<div style="font-size:13px;color:#444;margin-top:2px">' + money(it.price) + '</div>' +
          '<div style="display:flex;align-items:center;gap:6px;margin-top:6px">' +
            '<button type="button" data-step="-1" style="width:24px;height:24px;border:1px solid #ddd;border-radius:6px;background:#fff;cursor:pointer">-</button>' +
            '<input type="number" data-drawer-qty value="' + it.qty + '" min="0" max="20" style="width:38px;text-align:center;border:1px solid #ddd;border-radius:6px;height:24px;font-size:13px">' +
            '<button type="button" data-step="1" style="width:24px;height:24px;border:1px solid #ddd;border-radius:6px;background:#fff;cursor:pointer">+</button>' +
            '<button type="button" data-remove="' + esc(it.key) + '" style="margin-left:auto;border:none;background:none;color:#999;font-size:12px;cursor:pointer">Remove</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    }).join('');
    return '<div style="padding:0 16px">' + rows +
      '<div style="padding:16px 0;display:flex;justify-content:space-between;font-weight:700;font-size:15px">' +
        '<span>Subtotal</span><span>' + sum.total + '</span>' +
      '</div>' +
      '<div style="font-size:12px;color:#666;background:#f8f8f8;padding:10px 12px;border-radius:8px;margin-bottom:12px">' +
        'Static GitHub Demo: Cart is saved in your browser (localStorage).' +
      '</div>' +
      '<a href="' + PREFIX + 'cart/index.html" style="display:block;text-align:center;padding:12px;border-radius:999px;background:#111;color:#fff;text-decoration:none;font-weight:600">View Cart</a>' +
    '</div>';
  }

  function jsonResponse(obj, status) {
    return Promise.resolve(new Response(JSON.stringify(obj), {
      status: status || 200,
      headers: { 'Content-Type': 'application/json' }
    }));
  }

  function parseBody(opts) {
    if (!opts || !opts.body) return {};
    if (typeof opts.body === 'string') {
      try { return JSON.parse(opts.body); } catch (e) { return {}; }
    }
    if (opts.body instanceof FormData) {
      var o = {};
      opts.body.forEach(function (v, k) { o[k] = v; });
      return o;
    }
    return opts.body;
  }

  hydrateEE();

  document.addEventListener('DOMContentLoaded', function () {
    // Render localStorage cart on /cart/index.html if items exist
    if (window.location.pathname.indexOf('/cart') !== -1) {
      var wrap = document.querySelector('#main .wrap');
      var empty = wrap && wrap.querySelector('.empty-state');
      var items = readCart();
      if (wrap && empty && items.length) {
        var sum = cartSummary(items);
        var rows = items.map(function (it) {
          var img = it.image ? (PREFIX + it.image.replace(/^\/+/, '')) : '';
          return '<div style="display:flex;gap:14px;align-items:center;padding:14px 0;border-bottom:1px solid #eee">' +
            (img ? '<img src="' + esc(img) + '" alt="" style="width:64px;height:64px;object-fit:cover;border-radius:8px">' : '') +
            '<div style="flex:1">' +
              '<a href="' + PREFIX + 'product/' + esc(it.slug) + '/index.html" style="font-weight:600;color:#111;text-decoration:none">' + esc(it.name) + '</a>' +
              '<div style="font-size:13px;color:#666;margin-top:4px">' + money(it.price) + ' × ' + it.qty + '</div>' +
            '</div>' +
            '<div style="font-weight:700">' + money(it.price * it.qty) + '</div>' +
          '</div>';
        }).join('');
        empty.outerHTML = '<div style="background:#fff;border:1px solid #eee;border-radius:14px;padding:20px;margin-top:16px">' +
          rows +
          '<div style="display:flex;justify-content:space-between;align-items:center;padding-top:16px;font-size:18px;font-weight:700">' +
            '<span>Subtotal</span><span>' + sum.total + '</span>' +
          '</div>' +
          '<div style="margin-top:16px;display:flex;gap:12px;flex-wrap:wrap">' +
            '<a href="' + PREFIX + 'checkout/index.html" style="padding:12px 24px;border-radius:999px;background:#111;color:#fff;text-decoration:none;font-weight:600">Proceed to Checkout</a>' +
            '<a href="' + PREFIX + 'shop/index.html" style="padding:12px 20px;border-radius:999px;border:1px solid #ddd;color:#111;text-decoration:none;font-weight:600">Continue Shopping</a>' +
          '</div>' +
        '</div>';
      }
    }
    // Render cart summary on /checkout/index.html
    var co = document.getElementById('demo-checkout-summary');
    if (co) {
      var cItems = readCart();
      if (cItems.length) {
        var cSum = cartSummary(cItems);
        co.innerHTML = '<div style="padding:12px;background:#fafafa;border-radius:10px;border:1px solid #eee">' +
          '<strong>' + cSum.count + ' item(s)</strong> — Total: <strong>' + cSum.total + '</strong>' +
        '</div>';
      }
    }

    // Filter /shop/index.html when ?q= is present
    if (window.location.pathname.indexOf('/shop') !== -1) {
      var params = new URLSearchParams(window.location.search);
      var sq = (params.get('q') || '').trim().toLowerCase();
      if (sq) {
        var grid = document.querySelector('[data-shop-grid], .pgrid, .shop-grid');
        if (grid) {
          loadCatalog().then(function (cat) {
            var hits = cat.filter(function (p) {
              return (p.name || '').toLowerCase().indexOf(sq) !== -1 || (p.short || '').toLowerCase().indexOf(sq) !== -1;
            });
            grid.innerHTML = hits.length
              ? hits.map(function (p) {
                  var img = p.image ? (PREFIX + p.image.replace(/^\/+/, '')) : '';
                  return '<article class="pcard" style="border:1px solid #eee;border-radius:12px;overflow:hidden;background:#fff">' +
                    '<a href="' + PREFIX + 'product/' + esc(p.slug) + '/index.html" style="display:block;text-decoration:none;color:#111">' +
                      (img ? '<img src="' + esc(img) + '" alt="" style="width:100%;aspect-ratio:1/1;object-fit:cover">' : '') +
                      '<div style="padding:12px"><div style="font-size:14px;font-weight:600">' + esc(p.name) + '</div>' +
                      '<div style="font-size:13px;color:#444;margin-top:4px">' + money(p.price) + '</div></div>' +
                    '</a></article>';
                }).join('')
              : '<div style="padding:24px;text-align:center;color:#666">No products found for "' + esc(sq) + '"</div>';
          });
        }
      }
    }
  });

  var origFetch = window.fetch.bind(window);
  window.fetch = function (input, opts) {
    var url = typeof input === 'string' ? input : (input && input.url) || '';

    if (url.indexOf('/cart/drawer') !== -1) {
      var items = readCart();
      var sum = cartSummary(items);
      return jsonResponse({ count: sum.count, total: sum.total, lines: sum.lines, html: buildDrawerHtml(items) });
    }

    if (url.indexOf('/cart/add') !== -1) {
      var data = parseBody(opts);
      return loadCatalog().then(function (cat) {
        var pid = Number(data.product_id || data.id);
        var prod = cat.find(function (p) { return Number(p.id) === pid; }) || {};
        var variant = data.variant || '';
        var key = pid + (variant ? ':' + variant : '');
        var items = readCart();
        var existing = items.find(function (it) { return it.key === key; });
        var qty = Math.max(1, Number(data.qty || 1));
        if (existing) {
          existing.qty = Math.min(20, Number(existing.qty) + qty);
        } else {
          items.push({
            key: key,
            id: pid,
            name: prod.name || 'Skincare Product #' + pid,
            slug: prod.slug || '',
            price: Number(prod.price || 0),
            image: prod.image || '',
            variant: variant,
            qty: Math.min(20, qty)
          });
        }
        writeCart(items);
        var sum = cartSummary(items);
        return jsonResponse({
          count: sum.count,
          total: sum.total,
          lines: sum.lines,
          message: 'Added to your cart (Demo).'
        });
      });
    }

    if (url.indexOf('/cart/update') !== -1) {
      var udata = parseBody(opts);
      var items = readCart();
      var q = Math.max(0, Math.min(20, Number(udata.qty || 0)));
      if (q === 0) {
        items = items.filter(function (it) { return it.key !== udata.key; });
      } else {
        items.forEach(function (it) { if (it.key === udata.key) it.qty = q; });
      }
      writeCart(items);
      var sum = cartSummary(items);
      return jsonResponse({ count: sum.count, total: sum.total, lines: sum.lines });
    }

    if (url.indexOf('/cart/remove') !== -1) {
      var rdata = parseBody(opts);
      var items = readCart().filter(function (it) { return it.key !== rdata.key; });
      writeCart(items);
      var sum = cartSummary(items);
      return jsonResponse({ count: sum.count, total: sum.total, lines: sum.lines });
    }

    if (url.indexOf('/reels/') !== -1 && url.indexOf('/quick') !== -1) {
      var trigger = document.querySelector('[data-quick="' + url.replace(/^.*?(?=\.?\/?reels\/)/, '') + '"]') ||
                    document.querySelector('[data-quick$="' + url.slice(url.indexOf('/reels/')) + '"]');
      var card = trigger ? trigger.closest('.hreel, article, .reel-card') : null;
      var vidEl = card ? card.querySelector('video') : null;
      var vidSrc = vidEl ? (vidEl.getAttribute('src') || (vidEl.querySelector('source') && vidEl.querySelector('source').getAttribute('src')) || '') : '';
      var linkEl = card ? card.querySelector('a[href*="/product/"]') : null;
      var href = linkEl ? linkEl.getAttribute('href') : (PREFIX + 'shop/index.html');
      var slugMatch = href.match(/\/product\/([^/?#]+)/);
      var slug = slugMatch ? slugMatch[1] : '';
      return loadCatalog().then(function (cat) {
        var prod = cat.find(function (p) { return p.slug === slug; }) || {};
        var name = prod.name || (card && card.querySelector('.hreel-name') && card.querySelector('.hreel-name').textContent.trim()) || 'Skincare Product';
        var img = prod.image ? (PREFIX + prod.image.replace(/^\/+/, '')) : '';
        var pid = prod.id || 1;
        var mediaHtml = vidSrc
          ? '<video src="' + esc(vidSrc) + '" controls autoplay muted loop playsinline style="width:100%;max-height:420px;border-radius:12px;background:#000;object-fit:cover"></video>'
          : (img ? '<img src="' + esc(img) + '" alt="" style="width:100%;max-height:380px;object-fit:cover;border-radius:12px">' : '');
        var html = '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:20px;align-items:center;padding:8px">' +
          '<div>' + mediaHtml + '</div>' +
          '<div>' +
            '<div style="font-size:12px;text-transform:uppercase;letter-spacing:.08em;color:#777;margin-bottom:6px">Featured Reel</div>' +
            '<h3 style="margin:0 0 8px;font-size:20px;line-height:1.3;color:#111">' + esc(name) + '</h3>' +
            (prod.price ? '<div style="font-size:18px;font-weight:700;color:#111;margin-bottom:12px">' + money(prod.price) + (prod.old_price ? ' <del style="font-size:14px;color:#999;font-weight:400">' + money(prod.old_price) + '</del>' : '') + '</div>' : '') +
            (prod.short ? '<p style="font-size:14px;line-height:1.5;color:#555;margin:0 0 16px">' + esc(prod.short) + '</p>' : '') +
            '<form data-add-to-cart style="display:flex;gap:10px;flex-wrap:wrap">' +
              '<input type="hidden" name="product_id" value="' + esc(pid) + '">' +
              '<input type="hidden" name="qty" value="1">' +
              '<button type="submit" style="padding:11px 22px;border-radius:999px;background:#111;color:#fff;border:none;font-weight:600;cursor:pointer">Add to Cart</button>' +
              '<a href="' + esc(href) + '" style="padding:11px 18px;border-radius:999px;border:1px solid #ddd;color:#111;text-decoration:none;font-weight:600">View Product</a>' +
            '</form>' +
          '</div>' +
        '</div>';
        return Promise.resolve(new Response(html, { status: 200, headers: { 'Content-Type': 'text/html' } }));
      });
    }

    if (url.indexOf('/product/') !== -1 && url.indexOf('/quick') !== -1) {
      var pm = url.match(/\/product\/([^/?#]+)\/quick/);
      var pslug = pm ? pm[1] : '';
      return loadCatalog().then(function (cat) {
        var prod = cat.find(function (p) { return p.slug === pslug; }) || cat[0] || {};
        var img = prod.image ? (PREFIX + prod.image.replace(/^\/+/, '')) : '';
        var html = '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:20px;align-items:center;padding:8px">' +
          '<div>' + (img ? '<img src="' + esc(img) + '" alt="" style="width:100%;max-height:360px;object-fit:cover;border-radius:12px">' : '') + '</div>' +
          '<div>' +
            '<h3 style="margin:0 0 8px;font-size:20px;line-height:1.3;color:#111">' + esc(prod.name || 'Product') + '</h3>' +
            (prod.price ? '<div style="font-size:18px;font-weight:700;color:#111;margin-bottom:12px">' + money(prod.price) + (prod.old_price ? ' <del style="font-size:14px;color:#999;font-weight:400">' + money(prod.old_price) + '</del>' : '') + '</div>' : '') +
            (prod.short ? '<p style="font-size:14px;line-height:1.5;color:#555;margin:0 0 16px">' + esc(prod.short) + '</p>' : '') +
            '<form data-add-to-cart style="display:flex;gap:10px;flex-wrap:wrap">' +
              '<input type="hidden" name="product_id" value="' + esc(prod.id || 1) + '">' +
              '<input type="hidden" name="qty" value="1">' +
              '<button type="submit" style="padding:11px 22px;border-radius:999px;background:#111;color:#fff;border:none;font-weight:600;cursor:pointer">Add to Cart</button>' +
              '<a href="' + PREFIX + 'product/' + esc(prod.slug) + '/index.html" style="padding:11px 18px;border-radius:999px;border:1px solid #ddd;color:#111;text-decoration:none;font-weight:600">View Product</a>' +
            '</form>' +
          '</div>' +
        '</div>';
        return Promise.resolve(new Response(html, { status: 200, headers: { 'Content-Type': 'text/html' } }));
      });
    }

    if (url.indexOf('/search/suggest') !== -1) {
      var qMatch = url.match(/[?&]q=([^&]+)/);
      var term = qMatch ? decodeURIComponent(qMatch[1].replace(/\+/g, ' ')).toLowerCase().trim() : '';
      return loadCatalog().then(function (cat) {
        var allHits = cat.filter(function (p) {
          return (p.name || '').toLowerCase().indexOf(term) !== -1 || (p.short || '').toLowerCase().indexOf(term) !== -1;
        });
        var products = allHits.slice(0, 6).map(function (p) {
          return {
            name: p.name,
            url: PREFIX + 'product/' + p.slug + '/index.html',
            image: p.image ? (PREFIX + p.image.replace(/^\/+/, '')) : '',
            category: p.brand || p.category || 'Skincare',
            price: money(p.price),
            old_price: p.old_price ? money(p.old_price) : null,
            in_stock: true
          };
        });
        return jsonResponse({
          products: products,
          collections: [],
          total: allHits.length,
          all: PREFIX + 'shop/index.html?q=' + encodeURIComponent(term)
        });
      });
    }

    if (url.indexOf('/products/by-ids') !== -1) {
      var idMatch = url.match(/[?&]ids=([^&]+)/);
      var ids = idMatch ? decodeURIComponent(idMatch[1]).split(',').map(Number).filter(Boolean) : [];
      return loadCatalog().then(function (cat) {
        var hits = ids.map(function (id) { return cat.find(function (p) { return Number(p.id) === id; }); }).filter(Boolean);
        var html = hits.map(function (p) {
          var img = p.image ? (PREFIX + p.image.replace(/^\/+/, '')) : '';
          return '<article class="pcard" style="border:1px solid #eee;border-radius:12px;overflow:hidden;background:#fff">' +
            '<a href="' + PREFIX + 'product/' + esc(p.slug) + '/index.html" style="display:block;text-decoration:none;color:#111">' +
              (img ? '<img src="' + esc(img) + '" alt="" style="width:100%;aspect-ratio:1/1;object-fit:cover">' : '') +
              '<div style="padding:10px"><div style="font-size:14px;font-weight:600">' + esc(p.name) + '</div>' +
              '<div style="font-size:13px;color:#444;margin-top:4px">' + money(p.price) + '</div></div>' +
            '</a></article>';
        }).join('');
        return jsonResponse({ html: html, count: hits.length });
      });
    }

    if (url.indexOf('/newsletter') !== -1 || url.indexOf('/contact') !== -1 || url.indexOf('/review') !== -1 || url.indexOf('/notify') !== -1) {
      return jsonResponse({ message: 'Demo mode: saved locally (no backend on GitHub Pages).' });
    }

    return origFetch(input, opts);
  };
})();
