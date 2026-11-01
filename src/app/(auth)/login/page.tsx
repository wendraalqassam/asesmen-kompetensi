import { Suspense } from "react";
import { Landmark } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FormLogin } from "@/features/auth/components/form-login";

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <Landmark className="mx-auto size-8 text-primary" />
          <CardTitle className="mt-2">Penilaian Kompetensi</CardTitle>
          <CardDescription>Masuk untuk melanjutkan ke Assessment Center</CardDescription>
        </CardHeader>
        <CardContent>
          {/* Suspense: FormLogin memakai useSearchParams (param ?dari=) */}
          <Suspense>
            <FormLogin />
          </Suspense>
        </CardContent>
      </Card>
    </div>
  );
}
