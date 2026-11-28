using CMS.EmailEngine;

using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Kentico.Xperience.Labs.VirtualInbox.Tests;

public class VirtualInboxServiceCollectionExtensionsTests
{
    [Test]
    public void AddVirtualInboxClient_Returns_Same_ServiceCollection()
    {
        var services = new ServiceCollection();

        var result = services.AddVirtualInboxClient(BuildConfiguration(enabled: false));

        Assert.That(result, Is.SameAs(services));
    }

    [Test]
    public void AddVirtualInboxClient_Enabled_Registers_VirtualInbox_EmailClient()
    {
        var services = new ServiceCollection();

        services.AddVirtualInboxClient(BuildConfiguration(enabled: true));

        var emailClient = services.LastOrDefault(s => s.ServiceType == typeof(IEmailClient));
        Assert.That(emailClient?.ImplementationType, Is.EqualTo(typeof(VirtualInboxEmailClient)));
    }

    [Test]
    public void AddVirtualInboxClient_Disabled_Does_Not_Register_EmailClient()
    {
        var services = new ServiceCollection();

        services.AddVirtualInboxClient(BuildConfiguration(enabled: false));

        Assert.That(services.Any(s => s.ServiceType == typeof(IEmailClient)), Is.False);
    }

    private static IConfiguration BuildConfiguration(bool enabled) =>
        new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                [$"{VirtualInboxOptions.SectionPath}:Enabled"] = enabled.ToString(),
            })
            .Build();
}
