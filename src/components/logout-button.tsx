"use client";

import { useFormStatus } from "react-dom";

import { logout } from "@/app/(auth)/actions";

function Button() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex min-h-9 items-center whitespace-nowrap rounded-lg border border-zinc-300 px-3 text-sm font-medium text-zinc-700 transition hover:bg-zinc-100 disabled:opacity-60"
    >
      {pending ? "กำลังออก..." : "ออกจากระบบ"}
    </button>
  );
}

export function LogoutButton() {
  return (
    <form action={logout}>
      <Button />
    </form>
  );
}
