"use server";

import { revalidatePath } from "next/cache";
import { FINISH_FORMATS, MAX_MINUTES, MAX_PAGES } from "@/lib/book-money";
import { ownerClient } from "@/lib/supabase/owner";

// Changing Spree Reading: only Alexandra (ownerClient). The rules live in the
// database (supabase/migrations/20261226150000_book_money.sql), which checks
// everything again and words its refusals for her.

export type FinishInput = { format: string; finishedOn: string; pages: number | null; minutes: number | null; reread: boolean };
type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };

const UUID = /^[0-9a-f-]{36}$/i;

function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw new Error(message);
}

function checkFinish(input: FinishInput) {
  check(input && FINISH_FORMATS.some((f) => f.value === input.format), "Pick the format you finished.");
  check(/^\d{4}-\d{2}-\d{2}$/.test(input.finishedOn), "Pick the day you finished it.");
  const whole = (n: number | null, max: number) => Number.isInteger(n) && n! >= 1 && n! <= max;
  if (input.format === "audiobook" && input.minutes !== null) check(whole(input.minutes, MAX_MINUTES), "Enter how long the audiobook is.");
  else check(whole(input.pages, MAX_PAGES), input.format === "audiobook" ? "Enter how long the audiobook is." : "Enter how many pages it has.");
  check(typeof input.reread === "boolean", "Say if it was your first time reading it.");
}

function refresh(titleId?: string | null) {
  revalidatePath("/");
  revalidatePath("/spree-reading", "layout");
  if (titleId) revalidatePath(`/books/${titleId}`);
}

async function result<T extends object>(work: () => Promise<T>): Promise<Result<T>> {
  try {
    return { ok: true, ...(await work()) };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message.replace("Book money", "Spree Reading") : "Couldn't save that." };
  }
}

// Returns the new finish, with what the database says it earned.
export async function addFinish(titleId: string, input: FinishInput): Promise<Result<{ id: string; amountCents: number }>> {
  return result(async () => {
    check(UUID.test(titleId), "That book wasn't found.");
    checkFinish(input);
    const { supabase } = await ownerClient();
    const { data: id, error } = await supabase.rpc("add_finish", {
      p_title_id: titleId,
      p_format: input.format,
      p_finished_on: input.finishedOn,
      p_pages: input.pages,
      p_reread: input.reread,
      p_minutes: input.minutes,
    });
    if (error) throw new Error(error.message);
    refresh(titleId);
    const { data, error: readError } = await supabase.from("book_finishes").select("amount_cents").eq("id", id).single();
    if (readError) throw new Error("It's saved. Open Spree Reading to see it.");
    return { id: id as string, amountCents: data.amount_cents as number };
  });
}

export async function updateFinish(id: string, input: FinishInput): Promise<Result> {
  return result(async () => {
    check(UUID.test(id), "That finished book wasn't found.");
    checkFinish(input);
    const { supabase } = await ownerClient();
    const { error } = await supabase.rpc("update_finish", {
      p_id: id,
      p_format: input.format,
      p_finished_on: input.finishedOn,
      p_pages: input.pages,
      p_reread: input.reread,
      p_minutes: input.minutes,
    });
    if (error) throw new Error(error.message);
    refresh();
    return {};
  });
}

// Takes the finish back and puts the book's status back as it was.
export async function undoFinish(id: string, titleId: string | null): Promise<Result> {
  return result(async () => {
    check(UUID.test(id) && (titleId === null || UUID.test(titleId)), "That finished book wasn't found.");
    const { supabase } = await ownerClient();
    const { error } = await supabase.rpc("undo_finish", { p_id: id });
    if (error) throw new Error(error.message);
    refresh(titleId);
    return {};
  });
}

// Changes the amount a round's bookmark fills toward. startsOn picks the
// round, which may not have a row until now.
export async function setEstimate(startsOn: string, cents: number): Promise<Result> {
  return result(async () => {
    check(/^\d{4}-\d{2}-\d{2}$/.test(startsOn), "That round wasn't found.");
    check(Number.isInteger(cents) && cents >= 100 && cents <= 10_000_000, "Enter an amount from $1 to $100,000.");
    const { supabase } = await ownerClient();
    const { data: roundId, error } = await supabase.rpc("book_money_round", { p_day: startsOn });
    if (error) throw new Error(error.message);
    const { error: saveError } = await supabase.from("book_money_rounds").update({ estimate_cents: cents }).eq("id", roundId);
    if (saveError) throw new Error(saveError.message);
    revalidatePath("/spree-reading", "layout");
    return {};
  });
}

const AMOUNT = "Enter an amount, like 18 or 18.50. It can be 0.";
const isAmount = (cents: number) => Number.isInteger(cents) && cents >= 0 && cents <= 10_000_000;

// What she took out for a cash-out day. Anything left carries over by itself.
export async function addCashOut(day: string, cents: number): Promise<Result> {
  return result(async () => {
    check(/^\d{4}-\d{2}-\d{2}$/.test(day), "That cash-out wasn't found.");
    check(isAmount(cents), AMOUNT);
    const { supabase } = await ownerClient();
    const { error } = await supabase.rpc("add_cash_out", { p_day: day, p_amount_cents: cents });
    if (error) throw new Error(error.message);
    refresh();
    return {};
  });
}

export async function updateCashOut(id: string, cents: number): Promise<Result> {
  return result(async () => {
    check(UUID.test(id), "That cash-out wasn't found.");
    check(isAmount(cents), AMOUNT);
    const { supabase } = await ownerClient();
    const { data, error } = await supabase.from("cash_outs").update({ amount_cents: cents }).eq("id", id).select("id").maybeSingle();
    if (error) throw new Error(error.message);
    check(data, "That cash-out wasn't found.");
    refresh();
    return {};
  });
}

export async function undoCashOut(id: string): Promise<Result> {
  return result(async () => {
    check(UUID.test(id), "That cash-out wasn't found.");
    const { supabase } = await ownerClient();
    const { data, error } = await supabase.from("cash_outs").delete().eq("id", id).select("id").maybeSingle();
    if (error) throw new Error(error.message);
    check(data, "That cash-out wasn't found.");
    refresh();
    return {};
  });
}

// What she spent on spree day. The fund starts again at $0 with a new round.
export async function addSpree(roundId: string, cents: number): Promise<Result> {
  return result(async () => {
    check(UUID.test(roundId), "That spree wasn't found.");
    check(isAmount(cents), AMOUNT);
    const { supabase } = await ownerClient();
    const { error } = await supabase.rpc("add_spree", { p_round_id: roundId, p_spent_cents: cents });
    if (error) throw new Error(error.message);
    refresh();
    return {};
  });
}

export async function updateSpree(id: string, cents: number): Promise<Result> {
  return result(async () => {
    check(UUID.test(id), "That spree wasn't found.");
    check(isAmount(cents), AMOUNT);
    const { supabase } = await ownerClient();
    const { data, error } = await supabase.from("book_sprees").update({ spent_cents: cents }).eq("id", id).select("id").maybeSingle();
    if (error) throw new Error(error.message);
    check(data, "That spree wasn't found.");
    refresh();
    return {};
  });
}

export async function undoSpree(id: string): Promise<Result> {
  return result(async () => {
    check(UUID.test(id), "That spree wasn't found.");
    const { supabase } = await ownerClient();
    const { data, error } = await supabase.from("book_sprees").delete().eq("id", id).select("id").maybeSingle();
    if (error) throw new Error(error.message);
    check(data, "That spree wasn't found.");
    refresh();
    return {};
  });
}
