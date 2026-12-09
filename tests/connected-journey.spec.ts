import { test, expect, type Page } from "@playwright/test";

const levels = [
  ["R", "铸桥港"],
  ["I", "信号塔"],
  ["C", "秩序之塔"],
  ["A", "光谱圆环"],
  ["S", "回声圆环"],
  ["E", "企业中枢"],
] as const;

async function snapshot(page: Page) {
  return page.evaluate(() => (window as any).journeyQA.snapshot());
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (window.top !== window) return;
    localStorage.clear();
    sessionStorage.clear();
  });
});

test("shared fullscreen control is available and reflects browser state", async ({
  page,
}) => {
  await page.goto("/");
  await page.evaluate(() => {
    let fullscreenElement: Element | null = null;
    Object.defineProperty(document, "fullscreenElement", {
      configurable: true,
      get: () => fullscreenElement,
    });
    document.documentElement.requestFullscreen = async () => {
      fullscreenElement = document.documentElement;
      document.dispatchEvent(new Event("fullscreenchange"));
    };
    document.exitFullscreen = async () => {
      fullscreenElement = null;
      document.dispatchEvent(new Event("fullscreenchange"));
    };
  });

  await page.getByRole("button", { name: "进入全屏" }).click();
  await expect(page.getByRole("button", { name: "退出全屏" })).toBeVisible();
  await page.getByRole("button", { name: "退出全屏" }).click();
  await expect(page.getByRole("button", { name: "进入全屏" })).toBeVisible();
  await page.getByRole("button", { name: /开始游戏/ }).click();
  await page.getByRole("button", { name: "开始探索", exact: true }).click();
  await expect(page.locator("#level-frame")).toBeVisible();
  const fullButton = page.getByRole("button", { name: "进入全屏" });
  await expect(fullButton).toBeVisible();
  await fullButton.click();
  await expect(page.getByRole("button", { name: "退出全屏" })).toBeVisible();
  await page.getByRole("button", { name: "退出全屏" }).click();
  await expect(page.getByRole("button", { name: "进入全屏" })).toBeVisible();
});

test("first journey connects R I C A S E and unlocks level selection", async ({
  page,
}) => {
  test.setTimeout(60000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "未定之径" })).toBeVisible();
  await expect(page.getByRole("button", { name: /选择关卡/ })).toBeDisabled();
  await page.screenshot({ path: "test-results/journey-opening.png" });
  await page.getByRole("button", { name: /开始游戏/ }).click();
  await page.getByRole('button',{name:'开始探索',exact:true}).click();

  for (let index = 0; index < levels.length; index++) {
    const [level, title] = levels[index];
    await expect(page.locator("#level-frame")).toHaveAttribute(
      "title",
      `${level}关 ${title}`,
    );
    await expect(
      page.frameLocator("#level-frame").locator("canvas"),
    ).toBeVisible();
    expect((await snapshot(page)).currentLevel).toBe(level);
    await page.evaluate(() => (window as any).journeyQA.completeCurrent());
    if (index < levels.length - 1) {
      await expect(
        page.getByRole("heading", { name: `${title}已连接` }),
      ).toBeVisible();
      if (index === 0)
        await page.screenshot({ path: "test-results/journey-transition.png" });
      const next = levels[index + 1][0];
      await page.getByRole("button", { name: `进入 ${next} 关` }).click();
    }
  }

  await expect(
    page.getByRole("heading", { name: "你的职业兴趣地图" }),
  ).toBeVisible();
  expect((await snapshot(page)).progress.firstRunComplete).toBe(true);
  const [runRecord] = await page.evaluate(() =>
    JSON.parse(
      localStorage.getItem("seeking-light.journey-records.v1") ?? "[]",
    ),
  );
  expect(runRecord.levels).toHaveLength(6);
  expect(
    runRecord.levels.every(
      (level: { completedAt: string | null }) => level.completedAt,
    ),
  ).toBe(true);
  expect(runRecord.completedAt).not.toBeNull();
  await page.screenshot({ path: "test-results/journey-final-placeholder.png" });
  await page.getByRole('button', {name:'阅读探索故事 →'}).click();
  await page.getByRole("button", { name: "结束游戏", exact:true }).click();
  await page.getByRole("button", { name: /选择关卡/ }).click();
  await expect(page.locator(".map-node")).toHaveCount(6);
  await page.screenshot({ path: "test-results/journey-level-map.png" });
  expect(errors).toEqual([]);
});

test("completed journey persists and a chosen level opens inside the shell", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "seeking-light.journey.v1",
      JSON.stringify({
        version: 1,
        completed: ["R", "I", "C", "A", "S", "E"],
        currentIndex: 0,
        firstRunComplete: true,
      }),
    );
  });
  await page.goto("/");
  await expect(page.getByRole("button", { name: /选择关卡/ })).toBeEnabled();
  await page.getByRole("button", { name: /选择关卡/ }).click();
  await page.locator('[data-level="C"]').click();
  await expect(page.locator("#level-frame")).toHaveAttribute(
    "src",
    "/c-demo.html?journey=1",
  );
  await expect(page.locator("#level-frame")).toHaveAttribute(
    "title",
    "C关 秩序之塔",
  );
  expect((await snapshot(page)).progress.firstRunComplete).toBe(true);
});

test("start game always begins a fresh R-to-E run and recording session", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "seeking-light.journey.v1",
      JSON.stringify({
        version: 1,
        completed: ["R", "I", "C", "A", "S", "E"],
        currentIndex: 0,
        firstRunComplete: true,
      }),
    );
  });
  await page.goto("/");
  await expect(page.getByRole("button", { name: /开始游戏/ })).toBeVisible();
  await page.getByRole("button", { name: /开始游戏/ }).click();
  await page.getByRole('button',{name:'开始探索',exact:true}).click();
  await expect(page.locator("#level-frame")).toHaveAttribute(
    "src",
    "/r-demo.html?journey=1",
  );
  expect((await snapshot(page)).progress.completed).toEqual([]);
  const sessionIds = await page.evaluate(() =>
    ["r", "i", "c", "a", "s", "e"].map((level) =>
      sessionStorage.getItem(`seeking-light.${level}-anonymous-session.v1`),
    ),
  );
  expect(new Set(sessionIds).size).toBe(1);
  expect(sessionIds[0]).toMatch(/^journey-/);
});

test("mobile opening and map stay inside the viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    localStorage.setItem(
      "seeking-light.journey.v1",
      JSON.stringify({
        version: 1,
        completed: ["R", "I", "C", "A", "S", "E"],
        currentIndex: 0,
        firstRunComplete: true,
      }),
    );
  });
  await page.goto("/");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
  await page.getByRole("button", { name: /选择关卡/ }).click();
  await expect(page.locator(".map-node")).toHaveCount(6);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
  await page.screenshot({ path: "test-results/journey-mobile-map.png" });
});
