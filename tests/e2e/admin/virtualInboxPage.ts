import { expect, type Locator, type Page } from "@playwright/test";
import { adminBaseUrl } from "../shared/config";
import { AdminShellPage } from "./adminShellPage";

// The Virtual Inbox application registered by src/Kentico.Xperience.Labs.VirtualInbox.Admin:
// VirtualInboxApplicationPage.cs ([UIApplication] slug, name, category), VirtualInboxTemplatePage.cs
// (the "inbox" child page) and Client/src/inbox/VirtualInboxTemplate.tsx (React template).
const applicationSlug = "virtual-inbox";
const applicationName = "Virtual Inbox (Labs)";
const categoryName = "Development";

export class VirtualInboxPage {
  constructor(private readonly page: Page) {}

  private get heading(): Locator {
    return this.page.getByRole("heading", {
      level: 1,
      name: "Virtual email inbox",
    });
  }

  private get searchBox(): Locator {
    return this.page.getByPlaceholder("Search subject, sender, recipient");
  }

  async goto(): Promise<void> {
    await this.page.goto(`${adminBaseUrl}/${applicationSlug}`);
    await expect(this.heading).toBeVisible({ timeout: 30_000 });
  }

  // Navigates the way a user would, proving the module's UIApplication renders
  // in the shell, not only that the route resolves.
  async gotoViaNavigation(): Promise<void> {
    const shell = new AdminShellPage(this.page);
    await shell.goto();
    await shell.openCategory(categoryName);

    await this.page
      .locator(`a[href$="/admin/${applicationSlug}"]`)
      .filter({ hasText: applicationName })
      .first()
      .click();

    await expect(this.page).toHaveURL(
      new RegExp(`/admin/${applicationSlug}(/inbox)?$`, "i"),
    );
    await expect(this.heading).toBeVisible({ timeout: 30_000 });
  }

  // The search box renders only when KenticoLabsVirtualInbox:Enabled is true
  async expectEnabled(): Promise<void> {
    await expect(this.searchBox).toBeVisible();
  }

  async search(term: string): Promise<void> {
    await this.searchBox.fill(term);
  }

  async expectNoMatches(term: string): Promise<void> {
    await expect(this.page.getByText(`No emails match "${term}".`)).toBeVisible(
      { timeout: 10_000 },
    );
  }
}
