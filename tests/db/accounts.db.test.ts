// اختبارات RLS للحسابات (المرحلة 2): البروفايلات، والروابط، والدعوات، واشتراك المحفظ.
// بتتخطى لو Supabase المحلي مش شغال.
import pg from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { adminClient, anonClient, createUser, DB_URL, deleteUsers, localDbHas, type TestUser } from "./helpers";

const available = await localDbHas("public.invites");
if (!available) console.warn("[accounts.db.test] skipped: local Supabase with the accounts schema is not available");

describe.skipIf(!available)("accounts and permissions (RLS)", () => {
  const db = new pg.Client({ connectionString: DB_URL });
  const created: string[] = [];
  let teacherA: TestUser, teacherB: TestUser, studentA: TestUser, studentB: TestUser, parentA: TestUser;

  const track = (u: TestUser) => (created.push(u.id), u);

  async function invite(teacher: TestUser, kind: "student" | "parent", opts: { studentId?: string; minor?: boolean } = {}) {
    const { data, error } = await teacher.client
      .from("invites")
      .insert({ kind, student_id: opts.studentId ?? null, student_is_minor: opts.minor ?? false })
      .select("code")
      .single();
    if (error) throw new Error(`invite: ${error.message}`);
    return data.code;
  }

  async function join(label: string, code: string, consent = false) {
    const u = track(await createUser(label, { full_name: `${label} name`, invite_code: code }));
    const { error } = await u.client.rpc("redeem_invite", { p_code: code, p_parent_consent: consent });
    if (error) throw new Error(`redeem ${label}: ${error.message}`);
    return u;
  }

  const visibleProfileIds = async (u: TestUser) => {
    const { data, error } = await u.client.from("profiles").select("id");
    expect(error).toBeNull();
    return new Set((data ?? []).map((r) => r.id));
  };

  beforeAll(async () => {
    await db.connect();
    teacherA = track(await createUser("teacherA", { full_name: "Teacher A", signup_as: "teacher" }));
    teacherB = track(await createUser("teacherB", { full_name: "Teacher B", signup_as: "teacher" }));
    studentA = await join("studentA", await invite(teacherA, "student", { minor: true }));
    studentB = await join("studentB", await invite(teacherB, "student"));
    parentA = await join("parentA", await invite(teacherA, "parent", { studentId: studentA.id }), true);
  });

  afterAll(async () => {
    await deleteUsers(created);
    await db.end();
  });

  describe("signup", () => {
    it("assigns roles from the signup page or the invite, never from the user", async () => {
      const { rows } = await db.query<{ id: string; role: string }>(
        "select id, role from public.profiles where id = any($1)",
        [[teacherA.id, studentA.id, parentA.id]],
      );
      const role = Object.fromEntries(rows.map((r) => [r.id, r.role]));
      expect(role).toEqual({ [teacherA.id]: "teacher", [studentA.id]: "student", [parentA.id]: "parent" });
    });

    it("refuses accounts without an invite or the teacher signup, and refuses admin", async () => {
      const attempts: Record<string, string>[] = [{ full_name: "No Invite" }, { full_name: "Fake Admin", signup_as: "admin" }];
      for (const meta of attempts) {
        await expect(createUser("rejected", meta)).rejects.toThrow();
      }
      await expect(createUser("badcode", { full_name: "Bad Code", invite_code: "NOTACODE00" })).rejects.toThrow();
    });

    it("starts a 14-day trial for a new teacher", async () => {
      const { data } = await teacherA.client.from("teacher_accounts").select("status, active_until").single();
      expect(data?.status).toBe("trial");
      const days = (new Date(data!.active_until).getTime() - Date.now()) / 86_400_000;
      expect(days).toBeGreaterThan(13.9);
      expect(days).toBeLessThanOrEqual(14);
    });

    it("marks a student invited as a minor", async () => {
      const { data } = await studentA.client.from("profiles").select("is_minor").eq("id", studentA.id).single();
      expect(data?.is_minor).toBe(true);
    });
  });

  describe("profiles", () => {
    it("a teacher sees own students and their parents, not another teacher's students", async () => {
      const seen = await visibleProfileIds(teacherA);
      expect(seen).toEqual(new Set([teacherA.id, studentA.id, parentA.id]));
      expect(await visibleProfileIds(teacherB)).toEqual(new Set([teacherB.id, studentB.id]));
    });

    it("a student sees own teachers and parents, not other students", async () => {
      expect(await visibleProfileIds(studentA)).toEqual(new Set([studentA.id, teacherA.id, parentA.id]));
    });

    it("a parent sees only their child and the child's teachers", async () => {
      expect(await visibleProfileIds(parentA)).toEqual(new Set([parentA.id, studentA.id, teacherA.id]));
    });

    it("anonymous users see no profiles", async () => {
      const { data } = await anonClient().from("profiles").select("id");
      expect(data ?? []).toEqual([]);
    });

    it("users edit their own name but cannot change their role or minor flag", async () => {
      const ok = await studentA.client.from("profiles").update({ full_name: "Student A2" }).eq("id", studentA.id);
      expect(ok.error).toBeNull();
      const role = await studentA.client.from("profiles").update({ role: "admin" }).eq("id", studentA.id);
      expect(role.error).not.toBeNull();
      const minor = await studentA.client.from("profiles").update({ is_minor: false }).eq("id", studentA.id);
      expect(minor.error).not.toBeNull();
    });

    it("users cannot edit someone else's profile", async () => {
      const { data } = await teacherA.client
        .from("profiles")
        .update({ full_name: "Hijacked" })
        .eq("id", studentA.id)
        .select("id");
      expect(data ?? []).toEqual([]);
    });
  });

  describe("links", () => {
    it("links are created only by invites", async () => {
      const ts = await teacherB.client.from("teacher_students").insert({ teacher_id: teacherB.id, student_id: studentA.id });
      expect(ts.error).not.toBeNull();
      const pl = await parentA.client
        .from("parent_links")
        .insert({ parent_id: parentA.id, student_id: studentB.id, consent_at: new Date().toISOString() });
      expect(pl.error).not.toBeNull();
    });

    it("each side sees only its own links", async () => {
      const a = await teacherA.client.from("teacher_students").select("student_id");
      expect(a.data?.map((r) => r.student_id)).toEqual([studentA.id]);
      const b = await studentB.client.from("teacher_students").select("teacher_id");
      expect(b.data?.map((r) => r.teacher_id)).toEqual([teacherB.id]);
      const p = await teacherB.client.from("parent_links").select("parent_id");
      expect(p.data ?? []).toEqual([]);
    });

    it("a teacher can remove a student, keeps read access, and cannot re-add without an invite", async () => {
      const s = track(await join("removed", await invite(teacherA, "student")));
      const removed = await teacherA.client
        .from("teacher_students")
        .update({ status: "removed", removed_at: new Date().toISOString() })
        .eq("student_id", s.id)
        .select("status");
      expect(removed.data?.[0]?.status).toBe("removed");

      const stillVisible = await teacherA.client.from("profiles").select("id").eq("id", s.id);
      expect(stillVisible.data).toHaveLength(1);

      const readd = await teacherA.client
        .from("teacher_students")
        .update({ status: "active", removed_at: null })
        .eq("student_id", s.id)
        .select("status");
      expect(readd.data ?? []).toEqual([]);
    });

    it("another teacher cannot remove someone else's student", async () => {
      const { data } = await teacherB.client
        .from("teacher_students")
        .update({ status: "removed", removed_at: new Date().toISOString() })
        .eq("student_id", studentA.id)
        .select("status");
      expect(data ?? []).toEqual([]);
    });
  });

  describe("invites", () => {
    it("only the teacher who made an invite can read it", async () => {
      const own = await teacherA.client.from("invites").select("id");
      expect(own.data?.length).toBeGreaterThan(0);
      for (const u of [teacherB, studentA, parentA]) {
        const { data } = await u.client.from("invites").select("id").eq("teacher_id", teacherA.id);
        expect(data ?? []).toEqual([]);
      }
    });

    it("students and parents cannot create invites, and a teacher cannot invite a parent for another's student", async () => {
      const s = await studentA.client.from("invites").insert({ kind: "student" });
      expect(s.error).not.toBeNull();
      const p = await teacherA.client.from("invites").insert({ kind: "parent", student_id: studentB.id });
      expect(p.error).not.toBeNull();
    });

    it("a code works once", async () => {
      const code = await invite(teacherA, "student");
      await join("once", code);
      const again = await studentB.client.rpc("redeem_invite", { p_code: code });
      expect(again.error?.message).toContain("invite_used");
    });

    it("expired and revoked codes do not work", async () => {
      const expired = await invite(teacherA, "student");
      await db.query("update public.invites set expires_at = now() - interval '1 minute' where code = $1", [expired]);
      expect((await studentB.client.rpc("redeem_invite", { p_code: expired })).error?.message).toContain("invalid_invite");

      const revoked = await invite(teacherA, "student");
      const r = await teacherA.client.from("invites").update({ revoked_at: new Date().toISOString() }).eq("code", revoked);
      expect(r.error).toBeNull();
      expect((await studentB.client.rpc("redeem_invite", { p_code: revoked })).error?.message).toContain("invalid_invite");
    });

    it("the invite kind must match the account's role", async () => {
      const code = await invite(teacherA, "student");
      expect((await parentA.client.rpc("redeem_invite", { p_code: code })).error?.message).toContain("wrong_role");
    });

    it("a parent must consent to recordings", async () => {
      const code = await invite(teacherA, "parent", { studentId: studentA.id });
      const p = track(await createUser("parentNoConsent", { full_name: "Parent X", invite_code: code }));
      const res = await p.client.rpc("redeem_invite", { p_code: code, p_parent_consent: false });
      expect(res.error?.message).toContain("consent_required");
    });

    it("the public preview shows the teacher name for a valid code, without exposing the invites table", async () => {
      const code = await invite(teacherA, "student");
      const { data } = await anonClient().rpc("invite_preview", { p_code: code });
      expect(data?.[0]).toMatchObject({ kind: "student", teacher_name: "Teacher A", valid: true });
      const table = await anonClient().from("invites").select("id");
      expect(table.data ?? []).toEqual([]);
    });
  });

  describe("teacher subscription and admin", () => {
    it("teachers cannot extend their own subscription", async () => {
      const { data } = await teacherA.client
        .from("teacher_accounts")
        .update({ status: "active", active_until: "2099-01-01T00:00:00Z" })
        .eq("teacher_id", teacherA.id)
        .select("status");
      expect(data ?? []).toEqual([]);
    });

    it("an admin (promoted by script, not by the app) sees all profiles and activates teachers", async () => {
      const admin = track(await createUser("admin", { full_name: "Admin", signup_as: "teacher" }));
      await db.query("update public.profiles set role = 'admin' where id = $1", [admin.id]);

      const seen = await visibleProfileIds(admin);
      for (const u of [teacherA, teacherB, studentA, studentB, parentA]) expect(seen.has(u.id)).toBe(true);

      const until = new Date(Date.now() + 30 * 86_400_000).toISOString();
      const res = await admin.client
        .from("teacher_accounts")
        .update({ status: "active", active_until: until })
        .eq("teacher_id", teacherB.id)
        .select("status");
      expect(res.data?.[0]?.status).toBe("active");
    });

    it("an expired teacher is not active", async () => {
      await adminClient()
        .from("teacher_accounts")
        .update({ active_until: new Date(Date.now() - 1000).toISOString() })
        .eq("teacher_id", teacherA.id);
      const { data } = await teacherA.client.rpc("teacher_is_active");
      expect(data).toBe(false);
    });
  });
});
