"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, KeyRound, Lock } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";

const DEMO_ACCOUNTS = [
  { label: "Tenant Admin", email: "admin@meridiancloud.in", tenant: "Meridian Cloud" },
  { label: "HR Admin", email: "hr@meridiancloud.in", tenant: "Meridian Cloud" },
  { label: "Payroll Admin", email: "payroll@meridiancloud.in", tenant: "Meridian Cloud" },
  { label: "Payroll Reviewer", email: "reviewer@meridiancloud.in", tenant: "Meridian Cloud" },
  { label: "Manager", email: "manager@meridiancloud.in", tenant: "Meridian Cloud" },
  { label: "Employee", email: "employee@meridiancloud.in", tenant: "Meridian Cloud" },
  { label: "Super Admin", email: "superadmin@vetanos.in", tenant: "Platform" },
  { label: "Tenant 2 HR", email: "hr@apexfintech.in", tenant: "Apex FinTech" },
];

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = React.useState("hr@meridiancloud.in");
  const [password, setPassword] = React.useState("VetanOS@2026");
  const [error, setError] = React.useState<string | null>(null);
  const [isPending, setIsPending] = React.useState(false);

  async function submitLogin(targetEmail: string, targetPassword: string) {
    setError(null);
    setIsPending(true);
    try {
      const res = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail, password: targetPassword }),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Unable to sign in. Verify your credentials.");
        setIsPending(false);
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error while signing in. Please retry.");
      setIsPending(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void submitLogin(email, password);
  }

  return (
    <div className="login-form-shell flex w-full flex-col">
      <Card className="login-form-card">
        <CardHeader className="px-0 pt-0">
          <div className="mb-5">
            <h2 className="text-[21px] font-semibold tracking-tight">Welcome back</h2>
            <p className="mt-1.5 text-xs leading-5 text-muted-foreground">Sign in with your organization account to continue.</p>
          </div>
        </CardHeader>

        <CardContent className="px-0">
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="size-4" />
                <AlertTitle>Sign-in failed</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="login-email">Work email</FieldLabel>
                <Input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.in"
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="login-password">Password</FieldLabel>
                <Input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <FieldDescription>
                  Demo account password: <code>VetanOS@2026</code>
                </FieldDescription>
              </Field>
            </FieldGroup>

            <Button type="submit" disabled={isPending} className="h-10 w-full rounded-lg font-semibold">
              {isPending ? (
                <Spinner data-icon="inline-start" />
              ) : (
                <Lock data-icon="inline-start" />
              )}
              {isPending ? "Signing in..." : "Sign in"}
            </Button>
          </form>
        </CardContent>

        <Separator />

        <CardFooter className="flex flex-col items-start gap-3 px-0 pb-0 pt-4">
          <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <KeyRound className="size-3.5" />
            <span>Demo access</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {DEMO_ACCOUNTS.slice(0, 4).map((acc) => (
              <Button key={acc.email} type="button" variant="outline" size="sm" disabled={isPending}
                onClick={() => { setEmail(acc.email); setPassword("VetanOS@2026"); void submitLogin(acc.email, "VetanOS@2026"); }}>
                {acc.label}
              </Button>
            ))}
          </div>
          <details className="w-full border-t border-border pt-3">
            <summary className="cursor-pointer text-[11px] font-semibold text-muted-foreground">More demo roles</summary>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.slice(4).map((acc) => (
                <Button key={acc.email} type="button" variant="outline" size="sm" disabled={isPending}
                  onClick={() => { setEmail(acc.email); setPassword("VetanOS@2026"); void submitLogin(acc.email, "VetanOS@2026"); }}>
                  {acc.label}
                </Button>
              ))}
            </div>
          </details>
        </CardFooter>
      </Card>
    </div>
  );
}
