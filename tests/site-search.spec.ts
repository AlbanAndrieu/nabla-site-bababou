import { expect, test } from "@playwright/test";

test("public navigation search opens by keyboard, filters locally and closes on the first Escape", async ({ page }) => {
	await page.goto("/en/contact");
	const trigger = page.getByRole("button", { name: "Search", exact: true });
	await trigger.focus();
	await page.keyboard.press("Control+k");
	const dialog = page.getByRole("dialog", { name: "Search public pages" });
	const query = dialog.getByRole("searchbox", { name: "Search" });
	await expect(dialog).toBeVisible();
	await expect(query).toBeFocused();
	await query.fill("contact");
	await expect(dialog.getByRole("link", { name: "Contact", exact: true })).toHaveAttribute("href", "/en/contact");
	await query.fill("no-result-keyword");
	await expect(dialog.getByRole("status")).toHaveText("No results");
	await query.press("Escape");
	await expect(dialog).not.toBeVisible();
	await expect(trigger).toBeFocused();
});
