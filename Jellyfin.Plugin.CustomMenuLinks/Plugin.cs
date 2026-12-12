using Jellyfin.Plugin.CustomMenuLinks.Configuration;
using MediaBrowser.Common.Configuration;
using MediaBrowser.Common.Plugins;
using MediaBrowser.Model.Plugins;
using MediaBrowser.Model.Serialization;

namespace Jellyfin.Plugin.CustomMenuLinks;

/// <summary>
/// Adds the administrator's own links to the web client's sidebar menu. The links are kept in the plugin's settings and
/// added to the web client's config.json as it is served, so they survive container updates.
/// </summary>
public class Plugin : BasePlugin<PluginConfiguration>, IHasWebPages
{
    public const string PluginGuid = "54c0f82b-0b23-424e-9a7f-c8430682c172";

    public Plugin(IApplicationPaths applicationPaths, IXmlSerializer xmlSerializer)
        : base(applicationPaths, xmlSerializer)
    {
        Instance = this;
    }

    public static Plugin? Instance { get; private set; }

    /// <summary>Saving the settings also deletes uploaded images that no link uses any more.</summary>
    public override void UpdateConfiguration(BasePluginConfiguration configuration)
    {
        base.UpdateConfiguration(configuration);
        try
        {
            Services.ImageStore.DeleteUnreferenced(Configuration.Links.Select(l => l.ImageUrl ?? string.Empty));
        }
        catch (IOException)
        {
            // Left for the next save.
        }
        catch (UnauthorizedAccessException)
        {
            // Left for the next save.
        }
    }

    public override string Name => "Custom Menu Links";

    public override string Description => "Adds your own links (name, icon and address) to the sidebar menu of the Jellyfin web client.";

    public override Guid Id => Guid.Parse(PluginGuid);

    public IEnumerable<PluginPageInfo> GetPages()
    {
        return new[]
        {
            new PluginPageInfo
            {
                Name = Name,
                DisplayName = "Custom Menu Links",
                EmbeddedResourcePath = $"{GetType().Namespace}.Web.configPage.html",
                EnableInMainMenu = true,
                MenuIcon = "link"
            }
        };
    }
}
