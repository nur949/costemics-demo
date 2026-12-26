/* Admin panel behaviours shared by every page. */
(function () {
    const csrf = document.querySelector('meta[name=csrf-token]').content;

    // Rich text editors keep a hidden input in sync.
    document.querySelectorAll('[data-richtext]').forEach(function (holder) {
        if (!window.Quill) return;
        const input = document.getElementById(holder.dataset.richtext);
        const quill = new Quill(holder, {
            theme: 'snow',
            modules: { toolbar: [[{ header: [2, 3, 4, false] }], ['bold', 'italic', 'underline'], [{ list: 'ordered' }, { list: 'bullet' }], ['link', 'blockquote'], ['clean']] }
        });
        quill.root.innerHTML = input.value;
        quill.on('text-change', function () { input.value = quill.root.innerHTML === '<p><br></p>' ? '' : quill.root.innerHTML; });
    });

    // Toggle switches in tables save instantly.
    document.querySelectorAll('[data-toggle-url]').forEach(function (el) {
        el.addEventListener('change', function () {
            fetch(el.dataset.toggleUrl, { method: 'POST', headers: { 'X-CSRF-TOKEN': csrf, 'Accept': 'application/json', 'Content-Type': 'application/json' }, body: JSON.stringify({ field: el.dataset.field }) })
                .then(r => r.ok ? r.json() : Promise.reject())
                .then(d => { el.checked = d.value; })
                .catch(() => { el.checked = !el.checked; alert('Could not save. Please refresh and try again.'); });
        });
    });

    // Confirm deletes.
    document.querySelectorAll('form[data-confirm]').forEach(function (f) {
        f.addEventListener('submit', function (e) { if (!confirm(f.dataset.confirm)) e.preventDefault(); });
    });

    // Live preview for image inputs.
    document.querySelectorAll('input[type=file][data-preview]').forEach(function (input) {
        input.addEventListener('change', function () {
            const img = document.getElementById(input.dataset.preview);
            if (img && input.files[0]) { img.src = URL.createObjectURL(input.files[0]); img.classList.remove('d-none'); }
        });
    });

    // Auto slug from source field while slug is untouched.
    document.querySelectorAll('[data-slug-source]').forEach(function (slug) {
        const src = document.querySelector('[name="' + slug.dataset.slugSource + '"]');
        if (!src) return;
        let touched = slug.value !== '';
        slug.addEventListener('input', () => touched = true);
        src.addEventListener('input', function () {
            if (touched) return;
            slug.value = src.value.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_-]+/g, '-');
        });
    });

    // Key/value rows.
    document.querySelectorAll('[data-kv]').forEach(function (wrap) {
        const name = wrap.dataset.kv;
        wrap.addEventListener('click', function (e) {
            if (e.target.closest('[data-kv-remove]')) { e.target.closest('.kv-row').remove(); }
            if (e.target.closest('[data-kv-add]')) {
                const row = document.createElement('div');
                row.className = 'kv-row';
                row.innerHTML = '<input class="form-control" name="' + name + '_keys[]"><input class="form-control" name="' + name + '_values[]"><button type="button" class="btn btn-outline-danger btn-icon" data-kv-remove aria-label="Remove">&times;</button>';
                row.children[0].placeholder = wrap.dataset.kvKey || 'Label';
                row.children[1].placeholder = wrap.dataset.kvValue || 'Value';
                wrap.querySelector('[data-kv-rows]').appendChild(row);
            }
        });
    });

    // Variations rows.
    document.querySelectorAll('[data-variations]').forEach(function (wrap) {
        wrap.addEventListener('click', function (e) {
            if (e.target.closest('[data-var-remove]')) {
                e.target.closest('tr.var-row').remove();
            }
            if (e.target.closest('[data-var-add]')) {
                var tbody = wrap.querySelector('[data-var-rows]');
                var tr = document.createElement('tr');
                tr.className = 'var-row';
                tr.innerHTML = '<td><input type="text" class="form-control form-control-sm" name="variations_name[]" placeholder="e.g. 50ml, Shade 21" required></td>' +
                    '<td><input type="text" class="form-control form-control-sm font-monospace" name="variations_sku[]" placeholder="e.g. SR-SKU-01"></td>' +
                    '<td><input type="number" step="0.01" class="form-control form-control-sm" name="variations_price[]" placeholder="Regular Price" required></td>' +
                    '<td><input type="number" step="0.01" class="form-control form-control-sm" name="variations_sale[]" placeholder="Optional offer"></td>' +
                    '<td><input type="number" class="form-control form-control-sm" name="variations_stock[]" placeholder="0"></td>' +
                    '<td class="text-center"><button type="button" class="btn btn-sm btn-outline-danger btn-icon" data-var-remove aria-label="Remove">&times;</button></td>';
                tbody.appendChild(tr);
            }
        });
    });

    // Remove gallery images.
    document.querySelectorAll('[data-gallery-delete]').forEach(function (btn) {
        btn.addEventListener('click', function () {
            if (!confirm('Remove this image?')) return;
            fetch(btn.dataset.galleryDelete, { method: 'DELETE', headers: { 'X-CSRF-TOKEN': csrf, 'Accept': 'application/json' } })
                .then(r => r.ok && btn.closest('.g-item').remove());
        });
    });

    /* Shop the look: click the photo to pin the selected product, drag a pin to move it. */
    document.querySelectorAll('[data-hotspots]').forEach(function (box) {
        var input = box.querySelector('[data-hotspots-input]');
        var stage = box.querySelector('[data-hotspots-stage]');
        var img = box.querySelector('[data-hotspots-img]');
        var list = box.querySelector('[data-hotspots-list]');
        var pick = box.querySelector('[data-hotspots-product]');
        var names = JSON.parse(box.querySelector('[data-hotspots-names]').textContent || '{}');
        var pins = [];
        try { pins = JSON.parse(input.value || '[]') || []; } catch (e) { pins = []; }

        var save = function () { input.value = JSON.stringify(pins); };
        var draw = function () {
            stage.querySelectorAll('.hotspot-pin').forEach(function (n) { n.remove(); });
            list.innerHTML = '';
            pins.forEach(function (p, i) {
                var dot = document.createElement('button');
                dot.type = 'button';
                dot.className = 'hotspot-pin';
                dot.textContent = String(i + 1);
                dot.style.left = p.x + '%';
                dot.style.top = p.y + '%';
                dot.title = names[p.product_id] || '';
                dot.dataset.index = i;
                stage.appendChild(dot);
                var li = document.createElement('li');
                var label = document.createElement('span');
                label.textContent = names[p.product_id] || ('Product #' + p.product_id);
                var rm = document.createElement('button');
                rm.type = 'button';
                rm.className = 'btn btn-sm btn-outline-danger';
                rm.textContent = 'Remove';
                rm.addEventListener('click', function () { pins.splice(i, 1); save(); draw(); });
                li.appendChild(label);
                li.appendChild(rm);
                list.appendChild(li);
            });
        };
        var pointAt = function (e) {
            var r = img.getBoundingClientRect();
            return {
                x: Math.round(Math.min(100, Math.max(0, (e.clientX - r.left) / r.width * 100)) * 100) / 100,
                y: Math.round(Math.min(100, Math.max(0, (e.clientY - r.top) / r.height * 100)) * 100) / 100
            };
        };

        var dragging = null, moved = false;
        stage.addEventListener('pointerdown', function (e) {
            var dot = e.target.closest('.hotspot-pin');
            if (!dot) return;
            dragging = Number(dot.dataset.index); moved = false;
            dot.setPointerCapture(e.pointerId);
        });
        stage.addEventListener('pointermove', function (e) {
            if (dragging === null) return;
            var pt = pointAt(e);
            pins[dragging].x = pt.x; pins[dragging].y = pt.y; moved = true;
            var dot = stage.querySelector('.hotspot-pin[data-index="' + dragging + '"]');
            if (dot) { dot.style.left = pt.x + '%'; dot.style.top = pt.y + '%'; }
        });
        stage.addEventListener('pointerup', function () { if (dragging !== null) { dragging = null; save(); } });
        img.addEventListener('click', function (e) {
            if (moved) { moved = false; return; }
            if (pins.length >= 12) return;
            var pt = pointAt(e);
            pins.push({ product_id: Number(pick.value), x: pt.x, y: pt.y });
            save(); draw();
        });

        // Auto-detect facial landmarks & product container
        var runAutoDetect = function () {
            var btn = box.querySelector('[data-hotspots-detect-btn]');
            var detectUrl = btn ? btn.dataset.detectUrl : null;
            if (!detectUrl) return;

            var currentProductIds = pins.map(function (p) { return p.product_id; });
            if (!currentProductIds.length && pick && pick.value) {
                currentProductIds.push(Number(pick.value));
            }

            var fd = new FormData();
            var csrf = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');
            if (csrf) fd.append('_token', csrf);

            if (file && file.files && file.files[0]) {
                fd.append('image', file.files[0]);
            } else if (img && img.src && !img.src.startsWith('data:') && !img.src.startsWith('blob:')) {
                fd.append('image_path', img.src);
            }

            currentProductIds.forEach(function (id) {
                fd.append('product_ids[]', id);
            });

            if (btn) {
                btn.disabled = true;
                btn.innerHTML = '<span class="spinner-border spinner-border-sm me-1" role="status"></span> Detecting...';
            }

            fetch(detectUrl, {
                method: 'POST',
                body: fd,
                headers: csrf ? { 'X-CSRF-TOKEN': csrf } : {}
            })
            .then(function (r) { return r.json(); })
            .then(function (data) {
                if (data.status === 'success') {
                    if (data.pins && data.pins.length) {
                        pins = data.pins;
                    } else if (data.landmarks && pins.length) {
                        var lm = data.landmarks;
                        var slots = [lm.eye, lm.cheek, lm.lip, lm.bottle];
                        pins.forEach(function (p, i) {
                            var slot = slots[i % slots.length];
                            if (slot) {
                                p.x = slot.x;
                                p.y = slot.y;
                            }
                        });
                    }
                    save();
                    draw();
                }
            })
            .catch(function (err) {
                console.error('Landmark detection error:', err);
            })
            .finally(function () {
                if (btn) {
                    btn.disabled = false;
                    btn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon"><path d="M12 3l1.5 5.5l5.5 1.5l-5.5 1.5l-1.5 5.5l-1.5 -5.5l-5.5 -1.5l5.5 -1.5z"/><path d="M19 16l1 3l3 1l-3 1l-1 3l-1 -3l-3 -1l3 -1z"/></svg> Auto-Detect Positions';
                }
            });
        };

        var detectBtn = box.querySelector('[data-hotspots-detect-btn]');
        if (detectBtn) {
            detectBtn.addEventListener('click', runAutoDetect);
        }

        // A newly chosen photo shows up in the editor straight away and auto-detects positions.
        var file = document.getElementById(box.dataset.source);
        if (file) file.addEventListener('change', function () {
            if (!file.files || !file.files[0]) return;
            img.src = URL.createObjectURL(file.files[0]);
            img.classList.remove('d-none');
            box.querySelector('[data-hotspots-empty]').classList.add('d-none');
            setTimeout(runAutoDetect, 250);
        });
        draw();
    });

    // Fields that only apply to one choice of another field (data-show-when="source").
    document.querySelectorAll('[data-show-when]').forEach(function (box) {
        var ctrl = document.querySelector('[name="' + box.dataset.showWhen + '"]');
        if (!ctrl) return;
        var values = box.dataset.showValues.split(',');
        function sync() { box.classList.toggle('d-none', values.indexOf(ctrl.value) === -1); }
        ctrl.addEventListener('change', sync);
        sync();
    });

    // Long checkbox lists get a search box; ticked items always stay visible.
    document.querySelectorAll('[data-many-search]').forEach(function (input) {
        var list = input.nextElementSibling;
        input.addEventListener('input', function () {
            var q = input.value.trim().toLowerCase();
            list.querySelectorAll('label').forEach(function (label) {
                var box = label.querySelector('input');
                label.classList.toggle('d-none', q !== '' && !box.checked && label.textContent.toLowerCase().indexOf(q) === -1);
            });
        });
    });
})();

