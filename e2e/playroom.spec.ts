import { expect, test, type Browser, type Page } from "@playwright/test";

const cell = async (page: Page, i: number) => {
  const cv = page.getByTestId("game-canvas"); await cv.scrollIntoViewIfNeeded();
  const box = (await cv.boundingBox())!;
  const gx = 300 + (i % 3) * 130 + 65, gy = 70 + Math.floor(i / 3) * 130 + 65; // tic-tac-toe board geometry (960x540)
  await page.mouse.click(box.x + (gx / 960) * box.width, box.y + (gy / 540) * box.height);
};
/** Plays tic-tac-toe until the first seat has won 3 boards. Every page tries every move; the server/match ignores out-of-turn taps. */
async function playTicTacToe(pages: Page[]) {
  for (let board = 0; board < 3; board++) {
    for (const i of board % 2 === 0 ? [0, 3, 1, 4, 2] : [3, 0, 4, 1, 6, 2]) { for (const p of pages) await cell(p, i); await pages[0].waitForTimeout(120); }
    await pages[0].waitForTimeout(2000);
  }
}
async function newPlayer(browser: Browser, name: string) {
  const ctx = await browser.newContext(), page = await ctx.newPage();
  await page.goto("/profile"); await page.getByTestId("name-input").fill(name); await page.getByTestId("save-profile").click();
  await expect(page.getByTestId("profile-name")).toHaveText(name);
  return page;
}
async function hostRoom(page: Page, game = "tic-tac-toe") {
  await page.goto(`/games/${game}`); await page.getByTestId("play-online").click();
  await page.waitForURL(/\/room\/[A-Z]{4}$/);
  return (await page.getByTestId("room-code").innerText()).trim();
}

test("home, search and filters @mobile", async ({ page }) => {
  const errors: string[] = []; page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("One platform");
  await expect(page.getByTestId("quick-play")).toBeVisible();
  await page.goto("/games");
  const total = await page.locator('[data-testid^="card-"]').count(); expect(total).toBeGreaterThanOrEqual(21);
  await page.getByTestId("search").fill("reversi");
  await expect(page.getByTestId("count")).toHaveText("1 game");
  await page.getByTestId("card-reversi").click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Reversi");
  expect(errors).toEqual([]);
});

