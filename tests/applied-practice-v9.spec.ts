import { expect,test } from "@playwright/test";
import { readFileSync,readdirSync } from "node:fs";
import { courseSchema } from "../app/content/course-schema";
import { lessonTaskCount } from "../app/content/practice-count";
import { appliedPracticeIndex,type AppliedTask } from "../app/content/applied-practice.generated";
import { gradeAppliedTask } from "../app/practice/applied-practice";
const json=(file:string)=>JSON.parse(readFileSync(file,"utf8"));

test("every lesson has a bilingual in-depth explanation, video and at least five distinct practices",()=>{
  const names=readdirSync("content/courses").filter(f=>f.endsWith(".json"));
  const allIds=new Set<string>();
  let lessonCount=0;
  for(const name of names){
    const course=courseSchema.parse(json("content/courses/"+name));
    const practice=json("content/lesson-practice/"+name) as Record<string,AppliedTask[]>;
    const practica=course.lessons.filter(l=>l.kind==="practicum");
    expect(practica.length,course.id).toBeGreaterThanOrEqual(1);
    for(const l of practica){expect(l.minutes,l.id).toBeGreaterThanOrEqual(120);expect(l.prerequisites.length,l.id).toBeGreaterThan(0);expect(course.modules?.some(m=>m.lessons.includes(l.id)&&m.title.ru==="Практикум"),l.id).toBe(true);}
    for(const lesson of course.lessons){
      lessonCount++;
      const theory=lesson.blocks.filter(b=>b.type==="theory"&&!b.id.startsWith("independent"));
      for(const lang of ["ru","en"] as const){
        const words=theory.reduce((n,b)=>n+(b.type==="theory"?b.text[lang].trim().split(/\s+/).length:0),0);
        expect(words,lesson.id+" "+lang).toBeGreaterThanOrEqual(lesson.kind==="practicum"?200:600);
      }
      if(lesson.kind!=="practicum")expect(lesson.blocks.some(b=>b.type==="youtube-lecture"||b.type==="video"),lesson.id).toBe(true);
      expect(lessonTaskCount(lesson),lesson.id).toBeGreaterThanOrEqual(5);
      const tasks=practice[lesson.id];
      expect(tasks.length,lesson.id).toBeGreaterThanOrEqual(3);
      expect(appliedPracticeIndex[lesson.id].count).toBe(tasks.length);
      expect(lesson.minutes*(lesson.kind==="practicum"?0.85:0.6),lesson.id).toBeGreaterThanOrEqual(tasks.reduce((n,t)=>n+t.minutes,0));
      for(const task of tasks){
        expect(allIds.has(task.id),task.id).toBe(false);allIds.add(task.id);
        const answers=Object.fromEntries(task.fields.filter(f=>f.kind!=="written").map(f=>[f.id,f.expected!]));
        expect(gradeAppliedTask(task,answers).passed,task.id).toBe(true);
        expect(gradeAppliedTask(task,{}).passed,task.id).toBe(false);
      }
    }
  }
  expect(lessonCount).toBeGreaterThanOrEqual(460);
});

test("a first Python lesson opens a separate practice, grades answers and restores a draft on reload",async({page})=>{
  const course=courseSchema.parse(json("content/courses/python-foundations.json"));
  const lesson=course.lessons[0];
  const task=(json("content/lesson-practice/python-foundations.json") as Record<string,AppliedTask[]>)[lesson.id].find(t=>t.fields.every(f=>f.kind!=="written"))!;
  expect(task).toBeTruthy();
  await page.goto("/ru/courses/"+course.id+"/"+lesson.id);
  const card=page.locator(".applied-task").filter({hasText:task.title.ru});
  await expect(card).toBeVisible({timeout:45000});
  await card.locator("summary").click();
  for(const f of task.fields) await page.locator("#"+task.id+"-"+f.id).fill(f.expected!);
  await card.getByRole("button",{name:"Проверить",exact:true}).click();
  await expect(card.getByRole("status")).toContainText(task.fields.length+"/"+task.fields.length);
  await page.reload();
  await expect(card).toBeVisible({timeout:45000});
  await card.locator("summary").click();
  const field=task.fields[0];
  await expect(page.locator("#"+task.id+"-"+field.id)).toHaveValue(field.expected!,{timeout:45000});
});
