// شرط قفل المرحلة 2: تسجيل المحفظ، ودعوة الطالب وولي الأمر، كل ده من الواجهة،
// وتأكيد البريد من رسايل Supabase الحقيقية (Mailpit المحلي).
import fs from "node:fs";
import { type Browser, expect, type Page, test } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

if (fs.existsSync(".env.local")) process.loadEnvFile(".env.local");

const MAILPIT = process.env.MAILPIT_URL ?? "http://127.0.0.1:54324";
const PASSWORD = "e2e-password-123";
const run = Date.now().toString(36);
const emails = {
  teacher: `teacher-${run}@e2e.local`,
  student: `student-${run}@e2e.local`,
  parent: `parent-${run}@e2e.local`,
};

async function confirmLink(email: string): Promise<string> {
  for (let i = 0; i < 40; i++) {
    const search = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`);
    const { messages } = (await search.json()) as { messages: { ID: string }[] };
    if (messages.length > 0) {
      const msg = (await (await fetch(`${MAILPIT}/api/v1/message/${messages[0]!.ID}`)).json()) as { HTML: string };
      const href = /href="([^"]*\/auth\/confirm\?[^"]+)"/.exec(msg.HTML)?.[1];
      if (href) return href.replaceAll("&amp;", "&");
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`no confirmation email for ${email}`);
}

async function signUpViaInvite(browser: Browser, code: string, name: string, email: string): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await page.goto(`/join/${code}`);
  await page.getByLabel(/^اسم /).fill(name);
  await page.getByLabel("البريد الإلكتروني").fill(email);
  await page.getByLabel("كلمة المرور").fill(PASSWORD);
  await page.getByRole("button", { name: "إنشاء الحساب" }).click();
  await expect(page.locator("main").getByRole("status")).toContainText("أرسلنا رسالة تأكيد");

  // بعد التأكيد بيرجع لصفحة الدعوة عشان يقبلها
  await page.goto(await confirmLink(email));
  await expect(page).toHaveURL(new RegExp(`/join/${code}$`));
  return page;
}

test.describe.configure({ mode: "serial" });

test.afterAll(async () => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return;
  const admin = createClient(url, key, { auth: { persistSession: false } });
  const { data } = await admin.auth.admin.listUsers({ perPage: 1000 });
  for (const u of data.users.filter((x) => x.email?.endsWith(`-${run}@e2e.local`))) {
    await admin.auth.admin.deleteUser(u.id);
  }
});

test("teacher signs up, invites a student and a parent, and each sees only their own", async ({ page, browser }) => {
  // ── المحفظ يسجّل ويأكد بريده ──
  await page.goto("/signup");
  await page.getByLabel("الاسم الكامل").fill("محفظ الاختبار");
  await page.getByLabel("البريد الإلكتروني").fill(emails.teacher);
  await page.getByLabel("كلمة المرور").fill(PASSWORD);
  await page.getByRole("button", { name: "إنشاء الحساب" }).click();
  await expect(page.locator("main").getByRole("status")).toContainText(emails.teacher);

  // قبل التأكيد مينفعش يدخل
  await page.goto("/login");
  await page.getByLabel("البريد الإلكتروني").first().fill(emails.teacher);
  await page.getByLabel("كلمة المرور").fill(PASSWORD);
  await page.getByRole("button", { name: "دخول", exact: true }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText("لم يتم تأكيد بريدك");

  await page.goto(await confirmLink(emails.teacher));
  await expect(page).toHaveURL(/\/teacher$/);
  await expect(page.getByTestId("subscription")).toContainText("تجربة مجانية");

  // ── دعوة طالب قاصر ──
  await page.goto("/teacher/students");
  await page.getByLabel(/الطالب قاصر/).check();
  await page.getByRole("button", { name: "إنشاء دعوة طالب" }).click();
  const studentInvite = page.getByTestId("pending-invite").filter({ hasText: "دعوة طالب" });
  await expect(studentInvite).toContainText("(قاصر)");
  const studentCode = (await studentInvite.getByTestId("invite-code").textContent())!.trim();

  // ── الطالب ينضم ──
  const student = await signUpViaInvite(browser, studentCode, "طالب الاختبار", emails.student);
  await expect(student.getByTestId("invite-summary")).toContainText("محفظ الاختبار");
  await student.getByRole("button", { name: "قبول الدعوة" }).click();
  await expect(student).toHaveURL(/\/student$/);
  await expect(student.getByTestId("my-teachers")).toContainText("محفظ الاختبار");
  await expect(student.getByText("تحتاج موافقة ولي أمرك")).toBeVisible();

  // الكود اتستخدم خلاص
  await student.goto(`/join/${studentCode}`);
  await expect(student.locator("main").getByRole("alert")).toContainText("غير صالحة");

  // ── المحفظ يشوف الطالب ويدعو ولي أمره ──
  await page.reload();
  const row = page.getByTestId("student-row").filter({ hasText: "طالب الاختبار" });
  await expect(row).toContainText("(قاصر)");
  await row.getByRole("button", { name: "دعوة ولي أمر" }).click();
  const parentInvite = page.getByTestId("pending-invite").filter({ hasText: "دعوة ولي أمر للطالب طالب الاختبار" });
  const parentCode = (await parentInvite.getByTestId("invite-code").textContent())!.trim();

  // ── ولي الأمر ينضم ولازم يوافق ──
  const parent = await signUpViaInvite(browser, parentCode, "ولي أمر الاختبار", emails.parent);
  await parent.getByRole("button", { name: "قبول الدعوة" }).click();
  await expect(parent.locator("main").getByRole("alert")).toContainText("الموافقة");
  await parent.getByRole("checkbox").check();
  await parent.getByRole("button", { name: "قبول الدعوة" }).click();
  await expect(parent).toHaveURL(/\/parent$/);
  await expect(parent.getByTestId("my-children")).toContainText("طالب الاختبار");
  await expect(parent.getByTestId("my-children")).toContainText("محفظ الاختبار");

  await page.reload();
  await expect(page.getByTestId("student-row").filter({ hasText: "طالب الاختبار" })).toContainText("ولي أمر الاختبار");

  // ── كل دور في شاشاته بس ──
  await student.goto("/teacher/students");
  await expect(student).toHaveURL(/\/student$/);
  await parent.goto("/admin/teachers");
  await expect(parent).toHaveURL(/\/parent$/);
  await page.goto("/admin/teachers");
  await expect(page).toHaveURL(/\/teacher$/);
});

test("signed-out visitors are sent to the login page", async ({ page }) => {
  for (const path of ["/teacher", "/teacher/students", "/student", "/parent", "/admin/teachers"]) {
    await page.goto(path);
    await expect(page, path).toHaveURL(/\/login$/);
  }
});
