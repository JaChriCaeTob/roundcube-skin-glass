/**
 * Glass skin: runtime colour settings & open-mail view enhancements.
 * - Applies saved colours (localStorage) to every Roundcube document via CSS variables.
 * - Enhances open emails: monogram avatar fallback, sender hierarchy, adaptive dark glass
 *   HTML mail rendering with a 1-click switch to the original light paper card.
 * - Adds a "Colours (Glass)" section to Settings > Preferences.
 */
(function () {
    'use strict';

    var KEY = 'glass-colors';
    var DEFAULTS = {
        accent: '#5b46b8',
        bg1: '#232b66',
        bg2: '#14132b',
        bg3: '#2d2563',
        alpha: 38,
        blur: 16,
        mailTheme: 'dark'
    };
    var PRESETS = {
        'Violet':   { accent: '#5b46b8', bg1: '#232b66', bg2: '#14132b', bg3: '#2d2563' },
        'Ocean':    { accent: '#1f8fbf', bg1: '#12324d', bg2: '#0a1a2b', bg3: '#0f4a5c' },
        'Rose':     { accent: '#c2467f', bg1: '#4a1d44', bg2: '#1f0f26', bg3: '#5c2347' },
        'Forest':   { accent: '#2f9e6b', bg1: '#13402f', bg2: '#0b1f1a', bg3: '#1d4a36' },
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
            mailTheme: 'HTML mail (dark mode)',
            mailDark: 'Dark Glass',
            mailPaper: 'Paper (Light)',
            toggleToPaper: 'Original',
            toggleToPaperTitle: 'View email with original light background',
            toggleToDark: 'Dark',
            toggleToDarkTitle: 'View email in dark glass mode',
            save: 'Save',
            discard: 'Discard',
            defaults: 'Default',
            unsaved: 'Not saved',
            saved: 'Saved \u2713',
            restored: 'Saved colours restored',
            Violet: 'Violet', Ocean: 'Ocean', Rose: 'Rose', Forest: 'Forest', Graphite: 'Graphite'
        },
        de: {
            title: 'Farben (Glass)',
            intro: '\u00c4nderungen werden sofort als Vorschau angezeigt. Mit \u201eSpeichern\u201c werden sie in diesem Browser gespeichert.',
            accent: 'Akzentfarbe',
            bg1: 'Hintergrund 1 (Paneele)',
            bg2: 'Hintergrund 2 (dunkel)',
            bg3: 'Hintergrund 3 (Glanz)',
            alpha: 'Deckkraft der Paneele',
            blur: 'Unsch\u00e4rfe (Glas)',
            mailTheme: 'HTML-Mails (Dunkelmodus)',
            mailDark: 'Dunkel (Glas)',
            mailPaper: 'Papier (Hell)',
            toggleToPaper: 'Original',
            toggleToPaperTitle: 'E-Mail mit hellem Original-Hintergrund anzeigen',
            toggleToDark: 'Dunkel',
            toggleToDarkTitle: 'E-Mail im dunklen Glas-Design anzeigen',
            save: 'Speichern',
            discard: 'Verwerfen',
            defaults: 'Standard',
            unsaved: 'Nicht gespeichert',
            saved: 'Gespeichert \u2713',
            restored: 'Gespeicherte Farben wiederhergestellt',
            Violet: 'Violett', Ocean: 'Ozean', Rose: 'Ros\u00e9', Forest: 'Wald', Graphite: 'Graphit'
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
        if (c.mailTheme !== 'dark' && c.mailTheme !== 'paper') { c.mailTheme = DEFAULTS.mailTheme; }
        return c;
    }

    function save(c) {
        try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) { }
    }

    var mailOverride = null; // per-message toggle ('dark' | 'paper' | null)
    var darkMediaRules = []; // { rule, mediaText } for email-embedded @media (prefers-color-scheme: dark)

    function toggleEmailDarkMedia(enableDark) {
        for (var i = 0; i < darkMediaRules.length; i++) {
            try {
                darkMediaRules[i].rule.media.mediaText = enableDark ? darkMediaRules[i].mediaText : 'not all';
            } catch (e) { }
        }
    }

    function syncEditorFrames(doc, c, mode) {
        if (!doc) { return; }
        var isDarkUi = doc.documentElement.classList.contains('dark-mode');
        var iframes = doc.querySelectorAll('iframe.tox-edit-area__iframe, iframe#composebody_ifr');
        for (var i = 0; i < iframes.length; i++) {
            try {
                var fdoc = iframes[i].contentDocument;
                if (!fdoc || !fdoc.documentElement) { continue; }
                var fs = fdoc.documentElement.style;
                fs.setProperty('--g-accent', c.accent);
                fs.setProperty('--g-bg1', c.bg1);
                fs.setProperty('--g-bg2', c.bg2);
                fs.setProperty('--g-bg3', c.bg3);
                fs.setProperty('--g-alpha', (c.alpha / 100).toString());
                fs.setProperty('--g-blur', c.blur + 'px');
                fdoc.documentElement.classList.toggle('dark-mode', isDarkUi);
                fdoc.documentElement.classList.toggle('glass-mail-dark', isDarkUi && mode === 'dark');
            } catch (e) { }
        }
    }

    function updateToggleButton(btn, isDark) {
        if (!btn) { return; }
        btn.classList.toggle('is-paper', !isDark);
        btn.textContent = isDark ? t('toggleToPaper') : t('toggleToDark');
        btn.title = isDark ? t('toggleToPaperTitle') : t('toggleToDarkTitle');
        btn.setAttribute('aria-pressed', isDark ? 'false' : 'true');
    }

    function applyMailMode(doc, mode, colors) {
        var root = doc.documentElement;
        var isDark = mode === 'dark';
        if (isDark) {
            root.classList.add('glass-mail-dark');
        } else {
            root.classList.remove('glass-mail-dark');
        }
        updateToggleButton(doc.querySelector('#message-header .header-links a.glass-mail-toggle'), isDark);
        updateToggleButton(doc.querySelector('#compose-content .formbuttons a.glass-compose-toggle'), isDark);
        syncEditorFrames(doc, colors || load(), mode);
    }

    function apply(doc, c) {
        var s = doc.documentElement.style;
        s.setProperty('--g-accent', c.accent);
        s.setProperty('--g-bg1', c.bg1);
        s.setProperty('--g-bg2', c.bg2);
        s.setProperty('--g-bg3', c.bg3);
        s.setProperty('--g-alpha', (c.alpha / 100).toString());
        s.setProperty('--g-blur', c.blur + 'px');
        var mode = (doc === document && mailOverride) ? mailOverride : c.mailTheme;
        applyMailMode(doc, mode, c);
    }

    // Apply immediately (before first paint) and keep other frames/tabs in sync
    apply(document, load());
    window.addEventListener('storage', function (e) {
        if (e.key === KEY) {
            mailOverride = null;
            apply(document, load());
        }
    });

    /* ---------- Open-mail enhancements (runs in both preview iframe and standalone view) ---------- */

    function parseColor(str) {
        if (!str || str === 'transparent') { return { r: 0, g: 0, b: 0, a: 0 }; }
        var m = str.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,\/]\s*([\d.]+))?\s*\)/i);
        if (!m) { return null; }
        return {
            r: parseFloat(m[1]),
            g: parseFloat(m[2]),
            b: parseFloat(m[3]),
            a: m[4] === undefined ? 1 : parseFloat(m[4])
        };
    }

    function luminance(c) {
        function lin(v) {
            v /= 255;
            return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
        }
        return 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
    }

    function rgbToHsl(c) {
        var r = c.r / 255, g = c.g / 255, b = c.b / 255;
        var max = Math.max(r, g, b), min = Math.min(r, g, b);
        var d = max - min;
        var l = (max + min) / 2;
        var h = 0, s = 0;
        if (d > 0) {
            s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
            if (max === r) { h = ((g - b) / d + (g < b ? 6 : 0)) / 6; }
            else if (max === g) { h = ((b - r) / d + 2) / 6; }
            else { h = ((r - g) / d + 4) / 6; }
        }
        return { h: Math.round(h * 360), s: s, l: l, chroma: d };
    }

    function getInitials(rawName, rawEmail) {
        var name = (rawName || '')
            .replace(/<[^>]*>/g, '')
            .replace(/["'()\[\]]/g, '')
            .replace(/\.(de|com|net|org|eu|io|at|ch|info|co\.uk)\b/gi, '')
            .trim();
        var skip = /^(dr|prof|mr|mrs|ms|herr|frau|dipl|ing)\.?$/i;
        var words = name.split(/[\s,._\-]+/).filter(function (w) {
            return w.length > 0 && !skip.test(w) && /[A-Za-z\u00C0-\u024F0-9]/.test(w);
        });
        if (words.length >= 2) {
            return (words[0].charAt(0) + words[1].charAt(0)).toUpperCase();
        }
        if (words.length === 1) {
            return words[0].charAt(0).toUpperCase();
        }
        var local = (rawEmail || '').split('@')[0] || '';
        var parts = local.split(/[._\-]+/).filter(Boolean);
        if (parts.length >= 2) {
            return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
        }
        return (local.charAt(0) || '?').toUpperCase();
    }

    function enhanceHeader() {
        var header = document.getElementById('message-header');
        if (!header) { return; }

        // Split "<email@domain>" softly inside the sender link while keeping textContent intact
        var summaryAddr = header.querySelector('.header-summary a.rcmContactAddress');
        if (summaryAddr && !summaryAddr.querySelector('.glass-addr-email')) {
            var full = summaryAddr.textContent || '';
            var match = full.match(/^(.+?)\s*(<[^<>]+>)\s*$/);
            if (match) {
                summaryAddr.textContent = '';
                summaryAddr.appendChild(document.createTextNode(match[1] + ' '));
                var emailSpan = document.createElement('span');
                emailSpan.className = 'glass-addr-email';
                emailSpan.textContent = match[2];
                summaryAddr.appendChild(emailSpan);
            }
        }

        // Replace Roundcube's generic placeholder silhouette with a clean monogram badge
        var img = header.querySelector('.header img.contactphoto');
        if (!img) { return; }

        var addrEl = header.querySelector('.header-summary a.rcmContactAddress') ||
            header.querySelector('.header-headers a.rcmContactAddress');
        var senderText = addrEl ? (addrEl.textContent || '') : '';
        var senderMail = addrEl ? (addrEl.getAttribute('title') || (addrEl.getAttribute('href') || '').replace(/^mailto:/i, '')) : '';
        var initials = getInitials(senderText, senderMail);

        function isPlaceholder(el) {
            var src = el.getAttribute('src') || el.src || '';
            return !src || src.indexOf('contactpic.svg') !== -1 || src.indexOf('data:image/gif') === 0;
        }

        function showMonogram() {
            if (header.querySelector('.glass-avatar')) { return; }
            var badge = document.createElement('span');
            badge.className = 'glass-avatar';
            badge.setAttribute('aria-hidden', 'true');
            badge.textContent = initials;
            img.classList.add('glass-avatar-hidden');
            img.parentNode.insertBefore(badge, img);
        }

        if (isPlaceholder(img)) {
            showMonogram();
        } else {
            img.addEventListener('error', function () {
                setTimeout(showMonogram, 0);
            });
            img.addEventListener('load', function () {
                if (isPlaceholder(img) || img.naturalWidth === 0) { showMonogram(); }
            });
            if (img.complete && (isPlaceholder(img) || img.naturalWidth === 0)) {
                showMonogram();
            }
        }
    }

    function collectDarkMediaFromRuleList(list) {
        if (!list) { return; }
        for (var j = 0; j < list.length; j++) {
            var rule = list[j];
            if (rule.media && /prefers-color-scheme\s*:\s*dark/i.test(rule.media.mediaText)) {
                darkMediaRules.push({ rule: rule, mediaText: rule.media.mediaText });
            } else if (rule.cssRules && rule.cssRules.length) {
                collectDarkMediaFromRuleList(rule.cssRules);
            }
        }
    }

    function collectEmailDarkMedia(parts) {
        darkMediaRules = [];
        parts.forEach(function (part) {
            var styleEls = part.querySelectorAll('style');
            for (var i = 0; i < styleEls.length; i++) {
                var sheet = styleEls[i].sheet;
                if (!sheet) { continue; }
                try {
                    collectDarkMediaFromRuleList(sheet.cssRules);
                } catch (e) { }
            }
        });
    }

    function isLogoPlaque(el) {
        if (!el || el.children.length === 0) { return false; }
        var text = (el.textContent || '').replace(/\s+/g, '');
        if (text.length > 0) { return false; }
        var imgs = el.querySelectorAll('img');
        if (imgs.length === 0 || imgs.length > 3) { return false; }
        var hasVisibleImg = false;
        for (var i = 0; i < imgs.length; i++) {
            var ir = imgs[i].getBoundingClientRect();
            if (ir.width >= 20 && ir.height >= 12) { hasVisibleImg = true; break; }
        }
        if (!hasVisibleImg) { return false; }
        var rect = el.getBoundingClientRect();
        return rect.height > 16 && rect.height <= 160;
    }

    function detectFullBleed(part, rcmBody) {
        if (part.classList.contains('glass-light-rescued')) { return; }

        var children = [];
        for (var i = 0; i < rcmBody.children.length; i++) {
            var ch = rcmBody.children[i];
            if (!/^(STYLE|SCRIPT|META|LINK|TITLE)$/i.test(ch.tagName)) { children.push(ch); }
        }
        var rootCs = getComputedStyle(rcmBody);
        var rootBg = parseColor(rootCs.backgroundColor);
        var rootHasBg = (rootBg && rootBg.a > 0.35) || (rootCs.backgroundImage && rootCs.backgroundImage !== 'none');
        var rootIsWhite = rootBg && rootBg.a > 0.35 && luminance(rootBg) > 0.96 && rgbToHsl(rootBg).chroma < 0.04;

        // If rcmBody itself paints a non-white canvas (e.g. a dark marketing email or grey wrapper),
        // let it fill the rounded card cleanly without a thick white picture frame, and pad inside if unpadded
        if (rootHasBg && !rootIsWhite) {
            part.classList.add('glass-fullbleed');
            var rPadL = parseFloat(rootCs.paddingLeft) || 0;
            var rPadT = parseFloat(rootCs.paddingTop) || 0;
            if (rPadL < 14 || rPadT < 14) {
                part.classList.add('glass-pad-body');
            }
            return;
        }

        var probe = children.length === 1 ? children[0] : rcmBody;
        var cs = getComputedStyle(probe);
        var bg = parseColor(cs.backgroundColor);
        var hasBg = (bg && bg.a > 0.2) || (cs.backgroundImage && cs.backgroundImage !== 'none');
        // Ignore non-rendered padding on collapsed tables (Bootstrap sets border-collapse: collapse)
        var padLeft = probe.tagName === 'TABLE' ? 0 : (parseFloat(cs.paddingLeft) || 0);
        var padTop = probe.tagName === 'TABLE' ? 0 : (parseFloat(cs.paddingTop) || 0);

        // Check nested first cell if single layout wrapper table
        if (probe.tagName === 'TABLE') {
            var td = probe.querySelector('td');
            if (td) {
                var tdCs = getComputedStyle(td);
                padLeft = parseFloat(tdCs.paddingLeft) || 0;
                padTop = parseFloat(tdCs.paddingTop) || 0;
                if (!hasBg) {
                    var tdBg = parseColor(tdCs.backgroundColor);
                    hasBg = (tdBg && tdBg.a > 0.2) || (tdCs.backgroundImage && tdCs.backgroundImage !== 'none');
                }
            }
        }

        // Full-bleed newsletters carry their own visible canvas background and generous internal padding
        var isWhiteBg = bg && bg.a > 0.2 && luminance(bg) > 0.96 && rgbToHsl(bg).chroma < 0.04;
        if (hasBg && !isWhiteBg && padLeft >= 16 && padTop >= 16) {
            part.classList.add('glass-fullbleed');
        }
    }

    function isNeutralDarkCanvas(bg) {
        return !!(bg && bg.a > 0.4 && luminance(bg) < 0.10 && rgbToHsl(bg).chroma < 0.06);
    }

    /**
     * Detect broken mixed-contrast dark-mode forwards (e.g. Apple Mail on iOS forwarding a light
     * email with a hardcoded #202124 / #1c1c1e wrapper while leaving dark headings or white banners
     * inside). When viewing in Light / Paper mode, normalize the dark wrapper onto crisp white paper
     * instead of showing a black box inside a white frame with unreadable dark-on-dark headings.
     */
    function buildLightRescueRules(parts) {
        var rules = [];
        var idSeq = 0;
        var maxNodes = 2500;

        parts.forEach(function (part) {
            var rcmBody = part.querySelector('.rcmBody') || part;
            var rootBg = parseColor(getComputedStyle(rcmBody).backgroundColor);
            var firstEl = null;
            for (var i = 0; i < rcmBody.children.length; i++) {
                if (!/^(STYLE|SCRIPT|META|LINK|TITLE)$/i.test(rcmBody.children[i].tagName)) {
                    firstEl = rcmBody.children[i];
                    break;
                }
            }
            var firstBg = firstEl ? parseColor(getComputedStyle(firstEl).backgroundColor) : null;
            if (!isNeutralDarkCanvas(rootBg) && !isNeutralDarkCanvas(firstBg)) { return; }

            // Tree-aware scan: detect dark text sitting directly on the dark canvas (never false-triggering on text inside white buttons/cards)
            var hasBrokenContrast = false;
            var hasQuote = !!rcmBody.querySelector('blockquote');
            var hasLightBox = false;
            var scanned = 0;

            function scanDark(el, onDark) {
                if (hasBrokenContrast || scanned >= 600 || !el || el.nodeType !== 1) { return; }
                var nTag = el.tagName.toUpperCase();
                if (nTag === 'STYLE' || nTag === 'SCRIPT' || nTag === 'IMG' || nTag === 'SVG') { return; }
                scanned++;
                var ncs = getComputedStyle(el);
                var nbg = parseColor(ncs.backgroundColor);
                var nowOnDark = onDark;
                if (nbg && nbg.a > 0.4) {
                    if (luminance(nbg) > 0.60) {
                        if (luminance(nbg) > 0.85) { hasLightBox = true; }
                        nowOnDark = false;
                    } else {
                        nowOnDark = true;
                    }
                }
                if (nowOnDark) {
                    var hasDirectText = false;
                    for (var cn = 0; cn < el.childNodes.length; cn++) {
                        if (el.childNodes[cn].nodeType === 3 && el.childNodes[cn].nodeValue.trim().length > 2) {
                            hasDirectText = true;
                            break;
                        }
                    }
                    if (hasDirectText) {
                        var nfg = parseColor(ncs.color);
                        if (nfg && nfg.a > 0.2 && luminance(nfg) < 0.22 && rgbToHsl(nfg).chroma < 0.20) {
                            hasBrokenContrast = true;
                            return;
                        }
                    }
                }
                for (var ci = 0; ci < el.children.length; ci++) {
                    scanDark(el.children[ci], nowOnDark);
                }
            }

            scanDark(rcmBody, true);

            if (!hasBrokenContrast && !(hasQuote && hasLightBox)) { return; }

            part.classList.add('glass-light-rescued');
            var partSel = part.id ? ('#messagebody #' + part.id) : '#messagebody .message-htmlpart';
            var visited = 0;

            function walkLight(el, parentState) {
                if (visited >= maxNodes) { return; }
                if (!el || el.nodeType !== 1) { return; }
                var tag = el.tagName.toUpperCase();
                if (tag === 'STYLE' || tag === 'SCRIPT' || tag === 'SVG' || tag === 'IMG' || tag === 'VIDEO' || tag === 'PICTURE') {
                    return;
                }
                visited++;

                var cs = getComputedStyle(el);
                var decls = [];
                var state = parentState;

                var hasBgImg = cs.backgroundImage && cs.backgroundImage !== 'none';
                if (hasBgImg) {
                    state = 'preserved';
                } else {
                    var bg = parseColor(cs.backgroundColor);
                    if (bg && bg.a > 0.08) {
                        if (isNeutralDarkCanvas(bg) && tag !== 'A' && tag !== 'BUTTON' && tag !== 'PRE' && tag !== 'CODE' && tag !== 'KBD') {
                            decls.push('background-color:transparent !important');
                            state = 'light-card';
                        } else if (luminance(bg) > 0.70) {
                            state = 'light-card';
                        } else {
                            // Saturated/intentional dark button or badge
                            state = 'preserved';
                        }
                    }
                }

                if (state === 'light-card') {
                    var fg = parseColor(cs.color);
                    if (fg && fg.a > 0.1) {
                        var fgLum = luminance(fg);
                        var fgHsl = rgbToHsl(fg);
                        if (fgLum > 0.56) {
                            if (tag === 'A' && fgHsl.chroma >= 0.16) {
                                decls.push('color:hsl(' + fgHsl.h + ',' + Math.round(Math.min(fgHsl.s * 100, 85)) + '%,38%) !important');
                            } else if (fgHsl.chroma < 0.18) {
                                decls.push('color:' + (fgLum > 0.80 ? '#1f2328' : '#525860') + ' !important');
                            } else {
                                decls.push('color:hsl(' + fgHsl.h + ',' + Math.round(Math.min(fgHsl.s * 100, 82)) + '%,36%) !important');
                            }
                        }
                    }

                    // Soften white/bright borders on white paper
                    var sides = ['Top', 'Right', 'Bottom', 'Left'];
                    for (var s = 0; s < sides.length; s++) {
                        var side = sides[s];
                        var bw = parseFloat(cs['border' + side + 'Width']) || 0;
                        var bs = cs['border' + side + 'Style'];
                        if (bw > 0 && bs && bs !== 'none') {
                            var bc = parseColor(cs['border' + side + 'Color']);
                            if (bc && bc.a > 0.1 && rgbToHsl(bc).chroma < 0.14 && luminance(bc) > 0.88) {
                                decls.push('border-' + side.toLowerCase() + '-color:rgba(0,0,0,0.12) !important');
                            }
                        }
                    }
                }

                if (decls.length > 0) {
                    var lid = String(++idSeq);
                    el.setAttribute('data-gl', lid);
                    var sub = el === part ? '[data-gl="' + lid + '"]' : ' [data-gl="' + lid + '"]';
                    rules.push(
                        'html:not(.glass-mail-dark) ' + partSel + sub + ',' +
                        'html:not(.dark-mode) ' + partSel + sub +
                        '{' + decls.join(';') + '}'
                    );
                }

                for (var cIdx = 0; cIdx < el.children.length; cIdx++) {
                    walkLight(el.children[cIdx], state);
                }
            }

            walkLight(rcmBody, 'light-card');
        });

        if (rules.length > 0) {
            var styleEl = document.getElementById('glass-mail-light-style');
            if (!styleEl) {
                styleEl = document.createElement('style');
                styleEl.id = 'glass-mail-light-style';
                document.head.appendChild(styleEl);
            }
            styleEl.textContent = rules.join('\n');
        }
    }

    function buildDarkRules(parts) {
        var rules = [];
        var idSeq = 0;
        var maxNodes = 2500;
        var visited = 0;

        parts.forEach(function (part) {
            var rcmBody = part.querySelector('.rcmBody') || part;
            var partPrefix = part.id
                ? 'html.dark-mode.glass-mail-dark #messagebody #' + part.id
                : 'html.dark-mode.glass-mail-dark #messagebody .message-htmlpart';

            function walk(el, parentState, depth, surfaceDepth) {
                if (visited >= maxNodes) { return; }
                if (!el || el.nodeType !== 1) { return; }
                var tag = el.tagName.toUpperCase();
                if (tag === 'STYLE' || tag === 'SCRIPT' || tag === 'SVG' || tag === 'IMG' || tag === 'VIDEO' || tag === 'PICTURE') {
                    return;
                }
                visited++;

                var cs = getComputedStyle(el);
                var decls = [];
                var state = parentState;
                var nextSurfaceDepth = surfaceDepth;

                // 1. Background handling
                var hasBgImg = cs.backgroundImage && cs.backgroundImage !== 'none';
                if (hasBgImg) {
                    state = 'preserved';
                } else {
                    var bg = parseColor(cs.backgroundColor);
                    if (bg && bg.a > 0.08) {
                        var bgLum = luminance(bg);
                        var bgHsl = rgbToHsl(bg);
                        // Detect pastel/tinted light callouts cleanly even when chroma is modest (e.g. #e8f4fd)
                        var isPastelTint = (bgHsl.chroma > 0.045 && bgHsl.s > 0.28);
                        if (bgLum > 0.70) {
                            if (bgLum > 0.85 && isLogoPlaque(el)) {
                                // Keep crisp light plaque behind logo-only banners (e.g. Google Ads) so dark logos stay readable
                                decls.push('border-radius:10px !important');
                                decls.push('overflow:hidden !important');
                                state = 'preserved';
                            } else if (isPastelTint) {
                                var sat = Math.round(Math.min(bgHsl.s * 100, 62));
                                decls.push('background-color:hsla(' + bgHsl.h + ',' + sat + '%,24%,0.42) !important');
                                nextSurfaceDepth = surfaceDepth + 1;
                                state = 'dark-card';
                            } else if (bgLum > 0.93) {
                                if (surfaceDepth === 0) {
                                    decls.push('background-color:transparent !important');
                                } else {
                                    decls.push('background-color:rgba(255,255,255,0.045) !important');
                                    nextSurfaceDepth = surfaceDepth + 1;
                                }
                                state = 'dark-card';
                            } else {
                                decls.push('background-color:rgba(255,255,255,0.065) !important');
                                nextSurfaceDepth = surfaceDepth + 1;
                                state = 'dark-card';
                            }
                        } else if (bgLum < 0.08 && bgHsl.chroma < 0.06 && tag !== 'A' && tag !== 'BUTTON' && tag !== 'PRE' && tag !== 'CODE' && tag !== 'KBD' && !(tag === 'TD' && el.querySelector('a') && (el.textContent || '').trim().length < 40)) {
                            // Flat neutral dark-grey canvas (e.g. #202124 / #1c1c1e from iOS/Gmail dark-mode forwards):
                            // blend cleanly into the Glass surface and still rescue any dark text/links inside
                            decls.push('background-color:transparent !important');
                            state = 'dark-card';
                        } else {
                            // Author's intentional dark or saturated color background (buttons, headers, badges)
                            state = 'preserved';
                            // Give very dark CTA buttons crisp separation on the dark glass surface
                            if (parentState === 'dark-card' && bgLum < 0.08 && (tag === 'A' || tag === 'BUTTON' || (tag === 'TD' && el.querySelector('a')))) {
                                if (tag === 'A' || tag === 'BUTTON') {
                                    decls.push('background-color:color-mix(in srgb, var(--g-accent) 52%, rgb(' + Math.round(bg.r) + ',' + Math.round(bg.g) + ',' + Math.round(bg.b) + ')) !important');
                                    decls.push('box-shadow:inset 0 1px 0 rgba(255,255,255,0.22), 0 0 0 1px rgba(255,255,255,0.16), 0 6px 16px rgba(0,0,0,0.28) !important');
                                } else {
                                    decls.push('box-shadow:inset 0 0 0 1px rgba(255,255,255,0.18) !important');
                                }
                            }
                        }
                    }
                }

                // 2. Foreground text color (only on adapted dark-card surfaces)
                if (state === 'dark-card') {
                    var fg = parseColor(cs.color);
                    if (fg && fg.a > 0.1) {
                        var fgLum = luminance(fg);
                        var fgHsl = rgbToHsl(fg);
                        if (fgLum < 0.50) {
                            if (tag === 'A') {
                                if (fgHsl.chroma < 0.16) {
                                    decls.push('color:hsl(from var(--g-accent) h calc(s * 1.45) 74%) !important');
                                } else {
                                    var linkL = (fgHsl.h >= 205 && fgHsl.h <= 265) ? 76 : 72;
                                    decls.push('color:hsl(' + fgHsl.h + ',' + Math.round(Math.min(fgHsl.s * 100, 86)) + '%,' + linkL + '%) !important');
                                }
                            } else if (fgHsl.chroma < 0.18) {
                                // Neutral black/navy/charcoal/grey hierarchy
                                if (fgLum < 0.06) {
                                    decls.push('color:#eef3f1 !important');
                                } else if (fgLum < 0.18) {
                                    decls.push('color:#c5d0cc !important');
                                } else {
                                    decls.push('color:#96a6a0 !important');
                                }
                            } else {
                                // Preserve intentional semantic hue (brand blue, green, red, etc.) with high dark-mode readability
                                var txtL = (fgHsl.h >= 205 && fgHsl.h <= 265) ? 76 : 72;
                                decls.push('color:hsl(' + fgHsl.h + ',' + Math.round(Math.min(fgHsl.s * 100, 82)) + '%,' + txtL + '%) !important');
                            }
                        }
                    }

                    // 3. Soften harsh light/dark neutral borders on tables and dividers
                    var sides = ['Top', 'Right', 'Bottom', 'Left'];
                    for (var s = 0; s < sides.length; s++) {
                        var side = sides[s];
                        var bw = parseFloat(cs['border' + side + 'Width']) || 0;
                        var bs = cs['border' + side + 'Style'];
                        if (bw > 0 && bs && bs !== 'none') {
                            var bc = parseColor(cs['border' + side + 'Color']);
                            if (bc && bc.a > 0.1) {
                                var bcHsl = rgbToHsl(bc);
                                var bcLum = luminance(bc);
                                if (bcHsl.chroma < 0.16 && (bcLum > 0.55 || bcLum < 0.15)) {
                                    decls.push('border-' + side.toLowerCase() + '-color:rgba(255,255,255,0.14) !important');
                                }
                            }
                        }
                    }
                }

                if (decls.length > 0) {
                    var gid = String(++idSeq);
                    el.setAttribute('data-gm', gid);
                    var sel = el === part
                        ? partPrefix + '[data-gm="' + gid + '"]'
                        : partPrefix + ' [data-gm="' + gid + '"]';
                    rules.push(sel + '{' + decls.join(';') + '}');
                }

                for (var cIdx = 0; cIdx < el.children.length; cIdx++) {
                    walk(el.children[cIdx], state, depth + 1, nextSurfaceDepth);
                }
            }

            walk(rcmBody, 'dark-card', 0, 0);
        });

        if (rules.length > 0) {
            var styleEl = document.getElementById('glass-mail-dark-style');
            if (!styleEl) {
                styleEl = document.createElement('style');
                styleEl.id = 'glass-mail-dark-style';
                document.head.appendChild(styleEl);
            }
            styleEl.textContent = rules.join('\n');
        }
    }

    function enhanceHtmlParts() {
        var parts = Array.prototype.slice.call(document.querySelectorAll('#messagebody .message-htmlpart'));
        if (!parts.length) { return; }

        // Collect email-embedded @media (prefers-color-scheme: dark) rules so Original (Paper) mode can pause them cleanly
        collectEmailDarkMedia(parts);

        // Measure in original rendering first (synchronously, zero visible flicker)
        var wasDark = document.documentElement.classList.contains('glass-mail-dark');
        document.documentElement.classList.remove('glass-mail-dark');
        toggleEmailDarkMedia(false);
        parts.forEach(function (p) { p.classList.add('glass-measuring'); });

        var isDarkUi = document.documentElement.classList.contains('dark-mode');
        // Run dark analysis first (its rules are scoped to .glass-mail-dark, currently off, so DOM stays unmodified)
        if (isDarkUi) { buildDarkRules(parts); }
        buildLightRescueRules(parts);

        parts.forEach(function (p) {
            detectFullBleed(p, p.querySelector('.rcmBody') || p);
        });

        parts.forEach(function (p) { p.classList.remove('glass-measuring'); });
        if (wasDark) { document.documentElement.classList.add('glass-mail-dark'); }
        // Keep email-embedded @media (prefers-color-scheme: dark) paused in both modes so
        // Dark Glass uses consistent theme adaptation and Original Paper stays authentically light
        toggleEmailDarkMedia(false);

        // Always provide the 1-click "Original / Dark" toggle chip in dark mode for HTML emails
        if (isDarkUi) {
            var links = document.querySelector('#message-header .header-links');
            if (links && !links.querySelector('a.glass-mail-toggle')) {
                var btn = document.createElement('a');
                btn.href = '#glass-mail-theme';
                btn.className = 'glass-mail-toggle';
                btn.setAttribute('role', 'button');
                btn.addEventListener('click', function (e) {
                    e.preventDefault();
                    var next = document.documentElement.classList.contains('glass-mail-dark') ? 'paper' : 'dark';
                    mailOverride = next;
                    applyMailMode(document, next);
                });
                links.appendChild(btn);
                applyMailMode(document, document.documentElement.classList.contains('glass-mail-dark') ? 'dark' : 'paper');
            }
        }
    }

    function enhanceCompose() {
        var bodyContainer = document.getElementById('composebodycontainer') || document.querySelector('.html-editor');
        if (!bodyContainer) { return; }

        function bindFrames() {
            var c = load();
            var mode = mailOverride || c.mailTheme;
            var iframes = document.querySelectorAll('iframe.tox-edit-area__iframe, iframe#composebody_ifr');
            for (var i = 0; i < iframes.length; i++) {
                var ifr = iframes[i];
                if (!ifr.dataset.glassBound) {
                    ifr.dataset.glassBound = '1';
                    ifr.addEventListener('load', function () {
                        var cur = load();
                        syncEditorFrames(document, cur, mailOverride || cur.mailTheme);
                    });
                }
            }
            syncEditorFrames(document, c, mode);
        }

        bindFrames();

        // TinyMCE mounts its iframe asynchronously after DOMContentLoaded and may remount on format toggle
        if (window.MutationObserver) {
            new MutationObserver(bindFrames).observe(bodyContainer, { childList: true, subtree: true });
            new MutationObserver(function () {
                var cur = load();
                syncEditorFrames(document, cur, mailOverride || cur.mailTheme);
            }).observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style'] });
        }

        // Add 1-click Original / Dark toggle pill in the compose footer bar (dark mode only)
        if (document.documentElement.classList.contains('dark-mode')) {
            var footer = document.querySelector('#compose-content > .formbuttons');
            if (footer && !footer.querySelector('a.glass-compose-toggle')) {
                var right = footer.querySelector('.float-right');
                if (!right) {
                    right = document.createElement('div');
                    right.className = 'float-right';
                    footer.appendChild(right);
                }
                var btn = document.createElement('a');
                btn.href = '#glass-compose-theme';
                btn.className = 'glass-compose-toggle';
                btn.setAttribute('role', 'button');
                btn.addEventListener('click', function (e) {
                    e.preventDefault();
                    var next = document.documentElement.classList.contains('glass-mail-dark') ? 'paper' : 'dark';
                    mailOverride = next;
                    applyMailMode(document, next);
                });
                right.insertBefore(btn, right.firstChild);
                updateToggleButton(btn, document.documentElement.classList.contains('glass-mail-dark'));
            }
        }
    }

    function enhanceOpenMail() {
        if (document.getElementById('message-header')) {
            enhanceHeader();
            enhanceHtmlParts();
        }
        enhanceCompose();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', enhanceOpenMail);
    } else {
        enhanceOpenMail();
    }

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
        var themeButtons = {};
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

        function syncThemeButtons() {
            ['dark', 'paper'].forEach(function (val) {
                var b = themeButtons[val];
                if (!b) { return; }
                var active = c.mailTheme === val;
                b.style.background = active ? 'var(--g-accent)' : 'transparent';
                b.style.color = active ? '#fff' : 'inherit';
                b.style.borderColor = active ? 'transparent' : 'rgba(255,255,255,.25)';
                b.style.fontWeight = active ? 'bold' : 'normal';
            });
        }

        function mailThemeRow() {
            var wrap = el(doc, 'div', { style: 'display:flex;gap:8px;flex-wrap:wrap;' });
            [
                { val: 'dark', label: t('mailDark') },
                { val: 'paper', label: t('mailPaper') }
            ].forEach(function (opt) {
                var b = el(doc, 'button', {
                    type: 'button',
                    text: opt.label,
                    style: 'padding:6px 14px;border-radius:10px;border:1px solid rgba(255,255,255,.25);cursor:pointer;'
                });
                b.addEventListener('click', function () {
                    c.mailTheme = opt.val;
                    syncThemeButtons();
                    notify();
                });
                themeButtons[opt.val] = b;
                wrap.appendChild(b);
            });
            syncThemeButtons();
            return row(t('mailTheme'), wrap);
        }

        function sync() {
            Object.keys(inputs).forEach(function (k) {
                inputs[k].input.value = c[k];
                inputs[k].code.textContent = c[k] + (inputs[k].unit || '');
            });
            syncThemeButtons();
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
        body.appendChild(mailThemeRow());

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
