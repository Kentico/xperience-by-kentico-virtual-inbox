import { test } from "@playwright/test";
import { VirtualInboxPage } from "./virtualInboxPage";

// Covers the Virtual Inbox admin application end to end: UI application + page +
// React template loading emails through server-side page commands.
test.describe("virtual inbox application", () => {
  test("surfaces the application in the shell navigation", async ({ page }) => {
    const inbox = new VirtualInboxPage(page);

    await inbox.gotoViaNavigation();
    await inbox.expectEnabled();
  });

  test("filters emails by search term", async ({ page }) => {
    const inbox = new VirtualInboxPage(page);
    const term = `no-such-email-${Date.now().toString()}`;

    await inbox.goto();
    await inbox.search(term);
    await inbox.expectNoMatches(term);
  });
});
