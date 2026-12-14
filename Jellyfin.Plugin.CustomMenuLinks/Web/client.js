/*
 * Custom Menu Links: puts a link's image in place of its Material icon in the web client's sidebar menu.
 * The links themselves come from config.json, which Jellyfin's own menu code shows; this script only swaps icons.
 */
(function () {
    'use strict';
    if (window.__customMenuLinks) return;
    window.__customMenuLinks = true;

    var me = document.currentScript || document.querySelector('script[data-custom-menu-links]');
    var src = me && me.src ? me.src : '';
    var at = src.indexOf('/CustomMenuLinks/client.js');
    var base = at >= 0 ? src.substring(0, at) : '';
    var links = [];

    function resolve(url) {
        return url.indexOf('CustomMenuLinks/Images/') === 0 ? base + '/' + url : url;
    }

    function addStyle() {
        var css = ''
            + '.cmlIcon{display:inline-block;width:24px;height:24px;flex:0 0 24px;vertical-align:middle;}'
            + 'img.cmlIcon{object-fit:contain;}'
            + '.cmlMask{background-color:currentColor;-webkit-mask:var(--cml-mask) center/contain no-repeat;mask:var(--cml-mask) center/contain no-repeat;}'
            + '.navMenuOption>.cmlIcon{margin-right:1.4em;}'
            + '.cmlHidden,.cmlIcon~.navMenuOptionIcon,.cmlIcon~.material-icons,.cmlIcon~.MuiIcon-root,.cmlIcon~.MuiSvgIcon-root{display:none!important;}';
        var style = document.createElement('style');
        style.setAttribute('data-custom-menu-links', '');
        style.textContent = css;
        document.head.appendChild(style);
    }

    // Redraws an image in one colour while keeping its detail: light parts get the full colour, dark parts a faded one,
    // transparent parts stay clear. A one-colour image (such as a black silhouette) has its whole shape filled in.
    // Resolves with a data URL, or null if the image can't be read (another site that doesn't allow it), when its
    // plain shape is used instead. Same method as the Custom Tabs plugin.
    var maskCache = {};
    var maskDone = {};
    function tintMask(url) {
        if (maskCache[url]) return maskCache[url];
        maskCache[url] = new Promise(function (done) {
            var img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = function () {
                try {
                    var max = 128;
                    var nw = img.naturalWidth || max, nh = img.naturalHeight || max;
                    var scale = Math.min(1, max / Math.max(nw, nh)) || 1;
                    var w = Math.max(1, Math.round(nw * scale)), h = Math.max(1, Math.round(nh * scale));
                    var canvas = document.createElement('canvas');
                    canvas.width = w;
                    canvas.height = h;
                    var ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, w, h);
                    var image = ctx.getImageData(0, 0, w, h);
                    var px = image.data, levels = [], i;
                    for (i = 0; i < px.length; i += 4) {
                        if (px[i + 3] > 25) levels.push((0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]) / 255);
                    }
                    if (!levels.length) { done(null); return; }
                    levels.sort(function (a, b) { return a - b; });
                    var low = levels[Math.floor(levels.length * 0.02)];
                    var high = levels[Math.floor(levels.length * 0.98)];
                    var range = high - low;
                    var detailed = range > 0.12;
                    for (i = 0; i < px.length; i += 4) {
                        var strength = 1;
                        if (detailed) {
                            var level = (0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]) / 255;
                            strength = 0.28 + 0.72 * Math.min(1, Math.max(0, (level - low) / range));
                        }
                        px[i + 3] = Math.round(px[i + 3] * strength);
                        px[i] = px[i + 1] = px[i + 2] = 0;
                    }
                    ctx.putImageData(image, 0, 0);
                    done(canvas.toDataURL('image/png'));
                } catch (e) {
                    done(null);
                }
            };
            img.onerror = function () { done(null); };
            img.src = url;
        }).then(function (mask) {
            maskDone[url] = mask || url;
            return mask;
        });
        return maskCache[url];
    }

    function buildIcon(link) {
        var url = resolve(link.ImageUrl);
        if (link.TintImage) {
            var span = document.createElement('span');
            span.className = 'cmlIcon cmlMask';
            span.setAttribute('aria-hidden', 'true');
            if (maskDone[url]) {
                // Already worked out: show it straight away, so a redrawn menu doesn't blink.
                span.style.setProperty('--cml-mask', 'url("' + maskDone[url].replace(/"/g, '%22') + '")');
                return span;
            }
            span.style.visibility = 'hidden';
            tintMask(url).then(function (mask) {
                span.style.setProperty('--cml-mask', 'url("' + (mask || url).replace(/"/g, '%22') + '")');
                span.style.visibility = '';
            });
            return span;
        }
        var img = document.createElement('img');
        img.className = 'cmlIcon';
        img.alt = '';
        img.src = url;
        return img;
    }

    function textOf(a) {
        return (a.textContent || '').replace(/\s+/g, ' ').trim();
    }

    // The icon element Jellyfin drew for a menu link: the classic sidebar's icon span, or the newer layout's
    // (Material UI) list icon.
    function iconOf(a) {
        var legacy = a.querySelector('.navMenuOptionIcon:not(.cmlIcon)');
        if (legacy) return { holder: a, icon: legacy };
        var mui = a.querySelector('.MuiListItemIcon-root');
        if (mui) return { holder: mui, icon: mui.querySelector(':scope > :not(.cmlIcon)') };
        var any = a.querySelector('.material-icons:not(.cmlIcon), .MuiIcon-root, .MuiSvgIcon-root');
        return any ? { holder: any.parentNode, icon: any } : null;
    }

    function apply() {
        if (!links.length) return;
        var anchors = document.querySelectorAll('a[href]');
        for (var i = 0; i < anchors.length; i++) {
            var a = anchors[i];
            var href = a.getAttribute('href');
            for (var j = 0; j < links.length; j++) {
                var link = links[j];
                if (href !== link.Url) continue;
                var text = textOf(a);
                if (text.indexOf(link.Name) < 0) continue;
                var sig = link.ImageUrl + '|' + (link.TintImage ? 't' : '');
                var found = iconOf(a);
                if (!found || !found.icon) break;
                // Only touch the page when something is missing. Other scripts and themes that redraw the menu
                // (or reset its classes) would otherwise trigger a rebuild on every change, which made the image blink.
                // The stylesheet hides Jellyfin's icon next to ours. Only an unknown kind of icon needs a class for it.
                if (!found.icon.matches('.navMenuOptionIcon, .material-icons, .MuiIcon-root, .MuiSvgIcon-root') && !found.icon.classList.contains('cmlHidden')) {
                    found.icon.classList.add('cmlHidden');
                }
                var mine = found.holder.querySelector(':scope > .cmlIcon');
                if (mine && mine.getAttribute('data-cml') === sig) break;
                if (mine) mine.remove();
                var made = buildIcon(link);
                made.setAttribute('data-cml', sig);
                found.holder.insertBefore(made, found.icon);
                break;
            }
        }
    }

    var queued = false;
    function schedule() {
        if (queued) return;
        queued = true;
        requestAnimationFrame(function () { queued = false; apply(); });
    }

    function start() {
        addStyle();
        apply();
        new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
    }

    fetch(base + '/CustomMenuLinks/Links', { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : []; })
        .then(function (list) {
            links = Array.isArray(list) ? list : [];
            if (!links.length) return;
            if (document.body) start();
            else document.addEventListener('DOMContentLoaded', start);
        })
        .catch(function () { /* no images, Material icons stay */ });
})();
