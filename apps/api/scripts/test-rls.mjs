
import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";

const {
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY,
  TEST_STUDENT_A_EMAIL,
  TEST_STUDENT_A_PASSWORD,
  TEST_STUDENT_B_EMAIL,
  TEST_STUDENT_B_PASSWORD,
} = process.env;

const required = {
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY,
  TEST_STUDENT_A_EMAIL,
  TEST_STUDENT_A_PASSWORD,
  TEST_STUDENT_B_EMAIL,
  TEST_STUDENT_B_PASSWORD,
};

for (const [name, value] of Object.entries(required)) {
  if (!value) throw new Error(`Missing environment variable: ${name}`);
}

function client() {
  return createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
}

async function login(email, password) {
  const supabase = client();

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) throw error;
  assert.ok(data.user?.id, "Authenticated user ID missing");

  return { supabase, user: data.user };
}

async function ensureStudent(account, name) {
  const { error } = await account.supabase.from("students").insert({
    id: account.user.id,
    first_name: name,
    last_name: "RLSTest",
    contact_email: account.user.email,
  });

  // 23505 = profile already exists from a previous test run.
  if (error && error.code !== "23505") throw error;
}

async function main() {
  const a = await login(
    TEST_STUDENT_A_EMAIL,
    TEST_STUDENT_A_PASSWORD
  );

  const b = await login(
    TEST_STUDENT_B_EMAIL,
    TEST_STUDENT_B_PASSWORD
  );

  assert.notEqual(a.user.id, b.user.id);
  console.log("PASS: Two distinct users authenticated");

  await ensureStudent(a, "StudentA");
  await ensureStudent(b, "StudentB");
  console.log("PASS: Student profiles created or already exist");

  const own = await a.supabase
    .from("students")
    .select("id, first_name")
    .eq("id", a.user.id);

  if (own.error) throw own.error;
  assert.equal(own.data.length, 1);
  console.log("PASS: Student A can read own profile");

  const other = await a.supabase
    .from("students")
    .select("id")
    .eq("id", b.user.id);

  if (other.error) throw other.error;
  assert.equal(other.data.length, 0);
  console.log("PASS: Student A cannot read Student B's profile");

  const update = await a.supabase
    .from("students")
    .update({ first_name: "UnauthorizedChange" })
    .eq("id", b.user.id)
    .select("id");

  if (update.error) throw update.error;
  assert.equal(update.data.length, 0);
  console.log("PASS: Student A cannot update Student B's profile");

  const directory = await a.supabase
    .from("consultants")
    .select("id, first_name, last_name")
    .limit(5);

  if (directory.error) throw directory.error;
  console.log("PASS: Consultant directory is readable");

  const privateField = await a.supabase
    .from("consultants")
    .select("contact_email")
    .limit(1);

  assert.ok(
    privateField.error,
    "Consultant contact_email should not be readable"
  );
  console.log("PASS: Consultant private contact field is restricted");

  console.log("\nAll initial authenticated RLS checks passed.");
}

main().catch((error) => {
  console.error("\nRLS TEST FAILED:", error);
  process.exitCode = 1;
});
