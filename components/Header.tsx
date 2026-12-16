"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase";

export default function Header() {
  const router = useRouter();

  async function signOut() {
    await createClient().auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  return (
    <header className="topbar">
      <Link href="/lists" className="brand">
        Tickoff
      </Link>
      <button className="btn btn-ghost" onClick={signOut}>
        Log out
      </button>
    </header>
  );
}
