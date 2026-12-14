# Custom Menu Links for Jellyfin

Adds your own links to the sidebar menu of the Jellyfin web client, managed from the dashboard.

- **Name, icon and address** for each link. Links open in a new tab.
- **Icons:** any [Material icon](https://fonts.google.com/icons?icon.set=Material+Icons) by name (with a picker for common ones), or **upload an image** (PNG, JPEG, GIF, WebP, SVG or ICO, up to 2 MB), or use an image's web address.
- **Match the theme colour:** redraws an image in the menu's text colour, so it follows your theme (and hover and selected states) like Jellyfin's own icons. Its detail is kept: light parts get the full colour, darker parts a fainter shade. Same method as the Custom Tabs plugin.
- **Reorder, hide or delete** links, with a live preview.
- **Join the main section:** on by default, links sit in the same group as Home and Favorites instead of a separate section between dividers (newer layout). Untick it to keep them in their own section.
- **Top bar, per link:** off by default. Tick **Show in the top bar** on a link to also show it in the newer layout's top bar on wide screens.
- **Survives updates:** nothing in the web client's files is changed, so links stay after container or Jellyfin updates. Links you already put in `config.json` by hand are kept too (can be switched off).

Requires **Jellyfin 12**. No other plugins are needed. KefinTweaks' desktop menu is supported too (see below).

> **Beta status:** this plugin is currently only in the **KyleRobi Beta** catalog (`https://raw.githubusercontent.com/kylerobi/jellyfin-plugin-repo/main/manifest-beta.json`). Join the main section, the per-link top bar option and the KefinTweaks desktop menu support are in beta builds from 0.1.0.107 onwards.

## Screenshots

Links shown in the web client's top bar (newer layout, wide screen, with **Show in the top bar** ticked):

![Custom links in the Jellyfin top bar](docs/screenshots/custom-menu-links-top-bar.png)

The settings page (Dashboard → Custom Menu Links):

![Custom Menu Links settings page](docs/screenshots/custom-menu-links-settings.png)

## Install

1. In Jellyfin, open **Dashboard → Plugins → Repositories** (Catalog → ⚙ on some versions) and add the beta catalog (until the plugin reaches the main one):
   - Name: `KyleRobi Beta`
   - URL: `https://raw.githubusercontent.com/kylerobi/jellyfin-plugin-repo/main/manifest-beta.json`
2. Install **Custom Menu Links** from the catalog and restart Jellyfin.
3. Open **Dashboard → Custom Menu Links**, add your links and press **Save**. People see them the next time they load or refresh Jellyfin.

## How it works

- Jellyfin's web client reads its sidebar links from the `menuLinks` list in `config.json`. The plugin adds your links to that list as Jellyfin serves the file, so the web client draws them itself, in both the classic and the newer layout (on wide screens the newer layout can also show them in the top bar; that is off by default and can be turned on per link with "Show in the top bar").
- For links with an image, a small script added to the web client draws the image in place of the Material icon with a stylesheet, without changing the menu itself, so it works alongside other web client add-ons. Two links with the same address show the same image.
- Addresses must start with `https://` or `http://`, or be a path on your server such as `/web/#/home`. Links that could run script (`javascript:`) are refused.
- Uploaded images are kept in `plugins/configurations/CustomMenuLinks/images/` and served at `/CustomMenuLinks/Images/<random name>`. Images no link uses any more are deleted when you save.
- **KefinTweaks desktop menu:** if you use KefinTweaks' "hamburgerMenu" button, its menu is built by KefinTweaks and ignores Jellyfin's menu links; the plugin adds your links to it each time it opens.
- Apps with their own interface (Swiftfin, Infuse, TV apps) don't show web client menu links.

## Building

```sh
./build.sh            # with Docker
# or, with the .NET 10 SDK:
dotnet publish Jellyfin.Plugin.CustomMenuLinks/Jellyfin.Plugin.CustomMenuLinks.csproj -c Release -o dist
```
