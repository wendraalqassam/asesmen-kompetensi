"use client";

import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

// Mode terang/gelap adalah preferensi per pengguna (cookie), terpisah dari
// tema instansi (data-theme) yang dipilih admin.
export function ModeToggle() {
  function toggle() {
    const gelap = document.documentElement.classList.toggle("dark");
    document.cookie = `jpt_mode=${gelap ? "dark" : "light"}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
  }

  return (
    <Button variant="ghost" size="icon" onClick={toggle} aria-label="Ganti mode terang/gelap">
      <Sun className="size-4 dark:hidden" />
      <Moon className="size-4 hidden dark:block" />
    </Button>
  );
}
