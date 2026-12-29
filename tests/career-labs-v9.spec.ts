import { expect, test } from "@playwright/test";
import { spawnSync } from "node:child_process";
import { careerGoals } from "../app/personalization/career-route";
import { professionalLabs } from "../app/content/professional-labs";
import { exerciseSchema } from "../app/content/course-schema";
import { gradeProfessionalLab } from "../app/practice/professional-lab";

test("career laboratories cover every career in three levels; their executable solutions pass all checks", () => {
  expect(professionalLabs.length).toBe(Object.keys(careerGoals).length * 3);
  for (const role of Object.keys(careerGoals)) {
    expect(professionalLabs.filter(l => l.role === role).map(l => l.level).sort()).toEqual(["advanced","foundation","intermediate"]);
  }
  const ids = professionalLabs.flatMap(l => [l.id, l.exercise.id]);
  expect(new Set(ids).size).toBe(ids.length);
  for (const lab of professionalLabs) {
    const exercise = exerciseSchema.parse(lab.exercise);
    const checks = exercise.checks.map(check => check.expression);
    const validate = (code: string) => spawnSync("python3", ["-I","-c", `
import json,sys
data=json.loads(sys.stdin.read())
scope={}
try:
    exec(data["code"],scope)
    print(json.dumps([bool(eval(expression,scope)) for expression in data["checks"]]))
except Exception:
    print("[]")
`],{input:JSON.stringify({code,checks}),encoding:"utf8",timeout:5000});
    const solution = validate(exercise.solution);
    expect(solution.status,lab.id + " solution").toBe(0);
    expect(JSON.parse(solution.stdout),lab.id).toEqual(checks.map(()=>true));
    expect(JSON.parse(validate(exercise.starter).stdout).filter(Boolean).length,lab.id + " starter").toBeLessThan(checks.length);
    const tasks = lab.stages.flatMap(s => s.tasks);
    const answers = Object.fromEntries(tasks.map(t=>[t.id,t.expected]));
    const notes = {finding:"Evidence from the provided artifacts and measured experiment.",next:"Repeat the experiment with a new held-out data set and report the metrics.",reviewed:true};
    expect(gradeProfessionalLab(lab,answers,{...notes,codePassed:false}).flag).toBeNull();
    expect(gradeProfessionalLab(lab,answers,{...notes,reviewed:false,codePassed:true}).passed).toBe(false);
    expect(gradeProfessionalLab(lab,answers,{...notes,codePassed:true}).passed).toBe(true);
    expect(gradeProfessionalLab(lab,{}, {...notes,codePassed:true}).passed).toBe(false);
  }
});

test("career lab switches role, checks individual stages and retains answers after reload", async({page})=>{
  const lab=professionalLabs.find(l=>l.role==="ml-engineer"&&l.level==="foundation")!;
  page.on("pageerror",error=>console.error("PAGE ERROR:",error));
  page.on("console",msg=>{if(msg.type()==="error")console.error("BROWSER ERROR:",msg.text())});
  await page.goto("/ru/career-labs?role="+lab.role+"&lab="+lab.id);
  const stage=page.locator(".professional-stage").first();
  await expect(stage).toBeVisible({timeout:45000});
  await expect(page.locator(".professional-choice select")).toHaveValue(lab.role);
  const first=lab.stages[0].tasks;
  for(const task of first) await page.locator("#professional-"+task.id).fill(task.expected);
  await stage.getByRole("button",{name:"Проверить этап"}).click();
  await expect(stage.locator(".professional-stage-score")).toHaveText(first.length+"/"+first.length);
  await page.reload();
  await expect(page.locator("#professional-"+first[0].id)).toHaveValue(first[0].expected,{timeout:45000});
  await page.locator(".professional-choice select").selectOption("cv-engineer");
  await expect(page.locator(".professional-choice select")).toHaveValue("cv-engineer");
  await expect(page).toHaveURL(/role=cv-engineer/);
  await page.setViewportSize({width:390,height:844});
  await expect(page.locator(".professional-picker")).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(391);
});

test("a career lab runs Python in the browser and grants completion only after code, stages, and report",async({page})=>{
  test.setTimeout(150000);
  const lab=professionalLabs.find(l=>l.role==="ml-engineer"&&l.level==="foundation")!;
  await page.goto("/en/career-labs?role="+lab.role+"&lab="+lab.id);
  const workspace=page.locator(".professional-lab");
  await expect(workspace).toBeVisible({timeout:45000});
  const editor=workspace.getByRole("textbox",{name:"Python editor",exact:true});
  await editor.fill(lab.exercise.solution);
  await workspace.getByRole("button",{name:"Run checks",exact:true}).click();
  await expect(workspace.getByText("8 of 8 checks passed.",{exact:true})).toBeVisible({timeout:60000});
  for(const task of lab.stages.flatMap(s=>s.tasks)) await workspace.locator("#professional-"+task.id).fill(task.expected);
  await workspace.getByLabel("Finding and evidence").fill("I used input data and the measured error to identify the most useful model.");
  await workspace.getByLabel("Remediation and verification criteria").fill("Compare the model on a new held-out sample using the same metric before release.");
  await workspace.getByText("Report review rubric",{exact:true}).click();
  await workspace.getByLabel("I reviewed my report against all criteria").check();
  await workspace.getByRole("button",{name:"Check result"}).click();
  await expect(workspace.locator(".security-lab-result")).toHaveAttribute("data-passed","true",{timeout:10000});
  await expect(workspace.locator(".security-lab-result")).toContainText("FLAG{");
});