test("language toggle translates the home and game page and persists after reload", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await page.getByTestId("lang-toggle").click();
  await expect(page.getByRole("link", { name: "Beranda" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Satu platform");
  await page.goto("/games/knockout-arena");
  await expect(page.getByText("Cara bermain")).toBeVisible();
  await expect(page.getByText("Meluncurlah ke sana kemari — esnya licin dan punya momentum.")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("link", { name: "Beranda" })).toBeVisible();
  await expect(page.getByText("Meluncurlah ke sana kemari — esnya licin dan punya momentum.")).toBeVisible();
});

test("every game page renders and offers only supported modes", async ({ page, request }) => {
  const errors: string[] = []; page.on("pageerror", (e) => errors.push(e.message)); page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.goto("/games");
  const ids = await page.locator('[data-testid^="card-"]').evaluateAll((els) => els.map((e) => e.getAttribute("data-testid")!.slice(5)));
  for (const id of ids) { await page.goto(`/games/${id}`); await expect(page.locator("h1")).toBeVisible(); expect(await page.locator('[data-testid^="play-"]').count()).toBeGreaterThan(0); }
  expect((await request.get("/games/nope")).status()).toBe(200);
  expect(errors).toEqual([]);
});

test("local match: play to the result screen and rematch", async ({ page }) => {
  await page.goto("/games/tic-tac-toe"); await page.getByTestId("play-local").click();
  await page.getByTestId("start-local").click();
  await playTicTacToe([page]);
  await expect(page.getByTestId("results-title")).toContainText("wins!");
  await page.getByTestId("rematch").click();
  await expect(page.getByTestId("results")).toHaveCount(0);
});

test("local action game runs with keyboard input", async ({ page }) => {
  const errors: string[] = []; page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/play/dodge-arena"); await page.getByTestId("start-local").click();
  const shot = async () => (await page.getByTestId("game-canvas").screenshot()).toString("base64");
  const a = await shot(); await page.keyboard.down("KeyD"); await page.waitForTimeout(5000); await page.keyboard.up("KeyD");
  expect(await shot()).not.toBe(a); expect(errors).toEqual([]);
});

test("online room: join by code, ready, play, server-scored result, rematch, leaderboard", async ({ browser }) => {
  const host = await newPlayer(browser, "Hosty"), guest = await newPlayer(browser, "Guesty");
  const code = await hostRoom(host);
  await expect(host.getByTestId("qr")).toBeVisible();
  await expect(host.getByTestId("invite-link")).toHaveValue(new RegExp(`/room/${code}$`));
  await expect(host.getByTestId("start")).toBeDisabled();
  await guest.goto("/join"); await guest.getByTestId("code-input").fill(code); await guest.getByTestId("join-submit").click();
  await expect(host.getByTestId("player-list")).toContainText("Guesty");
  await expect(host.getByTestId("start")).toBeDisabled(); // guest not ready yet
  await guest.getByTestId("ready").click();
  await guest.getByTestId("chat-input").fill("hello http://spam.example"); await guest.getByTestId("chat-input").press("Enter");
  await expect(host.getByTestId("chat-log")).toContainText("hello"); await expect(host.getByTestId("chat-log")).not.toContainText("spam.example");
  await host.getByTestId("start").click();
  await expect(guest.getByTestId("game-canvas")).toBeVisible();
  await playTicTacToe([host, guest]);
  await expect(host.getByTestId("results-title")).toHaveText("Hosty wins!");
  await expect(guest.getByTestId("results-title")).toHaveText("Hosty wins!");
  await host.getByTestId("rematch").click();
  await expect(guest.getByTestId("results")).toHaveCount(0);
  await host.getByTestId("end-match").click();
  await expect(guest.getByTestId("ready")).toBeVisible();
  await host.goto("/leaderboard");
  await expect(host.getByTestId("lb-table")).toContainText("Hosty");
  await host.goto("/profile"); await expect(host.getByText("Win", { exact: true }).first()).toBeVisible();
});

test("online party tournament scores placements and crowns a champion", async ({ browser }) => {
  const host = await newPlayer(browser, "Hosty"), guest = await newPlayer(browser, "Guesty");
  const code = await hostRoom(host);
  await host.getByTestId("series-len-3").click();
  await host.getByTestId("pick-tic-tac-toe").click();
  await host.getByTestId("pick-tic-tac-toe").click();
  await expect(host.getByTestId("series-save")).toBeDisabled();
  await host.getByTestId("pick-tic-tac-toe").click();
  await expect(host.getByTestId("series-save")).toBeEnabled();
  await host.getByTestId("series-save").click();
  await expect(host.getByTestId("series-lobby")).toBeVisible();

  await guest.goto(`/room/${code}`);
  await expect(guest.getByTestId("series-lobby")).toBeVisible();
  await expect(guest.getByTestId("series-cancel")).toHaveCount(0);
  await guest.getByTestId("ready").click();
  await host.getByTestId("start").click();

  const playRound = async (hostTotal: string, guestTotal: string) => {
    await expect(host.getByTestId("end-match")).toBeVisible();
    const playing = playTicTacToe([host, guest]);
    await expect(host.getByTestId("series-winner")).toBeVisible({ timeout: 20_000 });
    await playing;
    await expect(host.getByTestId("series-standings")).toBeVisible();
    await expect(host.getByTestId("series-total-Hosty")).toHaveText(hostTotal);
    await expect(host.getByTestId("series-total-Guesty")).toHaveText(guestTotal);
  };
  await playRound("10", "7");
  await host.getByTestId("series-next").click();
  await expect(host.getByTestId("series-standings")).toHaveCount(0);
  await playRound("20", "14");
  await host.getByTestId("series-next").click();
  await expect(host.getByTestId("series-standings")).toHaveCount(0);
  await playRound("30", "21");
  await expect(host.getByTestId("series-champion")).toContainText("Hosty is the champion!", { timeout: 10_000 });
  await host.getByTestId("series-new").click();
  await expect(host.getByTestId("series-lobby")).toHaveCount(0);
  await expect(host.getByTestId("series-builder")).toBeVisible();
});

test("online room: kick, wrong code, reconnect keeps the seat", async ({ browser }) => {
  const host = await newPlayer(browser, "Hosty"), guest = await newPlayer(browser, "Guesty");
  const code = await hostRoom(host);
  await guest.goto("/join"); await guest.getByTestId("code-input").fill(code === "ZZZZ" ? "YYYY" : "ZZZZ"); await guest.getByTestId("join-submit").click();
  await expect(guest.getByTestId("join-error")).toBeVisible();
  await guest.goto(`/room/${code}`);
  await expect(host.getByTestId("player-list")).toContainText("Guesty");
  await guest.reload(); // reconnect: same identity, same seat, no duplicate
  await expect(guest.getByTestId("room-code")).toHaveText(code);
  await expect(host.getByTestId("player-list").locator("li")).toHaveCount(2);
  // Drop the connection without leaving (Playwright's offline mode does not cut WebSockets, so close the tab instead).
  await guest.goto("about:blank");
  await expect(host.getByTestId("player-list")).toContainText("Reconnecting");
  await guest.goto(`/room/${code}`);
  await expect(host.getByTestId("player-list")).not.toContainText("Reconnecting");
  await expect(host.getByTestId("player-list").locator("li")).toHaveCount(2);
  await host.getByTestId("kick-Guesty").click();
  await expect(guest.getByTestId("room-error")).toContainText("removed");
  await expect(host.getByTestId("player-list").locator("li")).toHaveCount(1);
});

test("quick play matches two strangers into one public room", async ({ browser }) => {
  const a = await newPlayer(browser, "Ann"), b = await newPlayer(browser, "Bob");
  await a.goto("/"); await a.getByTestId("quick-play").click(); await a.waitForURL(/\/room\//);
  await b.goto("/"); await b.getByTestId("quick-play").click(); await b.waitForURL(/\/room\//);
  expect(new URL(b.url()).pathname).toBe(new URL(a.url()).pathname);
  await expect(a.getByTestId("player-list")).toContainText("Bob");
});

test("phone controllers: screen shows QR, phones join as pads and drive the game", async ({ browser }) => {
  const screen = await newPlayer(browser, "TV");
  await screen.goto("/games/dodge-arena"); await screen.getByTestId("play-phone").click(); await screen.waitForURL(/\/room\//);
  const code = (await screen.getByTestId("room-code").innerText()).trim();
  await expect(screen.getByTestId("invite-link")).toHaveValue(new RegExp(`/pad/${code}$`));
  await expect(screen.getByTestId("qr")).toBeVisible();
  const phones: Page[] = [];
  for (const name of ["Pia", "Quin"]) {
    const ctx = await browser.newContext({ viewport: { width: 740, height: 360 }, hasTouch: true, isMobile: true }), p = await ctx.newPage();
    await p.goto(`/pad/${code}`); await p.getByTestId("pad-name-input").fill(name); await p.getByTestId("pad-join").click();
    await p.getByTestId("ready").click(); phones.push(p);
  }
  await expect(screen.getByTestId("player-list")).toContainText("Quin");
  await screen.getByTestId("start").click();
  await expect(phones[0].getByTestId("pad-controls")).toBeVisible();
  await expect(screen.getByTestId("game-canvas")).toBeVisible();
  // Nobody dodges, so the server ends the round by itself; hold the stick on one phone to prove input flows.
  const stick = (await phones[0].getByTestId("pad-stick").boundingBox())!;
  await phones[0].touchscreen.tap(stick.x + stick.width - 5, stick.y + stick.height / 2);
  await expect(screen.getByTestId("results")).toBeVisible({ timeout: 80_000 });
  await expect(phones[1].getByTestId("pad-result")).toBeVisible();
});

test("text and drawing games work online (word scramble solo, draw & guess for two)", async ({ browser }) => {
  const host = await newPlayer(browser, "Hosty"), guest = await newPlayer(browser, "Guesty");
  await hostRoom(host, "word-scramble");
  await host.getByTestId("start").click();
  await host.getByTestId("answer-input").fill("definitely-wrong"); await host.getByTestId("answer-input").press("Enter");
  await expect(host.getByTestId("answer-input")).toHaveValue("");
  const code = await hostRoom(host, "draw-and-guess");
  await guest.goto(`/room/${code}`); await guest.getByTestId("ready").click(); await host.getByTestId("start").click();
  await expect(guest.getByTestId("answer-input")).toBeVisible();
  const cv = host.getByTestId("game-canvas"), box = (await cv.boundingBox())!, before = (await guest.getByTestId("game-canvas").screenshot()).toString("base64");
  await host.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.4); await host.mouse.down();
  await host.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.7, { steps: 12 }); await host.mouse.up();
  await guest.waitForTimeout(600);
  expect((await guest.getByTestId("game-canvas").screenshot()).toString("base64")).not.toBe(before); // the stroke reached the other player
});
