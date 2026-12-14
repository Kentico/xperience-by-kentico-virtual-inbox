# Usage Guide

> [!NOTE]
> These packages replace the old `Kentico.Xperience.VirtualInbox`, `Kentico.Xperience.VirtualInbox.Admin`, and `Kentico.Xperience.VirtualInbox.MCP` packages (final version 1.4.0). To migrate, swap the package references for `Kentico.Xperience.Labs.VirtualInbox*` and update `using Kentico.Xperience.VirtualInbox` to `using Kentico.Xperience.Labs.VirtualInbox`.

This guide explains how to use the Virtual Inbox integration in an ASP.NET Core application, with an emphasis on MCP setup responsibilities.

## Requirements

- .NET 10 / ASP.NET Core 10
- Xperience by Kentico 32.0.1 or newer

## Upgrading from 3.x to 4.0

1. Update Xperience by Kentico to 32.0.1 or newer; 4.0 does not support older versions. Xperience 32 can break libraries compiled against older versions at run time, so 4.0 is built against 32.0.1.
1. Update all three packages (`Kentico.Xperience.Labs.VirtualInbox`, `.Admin`, `.MCP`) to 4.0 together.
1. Move the settings to the new root key. 4.0 no longer reads `Kentico:VirtualInbox`, so without this change Virtual Inbox stays disabled:

   ```jsonc
   // 3.x
   { "Kentico": { "VirtualInbox": { "Enabled": true } } }
   // 4.0
   { "KenticoLabsVirtualInbox": { "Enabled": true } }
   ```

   Environment variables change the same way: `Kentico__VirtualInbox__Enabled` is now `KenticoLabsVirtualInbox__Enabled`.

Service registration and stored emails are unchanged.

## Upgrading from 2.x to 3.0

Virtual Inbox is meant for pre-production environments only, so 3.0 makes breaking changes instead of keeping compatibility shims:

1. Update Xperience by Kentico to 31.11.0 or newer; 3.0 does not support older versions.
1. Update all three packages (`Kentico.Xperience.Labs.VirtualInbox`, `.Admin`, `.MCP`) to 3.0 together.
1. The module and object type were renamed to the Kentico Labs convention: module `CMS.Integration.VirtualInbox` is now `CMS.Labs.VirtualInbox`, and class `Kentico.VirtualEmail` (object type `kentico.virtualemail`, table `Kentico_VirtualEmail`) is now `KenticoLabsVirtualInbox.VirtualEmail`. On first start, 3.0 renames the module, deletes the old class with its table, and creates the new one. **Emails captured by 2.x are deleted.** Code that uses `VirtualEmailInfo` needs no change; update SQL or repository filters that name the old class or table.
1. If your Continuous Integration `repository.config` excludes the old names, replace them with the new ones.
1. The core package now depends on `Kentico.Xperience.WebApp` instead of `Kentico.Xperience.Core`. Projects that reference it from a non-web class library get the ASP.NET Core shared framework as a dependency; move the registration into the web application if that is a problem.

Service registration (`AddVirtualInboxClient`, `AddVirtualInboxCore`, `WithVirtualInboxTools`), configuration (`Kentico:VirtualInbox`), and stored emails are unchanged.

## Overview

The solution is split into packages with distinct responsibilities:

- `Kentico.Xperience.Labs.VirtualInbox`: core virtual inbox functionality (email capture/storage and related integration services).
- `Kentico.Xperience.Labs.VirtualInbox.Admin`: administration UI.
- `Kentico.Xperience.Labs.VirtualInbox.MCP`: MCP tools for Virtual Inbox data.

## MCP responsibility boundary

For MCP integration, **the host ASP.NET Core application owns MCP server setup**.

The host app is responsible for:

1. Registering and configuring the MCP server in dependency injection.
1. Selecting transport(s) (for example, HTTP transport).
1. Mapping MCP endpoints in the middleware pipeline.
1. Choosing endpoint path(s), environment conditions, and any access restrictions.

The `Kentico.Xperience.Labs.VirtualInbox.MCP` package is responsible only for:

- Contributing Virtual Inbox MCP tools to an existing MCP server builder.
- It does this via `WithVirtualInboxTools(...)`, which internally calls `WithToolsFromAssembly(...)` for the Virtual Inbox MCP assembly.

In other words, this package does **not** automatically create the MCP server or map MCP routes for you.

## Install packages

