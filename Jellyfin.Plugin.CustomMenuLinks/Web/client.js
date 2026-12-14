/*
 * Custom Menu Links: shows a link's image in place of its Material icon in the web client's menus, and (if set)
 * shows the links in the same group as Home and Favorites, keeps them out of the top bar unless asked, and adds them
 * to the menu that KefinTweaks' desktop menu button builds.
 * The links themselves come from config.json, which Jellyfin's own menu code draws; this script only adds a
 * stylesheet. It never adds, removes or changes elements in the menu, so other scripts and themes that redraw
 * the menu can't make the image blink, and the image is there the moment Jellyfin draws the link.
 */
(function () {
    'use strict';
    if (window.__customMenuLinks) return;
    window.__customMenuLinks = true;

    var me = document.currentScript || document.querySelector('script[data-custom-menu-links]');
    var src = me && me.src ? me.src : '';
    var at = src.indexOf('/CustomMenuLinks/client.js');
    var base = at >= 0 ? src.substring(0, at) : '';
    var STORE = 'customMenuLinks.mask.v1:';
    var style = null;
    var links = [];
    var join = false;
    var showInHeader = false;
    var masks = {};

    function resolve(url) {
        return url.indexOf('CustomMenuLinks/Images/') === 0 ? base + '/' + url : url;
    }

    // A value for a CSS string: quoted, with quotes, backslashes and line breaks escaped.
    function cssString(s) {
        return '"' + String(s).replace(/[\\"]/g, '\\$&').replace(/[\r\n\f]/g, ' ') + '"';
    }

    function cssUrl(u) {
        return 'url(' + cssString(u) + ')';
    }

    // Jellyfin's icon inside a link: the classic drawer's icon span, the newer layout's list icon and its top bar
    // button icon. The image is drawn as the icon's background (or as a mask filled with the text colour), and the
    // icon's own glyph is hidden.
    function rules(link) {
        var a = 'a[href=' + cssString(link.Url) + ']';
        var icon = [
            a + ' .navMenuOptionIcon',
            a + ' .MuiListItemIcon-root > .material-icons',
            a + ' .MuiListItemIcon-root > .MuiIcon-root',
            a + ' .MuiListItemIcon-root > .MuiSvgIcon-root',
            a + ' .MuiButton-startIcon > .material-icons',
            a + ' .MuiButton-startIcon > .MuiIcon-root',
            a + ' .MuiButton-startIcon > .MuiSvgIcon-root'
        ].join(',');
        var url = resolve(link.ImageUrl);
        var box = 'display:inline-block!important;width:24px!important;height:24px!important;min-width:24px!important;'
            + 'font-size:0!important;line-height:0!important;overflow:hidden!important;';
        var look;
        if (link.TintImage) {
            var mask = cssUrl(masks[url] || url);
            look = 'background:currentColor!important;'
                + '-webkit-mask:' + mask + ' center/contain no-repeat!important;mask:' + mask + ' center/contain no-repeat!important;';
        } else {
            look = 'background:' + cssUrl(url) + ' center/contain no-repeat!important;color:transparent!important;';
        }
        return icon + '{' + box + look + '}'
            + a + ' .navMenuOptionIcon::before,' + a + ' .navMenuOptionIcon::after{content:none!important;display:none!important;}'
            + a + ' .MuiSvgIcon-root > *{display:none!important;}';
    }

    // The newer layout's sidebar puts menu links in their own list between two dividers. Joining them to the list
    // with Home and Favorites (and anything other add-ons put there) hides the divider and spacing between them.
    function joinRules() {
        if (!join || !links.length) return '';
        var any = ':is(' + links.map(function (l) { return 'a[href=' + cssString(l.Url) + ']'; }).join(',') + ')';
        return 'hr.MuiDivider-root:has(+ .MuiList-root ' + any + '){display:none!important;}'
            + '.MuiList-root:has(' + any + '){padding-top:0!important;}'
            + '.MuiList-root:has(+ hr.MuiDivider-root + .MuiList-root ' + any + '){padding-bottom:0!important;}';
    }

    // The web client also lists menu links as buttons in its top bar. They stay out of it unless asked for.
    function headerRules() {
        if (showInHeader || !links.length) return '';
        return links.map(function (l) {
            return '.MuiAppBar-root a[href=' + cssString(l.Url) + ']{display:none!important;}';
        }).join('\n');
    }

    function render() {
        if (!style) {
            style = document.createElement('style');
            style.setAttribute('data-custom-menu-links', '');
            (document.head || document.documentElement).appendChild(style);
        }
        var css = links.filter(function (l) { return l.ImageUrl; }).map(rules).join('\n') + '\n' + joinRules() + '\n' + headerRules();
        if (style.textContent !== css) style.textContent = css;
    }

    // Redraws an image in one colour while keeping its detail: light parts get the full colour, dark parts a faded one,
    // transparent parts stay clear. A one-colour image (such as a black silhouette) has its whole shape filled in.
    // Resolves with a data URL, or null if the image can't be read (another site that doesn't allow it), when its
    // plain shape is used instead. Same method as the Custom Tabs plugin.
    function tintMask(url) {
        return new Promise(function (done) {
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
        });
    }

    // Tint masks are kept between visits, so a tinted image shows in its final look straight away.
    function storedMask(url) {
        try { return localStorage.getItem(STORE + url); } catch (e) { return null; }
    }

    function storeMask(url, mask) {
        try { localStorage.setItem(STORE + url, mask); } catch (e) { /* storage full or blocked: work it out next time */ }
    }

    // KefinTweaks' desktop menu button ("hamburgerMenu") opens a menu it builds itself, which only has Home, Favorites
    // and the libraries, so Jellyfin's custom links never reach it. Kefin makes that menu fresh each time it opens
    // and removes it when it closes, so the links are added once to each new copy, as it appears.
    var KEFIN = 'data-kefin-desktop-drawer';

    function iconFor(link) {
        var span = document.createElement('span');
        span.setAttribute('aria-hidden', 'true');
        if (link.ImageUrl) {
            var url = resolve(link.ImageUrl);
            span.style.cssText = 'display:inline-block;width:24px;height:24px;';
            if (link.TintImage) {
                var mask = cssUrl(masks[url] || url);
                span.style.background = 'currentColor';
                span.style.webkitMask = mask + ' center/contain no-repeat';
                span.style.mask = mask + ' center/contain no-repeat';
            } else {
                span.style.background = cssUrl(url) + ' center/contain no-repeat';
            }
        } else {
            span.className = 'material-icons';
            span.style.fontSize = '24px';
            span.textContent = /^[a-z0-9_]{1,64}$/.test(link.Icon || '') ? link.Icon : 'link';
        }
        return span;
    }

    function addToKefinDrawer(drawer) {
        if (!links.length || drawer.hasAttribute('data-custom-menu-links')) return;
        var list = drawer.querySelector('ul');
        if (!list) return;
        var items = list.querySelectorAll(':scope > li');
        var template = null;
        for (var i = items.length - 1; i >= 0; i--) {
            if (!items[i].querySelector('h6')) { template = items[i]; break; }
        }
        if (!template) return;
        drawer.setAttribute('data-custom-menu-links', '');
        links.forEach(function (link) {
            var li = template.cloneNode(true);
            var a = li.querySelector('a');
            if (!a) return;
            li.removeAttribute('data-custom-menu-links');
            [li, a].forEach(function (e) {
                e.removeAttribute('aria-current');
                e.classList.remove('Mui-selected', 'navMenuOption-selected');
            });
            a.setAttribute('href', link.Url);
            a.setAttribute('target', '_blank');
            a.setAttribute('rel', 'noopener noreferrer');
            var text = a.querySelector('span:not(.material-icons)') || a.querySelector('p');
            if (text) text.textContent = link.Name;
            var wrap = a.firstElementChild;
            if (wrap) {
                while (wrap.firstChild) wrap.removeChild(wrap.firstChild);
                wrap.appendChild(iconFor(link));
            }
            a.addEventListener('click', function () {
                setTimeout(function () {
                    var backdrop = drawer.querySelector('.MuiBackdrop-root');
                    if (backdrop) backdrop.click();
                }, 0);
            });
            list.appendChild(li);
        });
    }

    function watchKefinDrawer() {
        var existing = document.querySelectorAll('[' + KEFIN + ']');
        for (var i = 0; i < existing.length; i++) addToKefinDrawer(existing[i]);
        // Only the direct children of <body>: that is where Kefin puts its menu.
        new MutationObserver(function (records) {
            records.forEach(function (r) {
                r.addedNodes.forEach(function (n) {
                    if (n.nodeType === 1 && n.hasAttribute && n.hasAttribute(KEFIN)) addToKefinDrawer(n);
                });
            });
        }).observe(document.body, { childList: true });
    }

    fetch(base + '/CustomMenuLinks/Links', { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : []; })
        .then(function (list) {
            // Older versions answered with the list of image links only.
            var all = Array.isArray(list) ? list : (list && Array.isArray(list.Links) ? list.Links : []);
            join = !Array.isArray(list) && !!(list && list.JoinMainSection);
            showInHeader = Array.isArray(list) || !!(list && list.ShowInHeader);
            links = all.filter(function (l) { return l && l.Url; });
            if (!links.length) return;
            var pending = [];
            links.forEach(function (l) {
                if (!l.ImageUrl || !l.TintImage) return;
                var url = resolve(l.ImageUrl);
                var saved = storedMask(url);
                if (saved) masks[url] = saved;
                else pending.push(url);
            });
            render();
            if (document.body) watchKefinDrawer();
            else document.addEventListener('DOMContentLoaded', watchKefinDrawer);
            // Work out new tint masks once, then update the stylesheet (the menu itself is never touched).
            pending.forEach(function (url) {
                tintMask(url).then(function (mask) {
                    if (!mask) return;
                    masks[url] = mask;
                    storeMask(url, mask);
                    render();
                });
            });
        })
        .catch(function () { /* no images: Material icons stay */ });
})();
