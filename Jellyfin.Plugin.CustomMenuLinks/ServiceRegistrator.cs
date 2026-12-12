using Jellyfin.Plugin.CustomMenuLinks.Services;
using MediaBrowser.Controller;
using MediaBrowser.Controller.Plugins;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.DependencyInjection;

namespace Jellyfin.Plugin.CustomMenuLinks;

public class ServiceRegistrator : IPluginServiceRegistrator
{
    public void RegisterServices(IServiceCollection serviceCollection, IServerApplicationHost applicationHost)
    {
        serviceCollection.AddSingleton<ConfigJsonHook>();

        // Runs in front of Jellyfin's own request pipeline, so it sees /web/config.json before the static file handler.
        serviceCollection.AddTransient<IStartupFilter, ConfigJsonStartupFilter>();
    }
}