```powershell
dotnet add package Kentico.Xperience.Labs.VirtualInbox
dotnet add package Kentico.Xperience.Labs.VirtualInbox.Admin
dotnet add package Kentico.Xperience.Labs.VirtualInbox.MCP
```

## Host application setup

### 1) Register services

In `Program.cs`, add Virtual Inbox services and configure MCP server infrastructure in the host app:

```csharp
using Kentico.Xperience.Labs.VirtualInbox;
using Kentico.Xperience.Labs.VirtualInbox.MCP;
using ModelContextProtocol.AspNetCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddVirtualInboxClient(builder.Configuration);

if (builder.Environment.IsDevelopment())
{
    builder.Services
        .AddMcpServer()
        .WithHttpTransport()
        .WithVirtualInboxTools();
}
```

`AddVirtualInboxClient(builder.Configuration)` calls `AddVirtualInboxCore()` internally.

- Use `AddVirtualInboxClient(...)` when you want Virtual Inbox to capture outgoing emails based on `KenticoLabsVirtualInbox:Enabled`.
- Call `AddVirtualInboxCore()` yourself only when you need the Virtual Inbox data model and administration UI support without replacing the default email client.
- `AddVirtualInboxCore()` by itself does **not** enable email capture.

### 2) Map endpoints

Map the MCP endpoint from the host app. The path is chosen by the host app:

```csharp
var app = builder.Build();

// other middleware and Kentico route mapping...

if (app.Environment.IsDevelopment())
{
    app.MapMcp("/mcp");
}
```

### 3) Configure path

In `appsettings.Development.json` (or equivalent environment-specific configuration):

```json
{
  "KenticoLabsVirtualInbox": {
    "Enabled": true
  }
}
```

### 4) (optional) Set email queue load interval in local or CI environments

1. Update the `appsettings.Development.json` file to reduce the maximum time an email sits in Xperience's email queue before it is stored in the Virtual Inbox to improve UI and agent responsiveness.

   ```json
   "EmailQueueOptions": {
     "ArchiveDuration": 14,
     "LoadInterval": 500
   },
   ```

   The default load interval is 60 seconds. The settings above reduce it to 500 milliseconds. Note: setting this value too low in production environments could result in increased database load from increased querying.

1. Configure the `EmailQueueOptions` in your service registration.

   ```csharp
   services.Configure<EmailQueueOptions>(config.GetSection("EmailQueueOptions"))
   ```

### 5) Configure the mcp server in your tool

1. Add your host application's URL and MCP server path (as configured by `app.MapMcp()`) to your AI tool's MCP server config.

   ```json
   {
     "servers": {
       "kentico.docs.mcp": {
         "type": "http",
         "url": "https://docs.kentico.com/mcp"
       },
       "your-app": {
         "type": "http",
         "url": "http://localhost:46659/mcp"
       }
     }
   }
   ```

## Local system email with Mailpit

Virtual Inbox captures emails handled by its configured email client. To also inspect system emails (such as password resets and administration notifications), configure Xperience's system SMTP client to send to a local SMTP sink. The Dancing Goat sample uses Mailpit on `localhost:1025`; its setup command and other sample configuration are in the [Contributing Setup](./Contributing-Setup.md#email).

Register system SMTP options from configuration in `Program.cs`:

```csharp
builder.Services.ConfigureSystemSmtpOptions(
    builder.Configuration.GetSection("SystemSmtpOptions"));
```

Set the Development configuration to the Mailpit SMTP port:

```json
{
  "SystemSmtpOptions": {
    "Server": {
      "Host": "localhost",
      "Port": 1025
    }
  }
}
```

Start Mailpit before running the application. Captured messages are available in its web UI at <http://localhost:8025>. This SMTP configuration is for local development; do not use it as a production mail service.

## Why this design matters

Keeping server setup in the host app gives application developers full control over:

- Environment gating (`Development` only, feature flags, etc.).
- Endpoint paths and routing conventions.
- Transport decisions and MCP composition with tools from multiple libraries.
- Security posture and deployment-specific behavior.

The Virtual Inbox MCP package remains composable and additive: it contributes only its own tools to whichever MCP server the app has already configured.

## MCP Tools Reference

When MCP support is enabled, the following tools are exposed through an HTTP endpoint to enable AI agents and other clients to query captured emails.

### `list_virtual_emails`

Lists Virtual Email records, ordered by send date descending.

**Parameters:**

