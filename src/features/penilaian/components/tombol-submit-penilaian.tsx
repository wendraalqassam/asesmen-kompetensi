"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { submitPenilaianAction } from "@/features/penilaian/actions";

export function TombolSubmitPenilaian({
  penugasanId,
  lengkap,
  sudahSubmit,
  bisaInput,
}: {
  penugasanId: string;
  lengkap: boolean;
  sudahSubmit: boolean;
  /** Target Jabatan sudah berstatus "berlangsung" — di luar itu, submit tidak diizinkan. */
  bisaInput: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  if (sudahSubmit) {
    return <p className="text-sm text-muted-foreground">Penilaian ini sudah disubmit dan terkunci.</p>;
  }
  if (!bisaInput) {
    return (
      <p className="text-sm text-muted-foreground">Penilaian belum bisa disubmit — Target Jabatan belum berlangsung.</p>
    );
  }

  function submit() {
    startTransition(async () => {
      const hasil = await submitPenilaianAction(penugasanId);
      if (hasil.ok) router.refresh();
      else toast.error(hasil.error);
    });
  }

  return (
    <Button onClick={submit} disabled={pending || !lengkap} size="lg">
      {pending ? "Mengirim..." : "Submit Penilaian"}
    </Button>
  );
}