// Light / dark / same-as-device theme. The head script sets it before paint; this keeps it in
// sync with the device and saves a new choice locally and on the admin's profile.
(function () {
    var root = document.documentElement;
    var media = window.matchMedia('(prefers-color-scheme: dark)');

    function apply(pref) {
        root.setAttribute('data-theme-pref', pref);
        root.setAttribute('data-bs-theme', pref === 'dark' || (pref === 'system' && media.matches) ? 'dark' : 'light');
        // Charts read their colours when drawn, so pages with charts redraw.
        if (document.querySelector('.apexcharts-canvas')) {
            window.location.reload();
        }
    }

    media.addEventListener('change', function () {
        if (root.getAttribute('data-theme-pref') === 'system') {
            apply('system');
        }
    });

    document.addEventListener('click', function (event) {
        var button = event.target.closest('[data-theme-set]');
        if (!button) {
            return;
        }
        var pref = button.getAttribute('data-theme-set');
        try { localStorage.setItem('skinrosy-admin-theme', pref); } catch (e) {}
        var menu = document.querySelector('[data-theme-menu]');
        var token = document.querySelector('meta[name="csrf-token"]');
        var saved = menu && token ? fetch(menu.getAttribute('data-url'), {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json', 'X-CSRF-TOKEN': token.content },
            body: JSON.stringify({ theme: pref })
        }).catch(function () {}) : Promise.resolve();
        // Wait for the save before a chart page reloads, so the server copy matches.
        if (document.querySelector('.apexcharts-canvas')) {
            saved.then(function () { apply(pref); });
        } else {
            apply(pref);
        }
    });
})();
