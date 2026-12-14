using MediaBrowser.Model.Plugins;

namespace Jellyfin.Plugin.CustomMenuLinks.Configuration;

public class PluginConfiguration : BasePluginConfiguration
{
    /// <summary>The links, in the order they appear in the menu.</summary>
    public List<MenuLink> Links { get; set; } = new();

    /// <summary>
    /// Also show the links in the web client's top bar (wide screens, newer layout). Off: they only appear in the
    /// sidebar menu.
    /// </summary>
    public bool ShowInHeader { get; set; }

    /// <summary>
    /// Show the links in the same group as Home and Favorites, instead of a separate section between dividers
    /// (the newer layout's sidebar).
    /// </summary>
    public bool JoinMainSection { get; set; } = true;

    /// <summary>Also show links already in the web client's config.json (after this plugin's own).</summary>
    public bool KeepConfigJsonLinks { get; set; } = true;
}

public class MenuLink
{
    /// <summary>Text shown in the menu.</summary>
    public string Name { get; set; } = string.Empty;

    /// <summary>A Material icon name, such as "link" or "movie". Blank shows the default link icon.</summary>
    public string Icon { get; set; } = string.Empty;

    /// <summary>Where the link goes: an http(s) address, or a path on this server such as /web/#/home.</summary>
    public string Url { get; set; } = string.Empty;

    /// <summary>
    /// An image used instead of the Material icon: an uploaded file (CustomMenuLinks/Images/...) or a web address.
    /// </summary>
    public string ImageUrl { get; set; } = string.Empty;

    /// <summary>Redraw the image in the menu's text colour, so it follows the theme like Jellyfin's own icons.</summary>
    public bool TintImage { get; set; }

    /// <summary>Off hides the link without deleting it.</summary>
    public bool Enabled { get; set; } = true;
}
