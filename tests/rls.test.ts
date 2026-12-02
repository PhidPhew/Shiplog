/**
 * Row Level Security tests.
 *
 * These run the real migration against a throwaway Postgres database and then
 * act as different signed-in users (and as an anonymous visitor) to prove that
 * one team can never read or change another team's data.
 *
 * Run with: TEST_DATABASE_URL=postgres://... npm run test:rls
 */
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
const root = path.resolve(import.meta.dirname, "..");

const ALICE = "00000000-0000-4000-8000-00000000000a"; // owner of "acme"
const BOB = "00000000-0000-4000-8000-00000000000b"; // owner of "globex", a different team
const CARA = "00000000-0000-4000-8000-00000000000c"; // plain member of "acme"

let db: Client;

type Role = { user: string } | "anon";

/** Run `fn` as a given user inside a transaction that is always rolled back. */
async function as<T>(role: Role, fn: (q: Client["query"]) => Promise<T>): Promise<T> {
  await db.query("begin");
  try {
    if (role === "anon") {
      await db.query("set local role anon");
    } else {
      await db.query("set local role authenticated");
      await db.query("select set_config('request.jwt.claim.sub', $1, true)", [role.user]);
    }
    return await fn(db.query.bind(db) as Client["query"]);
  } finally {
    await db.query("rollback");
  }
}

/** Same as `as`, but keeps the changes. Used to set up fixtures through the real API. */
async function asCommit<T>(role: { user: string }, fn: (q: Client["query"]) => Promise<T>): Promise<T> {
  await db.query("begin");
  try {
    await db.query("set local role authenticated");
    await db.query("select set_config('request.jwt.claim.sub', $1, true)", [role.user]);
    const out = await fn(db.query.bind(db) as Client["query"]);
    await db.query("commit");
    return out;
  } catch (e) {
    await db.query("rollback");
    throw e;
  }
}

let acmeId: string;
let globexId: string;
let acmeRepo: string;
let globexRepo: string;
let acmeDraft: string;
let acmePublished: string;

