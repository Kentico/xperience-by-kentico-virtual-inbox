import { test } from "@playwright/test";
import { VirtualInboxPage } from "../admin/virtualInboxPage";
import { capture } from "../shared/screenshot";

// README screenshots of this repository's administration UI, starting signed in.
// Drive pages through the page objects the tests use.
test("virtual inbox application", async ({ page }) => {
  const inbox = new VirtualInboxPage(page);

  await inbox.goto();
  await inbox.expectEnabled();

  await capture(page, "admin-virtual-inbox");
});