- `limit` (int, optional): Maximum number of emails to return (1–200, default: 50).
- `status` (string, optional): Filter by exact email status value.
- `channelName` (string, optional): Filter by exact channel name.

**Returns:** Array of `VirtualEmailMcpRecord` objects.

**Example use case:** Retrieve the 10 most recently captured emails to verify email delivery in a test scenario.

---

### `get_virtual_email_by_guid`

Gets a single Virtual Email by its GUID.

**Parameters:**

- `virtualEmailGuid` (Guid, required): The GUID of the virtual email to retrieve.

**Returns:** A single `VirtualEmailMcpRecord`, or `null` if not found.

**Example use case:** Fetch the full body of an email after discovering its GUID from `list_virtual_emails`.

---

### `wait_for_email`

Waits for a Virtual Email matching the given criteria to appear, polling every 500 ms until a match is found or the timeout is reached. Returns `null` on timeout or cancellation.

**Parameters:**

- `inbox` (string, required): Recipient email address to wait for (matched as a substring of the recipients field).
- `subjectContains` (string, optional): Substring to match against the email subject (case-insensitive).
- `timeoutMs` (int, optional): Maximum time to wait in milliseconds (default: 30000, max: 120000).
- `channelName` (string, optional): Filter by exact channel name.
- `sinceId` (int, optional): Only match emails with a `VirtualEmailID` greater than this value. Pass the ID of the most recent email before triggering an action to avoid returning stale pre-existing emails.

**Returns:** A single `VirtualEmailMcpRecord`, or `null` if no match was found before the timeout.

**Example use case:** In an E2E test, wait for a registration confirmation email to arrive after a user submits a form.

---

### `VirtualEmailMcpRecord` fields

Each tool returns records with the following fields:

| Field                              | Type     | Description                                |
| ---------------------------------- | -------- | ------------------------------------------ |
| `VirtualEmailID`                   | int      | Auto-incremented database ID.              |
| `VirtualEmailGUID`                 | Guid     | Unique identifier for the email.           |
| `VirtualEmailSender`               | string   | Sender address.                            |
| `VirtualEmailRecipientsTo`         | string   | To recipients.                             |
| `VirtualEmailRecipientsCc`         | string   | Cc recipients.                             |
| `VirtualEmailRecipientsBcc`        | string   | Bcc recipients.                            |
| `VirtualEmailSubject`              | string   | Email subject.                             |
| `VirtualEmailBodyHTML`             | string   | HTML body.                                 |
| `VirtualEmailBodyPlainText`        | string   | Plain-text body.                           |
| `VirtualEmailSentUTCDate`          | DateTime | UTC timestamp when the email was sent.     |
| `VirtualEmailStatus`               | string   | Delivery status (e.g., `sent`, `failed`).  |
| `VirtualEmailErrorMessage`         | string   | Error details if the email failed to send. |
| `VirtualEmailChannelName`          | string   | Email channel name.                        |
| `VirtualEmailEmailConfigurationID` | int      | Related email configuration ID.            |

---

### Complete workflow example

The following example shows a reliable E2E test pattern using Playwright with the TypeScript MCP client. The `sinceId` parameter ensures that only emails arriving **after** the test action are matched, preventing false positives from emails captured in earlier test runs.

```typescript
// 1. Record the current highest email ID before triggering the action.
//    This is the "watermark" that prevents stale emails from matching.
const existing = await emailClient.callTool({
  name: "list_virtual_emails",
  arguments: { limit: 1 },
});
const sinceId: number = existing.content[0]?.VirtualEmailID ?? 0;

// 2. Trigger the action that sends an email (e.g., submit a registration form).
await page.click("#register-button");

// 3. Wait only for emails that arrived AFTER the watermark.
const email = await emailClient.callTool({
  name: "wait_for_email",
  arguments: {
    inbox: "user@test.com",
    subjectContains: "Confirm your account",
    sinceId,
    timeoutMs: 30000,
  },
});

// 4. Assert on the result.
expect(email).not.toBeNull();
expect(email.VirtualEmailBodyHTML).toContain("Confirm your account");
```

## Security guidance

If exposed without authentication/authorization controls, MCP endpoints may expose customer data.

- Prefer local/development-only enablement.
- Do not expose Virtual Inbox MCP endpoints publicly in production unless you have explicit controls in place.
- Use environment-specific app settings and deployment policies to disable or protect MCP as needed.
