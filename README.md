# Custom Menu Links for Jellyfin

> **This plugin is now part of [Tabs and Menus](https://github.com/kylerobi/jellyfin-plugin-tabs-and-menus).** Install that one instead, from the same catalog. At the next restart it brings your links and images over and uninstalls this plugin. This plugin gets no new features.

Adds your own links to the Jellyfin web client, such as a request site, a status page or a help page. They appear in the sidebar menu and, if you choose, in the top bar. You manage them from the Dashboard.

- **Name, icon and address** for each link. Links open in a new tab.
- **Icons:** any [Material icon](https://fonts.google.com/icons?icon.set=Material+Icons) by name (with a picker for common ones), or **upload an image** (PNG, JPEG, GIF, WebP, SVG or ICO, up to 2 MB), or use an image's web address.
- **Match the theme colour:** redraws an image in the menu's text colour, so it follows your theme (and hover and selected states) like Jellyfin's own icons. Its detail is kept: light parts get the full colour, darker parts a fainter shade. Same method as the Custom Tabs plugin.
- **Reorder, hide or delete** links, with a live preview.
- **Survives updates:** nothing in the web client's files is changed, so links stay after container or Jellyfin updates. Links you already put in `config.json` by hand are kept too (can be switched off).

Requires **Jellyfin 12**. No other plugins are needed.

## Ideas for links

- A request site such as Seerr
- A status page, or a page with your server's news
- A help page. [Jellyfin App Guide](https://github.com/kylerobi/jellyfin-plugin-app-guide) makes one with steps for each device, and can add its own link here
- A chat invite or a contact page
- A page inside Jellyfin, by its path, such as `/web/#/home`

## Screenshots

Screenshots are from a stock Jellyfin 12.4 web client with no custom CSS.

Links in the sidebar menu, under Home and Favorites:

![Requests, Server status and Help in the Jellyfin sidebar menu](docs/screenshots/custom-menu-links-sidebar.png)

Links set to **Show in the top bar** (newer layout, wide screen):

![Custom links in the Jellyfin top bar](docs/screenshots/custom-menu-links-top-bar.png)

The settings page (Dashboard → Custom Menu Links):

![Custom Menu Links settings page](docs/screenshots/custom-menu-links-settings.png)

## Install

1. In Jellyfin, open **Dashboard → Plugins → Repositories** (Catalog → ⚙ on some versions) and add:
   - Name: `KyleRobi`
   - URL: `https://raw.githubusercontent.com/kylerobi/jellyfin-plugin-repo/main/manifest.json`
2. Install **Custom Menu Links** from the catalog and restart Jellyfin.
3. Open **Dashboard → Custom Menu Links**, add your links and press **Save**. People see them the next time they load or refresh Jellyfin.

## How it works

- Jellyfin's web client reads its sidebar links from the `menuLinks` list in `config.json`. The plugin adds your links to that list as Jellyfin serves the file, so the web client draws them itself, in both the classic and the newer layout (on wide screens the newer layout can also show them in the top bar; that is off by default and can be turned on per link with "Show in the top bar").
- For links with an image, a small script added to the web client draws the image in place of the Material icon with a stylesheet, without changing the menu itself, so it works alongside other web client add-ons. Two links with the same address show the same image.
- Addresses must start with `https://` or `http://`, or be a path on your server such as `/web/#/home`. Links that could run script (`javascript:`) are refused.
- Uploaded images are kept in `plugins/configurations/CustomMenuLinks/images/` and served at `/CustomMenuLinks/Images/<random name>`. Images no link uses any more are deleted when you save.
- **KefinTweaks desktop menu:** if you use KefinTweaks' "hamburgerMenu" button, its menu is built by KefinTweaks and ignores Jellyfin's menu links; the plugin adds your links to it each time it opens.
- Apps with their own interface (Swiftfin, Infuse, TV apps) don't show web client menu links.

## Compatibility

- **Required:** Jellyfin 12 or newer. No other plugin is needed.
- **Optional plugins:** [Jellyfin App Guide](https://github.com/kylerobi/jellyfin-plugin-app-guide) can add a link to its guide here from its own settings. With [KefinTweaks](https://github.com/ranaldsgift/KefinTweaks) installed, the links are also added to its desktop menu button.
- **Tested with:** Jellyfin 12.4 in Docker, in both the classic and the newer layout, on desktop and narrow screens, and together with every other plugin in the KyleRobi catalog at the time (12 plugins). The KefinTweaks menu support was added on request for a real server; it was not part of the Docker tests, so tell me if a link doesn't show there. Not tested: Jellyfin before 12.

## Security

- The links are only sent to signed-in users: without a sign-in, `config.json` has an empty link list and `/CustomMenuLinks/Links` is refused. Every signed-in user gets all links, so don't rely on a hidden address to protect a page.
- Uploaded images can be opened without signing in by anyone who has their exact address, because browsers load images without Jellyfin's sign-in. The addresses are long and random.
- Changing the links and uploading images need an administrator. Uploaded images are limited in size and type and kept in the plugin's own folder; unused ones are deleted when you save.
- The plugin changes `config.json` and the web client's `index.html` as they are served. If it can't do that, it serves the files unchanged.
- It makes no requests to other servers.

## Troubleshooting

- **A new link doesn't show:** refresh the page. In a phone app or an installed web app, close it fully and open it again.
- **An icon shows as text or is blank:** the name must match a [Material icon](https://fonts.google.com/icons?icon.set=Material+Icons) exactly, in lowercase with underscores, such as `live_tv`.
- **A link shows on the web but not on a TV:** apps with their own interface don't read these links.
- **Two links show the same image:** they have the same address. Add something to one of them, such as `?2` at the end.
- **Everyone sees every link:** links can't be limited to certain users, so don't put keys or passwords in them.

## Updating and uninstalling

- Updates show up in the plugin catalog, and Jellyfin's **Update Plugins** scheduled task can install them for you. Restart Jellyfin after an update.
- To try new versions early, also add `https://raw.githubusercontent.com/kylerobi/jellyfin-plugin-repo/main/manifest-beta.json` as a second repository named `KyleRobi Beta`. Beta versions can have bugs; the next full release replaces them.
- Uninstalling the plugin and restarting Jellyfin removes the links from the menu. Nothing in the web client's files needs undoing. Uploaded images stay in `plugins/configurations/CustomMenuLinks/` until you delete that folder.

## Building

```sh
./build.sh            # with Docker
# or, with the .NET 10 SDK:
dotnet publish Jellyfin.Plugin.CustomMenuLinks/Jellyfin.Plugin.CustomMenuLinks.csproj -c Release -o dist
```
