import { expect,test } from "@playwright/test";
import { readFileSync,readdirSync } from "node:fs";
import { courseSchema } from "../app/content/course-schema";
const courses=readdirSync("content/courses").filter(f=>f.endsWith(".json")).map(f=>courseSchema.parse(JSON.parse(readFileSync("content/courses/"+f,"utf8"))));
test("every individual course project uses a practical workflow with referenced lessons and a code checkpoint",()=>{
  for(const course of courses){
    const p=course.project!;
    expect(p,course.id).toBeTruthy();
    expect(p.steps.length,course.id).toBeGreaterThanOrEqual(6);
    expect(p.brief?.lessons.length,course.id).toBeGreaterThan(0);
    for(const id of p.brief!.lessons)expect(course.lessons.some(l=>l.id===id),course.id+" "+id).toBe(true);
    expect(p.exercise,course.id).toBeTruthy();
    for(const lang of ["ru","en"] as const){
      expect(p.brief!.data[lang].length,course.id).toBeGreaterThanOrEqual(80);
      expect(p.brief!.deliverables[lang].length,course.id).toBeGreaterThan(100);
      expect(p.brief!.criteria[lang].length,course.id).toBeGreaterThan(100);
    }
  }
});
test("project stage checklist remains editable and survives navigation and reload",async({page})=>{
  const course=courses.find(c=>c.id==="python-foundations")!;
  await page.goto("/ru/projects/"+course.id+"/"+course.project!.id);
  const panel=page.locator(".project-workflow");
  const first=panel.getByRole("checkbox").first();
  await expect(first).toBeEnabled({timeout:45000});
  await first.check();
  await expect(panel.locator(".project-workflow-status strong")).toHaveText("1/"+course.project!.steps.length);
  await expect(first).toBeEnabled({timeout:15000});
  await page.reload();
  await expect(first).toBeChecked({timeout:45000});
  await first.uncheck();
  await expect(panel.locator(".project-workflow-status strong")).toHaveText("0/"+course.project!.steps.length);
});
