/**
 * Glass skin: runtime colour settings.
 * - Applies saved colours (localStorage) to every Roundcube document via CSS variables.
 * - Adds a "Colours (Glass)" section to Settings > Preferences.
 */
(function () {
    'use strict';

    var KEY = 'glass-colors';
    var DEFAULTS = { accent: '#5b46b8', bg1: '#232b66', bg2: '#14132b', bg3: '#2d2563', alpha: 38, blur: 16 };
    var PRESETS = {
        'Violet': { accent: '#5b46b8', bg1: '#232b66', bg2: '#14132b', bg3: '#2d2563' },
        'Ocean':   { accent: '#1f8fbf', bg1: '#12324d', bg2: '#0a1a2b', bg3: '#0f4a5c' },
        'Rose':    { accent: '#c2467f', bg1: '#4a1d44', bg2: '#1f0f26', bg3: '#5c2347' },
        'Forest':  { accent: '#2f9e6b', bg1: '#13402f', bg2: '#0b1f1a', bg3: '#1d4a36' },
        'Graphite': { accent: '#7a8699', bg1: '#2b2f3a', bg2: '#15171d', bg3: '#3a3f4d' }
    };


    var STRINGS = {
        en: {
            title: 'Colours (Glass)',
            intro: 'Changes are previewed instantly. Press "Save" to store them in this browser.',
            accent: 'Accent colour',
            bg1: 'Background 1 (panels)',
            bg2: 'Background 2 (dark)',
            bg3: 'Background 3 (glow)',
            alpha: 'Panel opacity',
            blur: 'Glass blur',
            save: 'Save',
            discard: 'Discard',
            defaults: 'Default',
            unsaved: 'Not saved',
            saved: 'Saved ✓',
            restored: 'Saved colours restored',
            Violet: 'Violet', Ocean: 'Ocean', Rose: 'Rose', Forest: 'Forest', Graphite: 'Graphite'
        },
        de: {
            title: 'Farben (Glass)',
            intro: 'Änderungen werden sofort als Vorschau angezeigt. Mit „Speichern“ werden sie in diesem Browser gespeichert.',
            accent: 'Akzentfarbe',
            bg1: 'Hintergrund 1 (Paneele)',
            bg2: 'Hintergrund 2 (dunkel)',
            bg3: 'Hintergrund 3 (Glanz)',
            alpha: 'Deckkraft der Paneele',
            blur: 'Unschärfe (Glas)',
            save: 'Speichern',
            discard: 'Verwerfen',
            defaults: 'Standard',
            unsaved: 'Nicht gespeichert',
            saved: 'Gespeichert ✓',
            restored: 'Gespeicherte Farben wiederhergestellt',
            Violet: 'Violett', Ocean: 'Ozean', Rose: 'Rosé', Forest: 'Wald', Graphite: 'Graphit'
        }
    };

    function t(key) {
        var loc = '';
        try { loc = (window.rcmail && rcmail.env.locale) || ''; } catch (e) { }
        loc = (loc || document.documentElement.lang || navigator.language || 'en').toLowerCase();
        var dict = STRINGS[loc.substr(0, 2)] || STRINGS.en;
        return dict[key] || STRINGS.en[key] || key;
    }

    function extend(a, b) { for (var k in b) { a[k] = b[k]; } return a; }

    function load() {
        var c = extend({}, DEFAULTS);
        try { extend(c, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { }
        return c;
    }

    function save(c) {
        try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) { }
    }

    function apply(doc, c) {
        var s = doc.documentElement.style;
        s.setProperty('--g-accent', c.accent);
        s.setProperty('--g-bg1', c.bg1);
        s.setProperty('--g-bg2', c.bg2);
        s.setProperty('--g-bg3', c.bg3);
        s.setProperty('--g-alpha', (c.alpha / 100).toString());
        s.setProperty('--g-blur', c.blur + 'px');
    }

    // Apply immediately and keep other frames/tabs in sync
    apply(document, load());
    window.addEventListener('storage', function (e) {
        if (e.key === KEY) { apply(document, load()); }
    });

    // The settings integration lives in the top window only
    if (window !== window.top) { return; }

    function el(doc, tag, attrs, children) {
        var n = doc.createElement(tag);
        for (var k in (attrs || {})) {
            if (k === 'style') { n.style.cssText = attrs[k]; }
            else if (k === 'text') { n.textContent = attrs[k]; }
            else { n.setAttribute(k, attrs[k]); }
        }
        (children || []).forEach(function (c) { n.appendChild(c); });
        return n;
    }

    function buildPanel(doc) {
        var c = load();
        var inputs = {};
        var body = doc.body;
        body.style.cssText = 'padding:24px;max-width:560px;font-size:14px;';

        var saved = extend({}, c);
        var status = el(doc, 'span', { style: 'margin-left:12px;opacity:.8;' });

        function setStatus(text) { status.textContent = text; }

        // Live preview only; nothing is stored until "Save" is pressed
        function notify() {
            setStatus(t('unsaved'));
            apply(doc, c);
            apply(window.document, c);
            Array.prototype.forEach.call(window.document.querySelectorAll('iframe'), function (f) {
                try { apply(f.contentDocument, c); } catch (e) { }
            });
        }

        function row(label, control, extra) {
            return el(doc, 'div', { style: 'display:flex;align-items:center;gap:12px;margin:0 0 14px;' }, [
                el(doc, 'label', { text: label, style: 'flex:0 0 190px;margin:0;' }),
                control,
                extra || el(doc, 'span')
            ]);
        }

        function colorRow(key, label) {
            var input = el(doc, 'input', { type: 'color', value: c[key], style: 'width:56px;height:34px;padding:2px;border:1px solid rgba(255,255,255,.25);border-radius:8px;background:transparent;cursor:pointer;' });
            var code = el(doc, 'code', { text: c[key] });
            input.addEventListener('input', function () { c[key] = input.value; code.textContent = input.value; notify(); });
            inputs[key] = { input: input, code: code };
            return row(label, input, code);
        }

        function rangeRow(key, label, min, max, unit) {
            var input = el(doc, 'input', { type: 'range', min: min, max: max, value: c[key], style: 'flex:1;' });
            var out = el(doc, 'code', { text: c[key] + unit, style: 'min-width:48px;text-align:right;' });
            input.addEventListener('input', function () { c[key] = parseInt(input.value, 10); out.textContent = c[key] + unit; notify(); });
            inputs[key] = { input: input, code: out, unit: unit };
            return row(label, input, out);
        }

        function sync() {
            Object.keys(inputs).forEach(function (k) {
                inputs[k].input.value = c[k];
                inputs[k].code.textContent = c[k] + (inputs[k].unit || '');
            });
        }

        body.appendChild(el(doc, 'h2', { text: t('title'), style: 'margin:0 0 6px;font-size:20px;' }));
        body.appendChild(el(doc, 'p', { text: t('intro'), style: 'margin:0 0 18px;opacity:.7;' }));

        var presetBar = el(doc, 'div', { style: 'display:flex;flex-wrap:wrap;gap:8px;margin:0 0 22px;' });
        Object.keys(PRESETS).forEach(function (name) {
            var p = PRESETS[name];
            var b = el(doc, 'button', { type: 'button', text: t(name), style: 'padding:6px 14px;border-radius:10px;border:1px solid rgba(255,255,255,.25);cursor:pointer;color:#fff;background:linear-gradient(135deg,' + p.bg1 + ',' + p.accent + ');' });
            b.addEventListener('click', function () { extend(c, p); sync(); notify(); });
            presetBar.appendChild(b);
        });
        body.appendChild(presetBar);

        body.appendChild(colorRow('accent', t('accent')));
        body.appendChild(colorRow('bg1', t('bg1')));
        body.appendChild(colorRow('bg2', t('bg2')));
        body.appendChild(colorRow('bg3', t('bg3')));
        body.appendChild(rangeRow('alpha', t('alpha'), 10, 90, '%'));
        body.appendChild(rangeRow('blur', t('blur'), 0, 40, 'px'));

        var btnStyle = 'padding:8px 18px;border-radius:10px;border:1px solid rgba(255,255,255,.25);cursor:pointer;margin-right:8px;';
        var bar = el(doc, 'div', { style: 'margin-top:8px;display:flex;flex-wrap:wrap;align-items:center;gap:8px 0;' });

        var saveBtn = el(doc, 'button', { type: 'button', text: t('save'), style: btnStyle + 'color:#fff;background:var(--g-accent);border-color:transparent;font-weight:bold;' });
        saveBtn.addEventListener('click', function () {
            save(c);
            saved = extend({}, c);
            setStatus(t('saved'));
        });

        var revertBtn = el(doc, 'button', { type: 'button', text: t('discard'), style: btnStyle + 'color:inherit;background:transparent;' });
        revertBtn.addEventListener('click', function () { c = extend({}, saved); sync(); notify(); setStatus(t('restored')); });

        var reset = el(doc, 'button', { type: 'button', text: t('defaults'), style: btnStyle + 'color:inherit;background:transparent;' });
        reset.addEventListener('click', function () { c = extend({}, DEFAULTS); sync(); notify(); });

        [saveBtn, revertBtn, reset, status].forEach(function (n) { bar.appendChild(n); });
        body.appendChild(bar);
    }

    function showPanel(frame) {
        var dark = document.documentElement.classList.contains('dark-mode');
        var link = document.querySelector('link[href*="skins/glass/styles"]');
        var css = link ? link.href : '';
        var onload = function () {
            frame.removeEventListener('load', onload);
            var doc = frame.contentDocument;
            apply(doc, load());
            buildPanel(doc);
        };
        frame.addEventListener('load', onload);
        frame.srcdoc = '<!DOCTYPE html><html class="iframe' + (dark ? ' dark-mode' : '') + '"><head><meta charset="utf-8">' +
            (css ? '<link rel="stylesheet" href="' + css + '">' : '') +
            '</head><body></body></html>';
    }

    function addSection() {
        var table = document.getElementById('sections-table');
        var frame = document.getElementById('preferences-frame');
        if (!table || !frame || document.getElementById('rcmrowglass')) { return; }

        var tr = document.createElement('tr');
        tr.id = 'rcmrowglass';
        tr.className = 'glass';
        tr.setAttribute('role', 'option');
        var td = document.createElement('td');
        td.className = 'section';
        td.id = 'l:rcmrowglass';
        td.tabIndex = 0;
        td.textContent = t('title');
        tr.appendChild(td);
        table.querySelector('tbody').appendChild(tr);

        function open() {
            try { rcmail.sections_list.clear_selection(); } catch (e) { }
            Array.prototype.forEach.call(table.querySelectorAll('tr.selected, tr.focused'), function (r) { r.classList.remove('selected', 'focused'); });
            tr.classList.add('selected', 'focused');
            showPanel(frame);
        }

        tr.addEventListener('click', open);
        td.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
        table.addEventListener('click', function (e) {
            if (!tr.contains(e.target)) { tr.classList.remove('selected', 'focused'); }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', addSection);
    } else {
        addSection();
    }
}());
