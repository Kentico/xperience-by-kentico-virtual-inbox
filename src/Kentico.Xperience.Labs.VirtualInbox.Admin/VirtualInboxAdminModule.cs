using Kentico.Xperience.Admin.Base;
using Kentico.Xperience.Labs.VirtualInbox.Admin;

[assembly: CMS.RegisterModule(typeof(VirtualInboxAdminModule))]

namespace Kentico.Xperience.Labs.VirtualInbox.Admin;

internal class VirtualInboxAdminModule : AdminModule
{
    public VirtualInboxAdminModule()
        : base("Kentico.Xperience.Labs.VirtualInbox.Admin")
    {
    }

    protected override void OnInit()
    {
        base.OnInit();

        // Makes the module accessible to the admin UI
        // Must match AdminOrgName/ProjectName in the .csproj and orgName/projectName in Client/webpack.config.js
        RegisterClientModule("kentico", "xperience-labs-virtual-inbox-admin");
    }
}