describe.skipIf(!url)("row level security", () => {
  beforeAll(async () => {
    db = new Client({ connectionString: url });
    await db.connect();

    // Fresh schema every run.
    await db.query("drop schema if exists public cascade; create schema public;");
    await db.query("drop schema if exists auth cascade;");
    await db.query(readFileSync(path.join(root, "supabase/tests/auth-stub.sql"), "utf8"));
    const dir = path.join(root, "supabase/migrations");
    for (const file of readdirSync(dir).sort()) {
      await db.query(readFileSync(path.join(dir, file), "utf8"));
    }
    await db.query("insert into auth.users (id) values ($1), ($2), ($3)", [ALICE, BOB, CARA]);

    // Fixtures, created the way the app creates them.
    acmeId = (
      await asCommit({ user: ALICE }, (q) => q("select id from public.create_workspace('Acme', 'acme')"))
    ).rows[0].id;
    globexId = (
      await asCommit({ user: BOB }, (q) => q("select id from public.create_workspace('Globex', 'globex')"))
    ).rows[0].id;

    // Cara joins Acme as a plain member (no invite UI yet, so add her directly).
    await db.query("insert into public.workspace_members (workspace_id, user_id, role) values ($1, $2, 'member')", [
      acmeId,
      CARA,
    ]);

    acmeRepo = (
      await asCommit({ user: ALICE }, (q) =>
        q("insert into public.repos (workspace_id, full_name) values ($1, 'acme/app') returning id", [acmeId]),
      )
    ).rows[0].id;
    globexRepo = (
      await asCommit({ user: BOB }, (q) =>
        q("insert into public.repos (workspace_id, full_name) values ($1, 'globex/api') returning id", [globexId]),
      )
    ).rows[0].id;

    acmeDraft = (
      await asCommit({ user: ALICE }, (q) =>
        q("insert into public.releases (workspace_id, repo_id, title) values ($1, $2, 'Draft notes') returning id", [
          acmeId,
          acmeRepo,
        ]),
      )
    ).rows[0].id;
    acmePublished = (
      await asCommit({ user: ALICE }, (q) =>
        q(
          `insert into public.releases (workspace_id, repo_id, title, body, status, published_at)
           values ($1, $2, 'v1.0', 'Hello', 'published', now()) returning id`,
          [acmeId, acmeRepo],
        ),
      )
    ).rows[0].id;
  });

  afterAll(async () => {
    await db?.end();
  });

  describe("reading", () => {
    it("a member sees their own workspace and its releases", async () => {
      await as({ user: ALICE }, async (q) => {
        expect((await q("select slug from public.workspaces")).rows.map((r) => r.slug)).toEqual(["acme"]);
        expect((await q("select id from public.releases")).rowCount).toBe(2);
      });
    });

    it("another team sees none of it", async () => {
      await as({ user: BOB }, async (q) => {
        expect((await q("select slug from public.workspaces")).rows.map((r) => r.slug)).toEqual(["globex"]);
        expect((await q("select id from public.releases where workspace_id = $1", [acmeId])).rowCount).toBe(0);
        expect((await q("select id from public.repos where workspace_id = $1", [acmeId])).rowCount).toBe(0);
        expect((await q("select * from public.workspace_members where workspace_id = $1", [acmeId])).rowCount).toBe(0);
      });
    });

    it("an anonymous visitor cannot read any table", async () => {
      for (const table of ["workspaces", "workspace_members", "repos", "releases", "generation_log"]) {
        await expect(as("anon", (q) => q(`select * from public.${table}`))).rejects.toThrow(/permission denied/);
      }
    });

    it("the public changelog shows published releases only, to anyone", async () => {
      const rows = (await as("anon", (q) => q("select * from public.public_changelog('acme')"))).rows;
      expect(rows.map((r) => r.release_id)).toEqual([acmePublished]);
      expect(rows[0].workspace_name).toBe("Acme");
    });

    it("the public changelog of an unknown team is empty", async () => {
      expect((await as("anon", (q) => q("select * from public.public_changelog('nope')"))).rowCount).toBe(0);
    });
  });

  describe("writing", () => {
    it("another team cannot add a release to someone else's workspace", async () => {
      await expect(
        as({ user: BOB }, (q) => q("insert into public.releases (workspace_id, title) values ($1, 'hack')", [acmeId])),
      ).rejects.toThrow(/row-level security/);
    });

    it("another team's update or delete touches zero rows", async () => {
      await as({ user: BOB }, async (q) => {
        expect((await q("update public.releases set title = 'pwned' where id = $1", [acmeDraft])).rowCount).toBe(0);
        expect((await q("delete from public.releases where id = $1", [acmeDraft])).rowCount).toBe(0);
        expect((await q("delete from public.repos where id = $1", [acmeRepo])).rowCount).toBe(0);
        expect((await q("update public.workspaces set name = 'pwned' where id = $1", [acmeId])).rowCount).toBe(0);
      });
    });

    it("a member cannot attach another team's repo to a release", async () => {
      await expect(
        as({ user: ALICE }, (q) =>
          q("insert into public.releases (workspace_id, repo_id, title) values ($1, $2, 'x')", [acmeId, globexRepo]),
        ),
      ).rejects.toThrow(/row-level security/);
      await expect(
        as({ user: ALICE }, (q) => q("update public.releases set repo_id = $1 where id = $2", [globexRepo, acmeDraft])),
      ).rejects.toThrow(/row-level security/);
    });

    it("a release cannot be moved into another workspace", async () => {
      await expect(
        as({ user: ALICE }, (q) => q("update public.releases set workspace_id = $1 where id = $2", [globexId, acmeDraft])),
      ).rejects.toThrow(/workspace_id cannot change|row-level security/);
    });

    it("nobody can add themselves to a team directly", async () => {
      await expect(
        as({ user: BOB }, (q) =>
          q("insert into public.workspace_members (workspace_id, user_id, role) values ($1, $2, 'owner')", [acmeId, BOB]),
        ),
      ).rejects.toThrow(/permission denied|row-level security/);
    });

    it("a plain member can edit releases but cannot delete the workspace", async () => {
      await as({ user: CARA }, async (q) => {
        expect((await q("update public.releases set title = 'Edited' where id = $1", [acmeDraft])).rowCount).toBe(1);
        expect((await q("delete from public.workspaces where id = $1", [acmeId])).rowCount).toBe(0);
      });
    });

    it("an owner can remove a member but not themselves", async () => {
      await as({ user: ALICE }, async (q) => {
        expect((await q("delete from public.workspace_members where user_id = $1", [ALICE])).rowCount).toBe(0);
        expect((await q("delete from public.workspace_members where user_id = $1", [CARA])).rowCount).toBe(1);
      });
    });

    it("signed-out callers cannot create a workspace", async () => {
      await expect(as("anon", (q) => q("select public.create_workspace('x', 'x')"))).rejects.toThrow(
        /permission denied/,
      );
    });
  });

  describe("daily AI limit log", () => {
    it("users can log only for themselves and cannot erase their history", async () => {
      await as({ user: BOB }, async (q) => {
        await q("insert into public.generation_log default values");
        await q("savepoint s");
        await expect(q("insert into public.generation_log (user_id) values ($1)", [ALICE])).rejects.toThrow(
          /row-level security/,
        );
        await q("rollback to savepoint s");
        await expect(q("delete from public.generation_log")).rejects.toThrow(/permission denied/);
      });
    });

    it("users cannot see each other's usage", async () => {
      await asCommit({ user: BOB }, (q) => q("insert into public.generation_log default values"));
      expect((await as({ user: ALICE }, (q) => q("select * from public.generation_log"))).rowCount).toBe(0);
    });
  });
});
