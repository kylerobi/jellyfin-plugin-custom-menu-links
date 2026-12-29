# Working on this repository

Jellyfin plugin (C#, `Jellyfin.Plugin.CustomMenuLinks/`) that adds the administrator's own links (name, Material icon or uploaded image, address) to the web client's sidebar menu, managed from a Dashboard page. Targets **Jellyfin 12 / .NET 10 only**. See README.md for setup and behaviour.

## How it hooks into Jellyfin

- `ConfigJsonHook` is registered as an `IStartupFilter`, so it runs before Jellyfin's `app.Map(baseUrl)`: request paths still include the base URL.
- It rewrites `menuLinks` in `/web/config.json` (the web client draws those natively, in both layouts) and adds `client.js` to `/web/` and `/web/index.html`. Both strip `Accept-Encoding` and cache headers so the file can be edited; any failure must serve the file unchanged.
- `client.js` reads `/CustomMenuLinks/Links` (links with an image) and adds one stylesheet that draws each image as the background (or, for "Match the theme colour", a `currentColor` mask) of Jellyfin's own icon in `a[href="<url>"]`: `.navMenuOptionIcon` in the classic drawer, MUI list and button icons in the newer layout and its top bar. It also hides the links' buttons in the top bar (`.MuiAppBar-root a[href=...]`) unless that link's own `ShowInHeader` is on (per link, default off), and joins them to the Home/Favorites list when `JoinMainSection` is on. KefinTweaks' desktop menu button ("hamburgerMenu") builds its own menu (Home, Favorites, libraries only, a fresh `[data-kefin-desktop-drawer]` appended to body on each open and removed on close, never reading menuLinks), so `client.js` watches direct children of body and adds the links to each new copy once (`addToKefinDrawer`; the only place it adds elements). It must never add or change elements in Jellyfin's own menu: other add-ons on the maintainer's server redraw the menu, and DOM changes made the image flicker (fixed in 0.1.0.105). Tint masks are cached in localStorage.
- Links are for signed-in users only. The hook empties `menuLinks` in `config.json` unless the request has a valid token, and `/CustomMenuLinks/Links` is `[Authorize]`. The web client asks for `config.json` (by XMLHttpRequest) without a token, so `client.js` runs before its scripts and adds it. The client reads the file once per page load; `client.js` remembers the `menuLinks` arrays it got (through `Response.prototype.json`) and fills or empties them in place on sign-in and sign-out. Its own requests must not go through that wrapper.
- Uploaded images: `ImageStore` (copied from Custom Tabs), files in `plugins/configurations/CustomMenuLinks/images/`, unused ones deleted on save (`Plugin.UpdateConfiguration`). The theme-colour tint (`tintMask`) is the same as Custom Tabs'.

## Test builds before pull requests

The maintainer tests every change from the **KyleRobi Beta** catalog, not zip files:

1. Commit the change on the working branch and push it. **Don't open a PR yet.**
2. Push the same commit to the `beta` branch (main + the change). The `beta` job publishes a pre-release tagged `beta-<version>` and adds it to `manifest-beta.json` on main, which the KyleRobi Beta catalog reads. Tell the maintainer the version number and what to test.
3. Open the PR only after the maintainer confirms the build works.

Test builds are numbered `<latest release>.<100 + commit count>` (`0.1.0.<n>` before the first release), so the next real release always replaces them.

## Testing

- Docker: `jellyfin/jellyfin:latest` (12.x) with the DLL in `/config/plugins/CustomMenuLinks_<v>/`. Finish the startup wizard with `POST /Startup/Configuration`, `/Startup/User`, `/Startup/Complete`.
- Drive the Dashboard page with Playwright after signing in at `/web/#/login` (`#txtManualName`, `#txtManualPassword`, `.manualLoginForm button[type=submit]`); the page is `/web/#/configurationpage?name=Custom%20Menu%20Links`.
- Check both layouts: `localStorage.layout` = `desktop` (classic drawer) and `experimental`; on narrow screens open the drawer from the top-left button.
- Jellyfin 12's API needs `Authorization: MediaBrowser ... Token="..."` (X-Emby-Token returns 401).

## Releases

- Releases happen after the PR is merged, from the latest `main`. Claude publishes them with the **Publish release** button, but only after asking the maintainer and getting a yes each time:
  `gh api -X POST repos/kylerobi/jellyfin-plugin-custom-menu-links/actions/workflows/build.yml/dispatches -f ref=main -f 'inputs[release_version]=X.Y.Z' -f 'inputs[changelog]=What changed, for people updating'`
  (or Actions → Build → Run workflow on `main`). The workflow creates the `vX.Y.Z` tag and release, then updates `manifest.json`.
- Don't delete or recreate a release after the workflow has run: the zip is attached to the original release, so a recreated one has no download and Jellyfin fails to install it.
- The release job refuses tags that aren't the latest commit on `main`, checks the uploaded zip, then commits the new version to `manifest.json` on `main`. Never edit `manifest.json` by hand except to remove a broken entry or reword a version's `changelog`.
- A release's version can't be reused. If a release goes wrong, release the next version.

## Changelogs

Jellyfin shows each version's `changelog` in its plugin catalog, so people can see why they should update. Write it for them: what changed or got fixed, in plain words, not how the code changed.
- **Release:** pass `inputs[changelog]` to the Publish release button. Left blank, `scripts/changelog.py` lists the commits since the last release that changed the plugin's source (docs, workflow and manifest commits are left out).
- **Beta:** the commits on `beta` that aren't on `main` yet are listed the same way.
- A commit whose subject doesn't suit users can carry its own text as one or more `Changelog: ...` lines in its message; `Changelog: none` leaves it out.
