import { expect,test } from "@playwright/test";
test("secant step changes the approximation while the exact derivative remains fixed",async({page})=>{
  await page.goto("/en/courses/calculus/calculus-derivatives");
  const viz=page.locator(".learning-viz").filter({has:page.getByRole("heading",{name:"Secant and tangent"})});
  await expect(viz).toBeVisible({timeout:45000});
  await expect(viz.locator(".lv-stat").filter({hasText:"Exact derivative"})).toContainText("2");
  await expect(viz.locator(".lv-stat").filter({hasText:"Finite difference"})).toContainText("3");
  await expect(viz.getByRole("slider",{name:"Step h"})).toBeEnabled({timeout:45000});
  await viz.getByRole("slider",{name:"Step h"}).press("Home");
  await expect(viz.locator(".lv-stat").filter({hasText:"Absolute error"}).locator("strong")).toHaveText("0.05");
});
test("integral approximation responds to the number of rectangles and sampling rule",async({page})=>{
  await page.goto("/en/courses/calculus/calculus-integration");
  const viz=page.locator(".learning-viz").filter({has:page.getByRole("heading",{name:"Riemann sums and the definite integral"})});
  await expect(viz).toBeVisible({timeout:45000});
  await expect(viz.locator(".lv-stat").filter({hasText:"Exact area"})).toContainText("4.6667");
  await expect(viz.getByRole("slider",{name:"Rectangles n"})).toBeEnabled({timeout:45000});
  await viz.getByRole("slider",{name:"Rectangles n"}).press("Home");
  await expect(viz.locator(".lv-stat").filter({hasText:"Sum of rectangles"}).locator("strong")).toHaveText("4");
  await viz.getByRole("combobox").selectOption("right");
  await expect(viz.locator(".lv-stat").filter({hasText:"Sum of rectangles"}).locator("strong")).toHaveText("10");
});
