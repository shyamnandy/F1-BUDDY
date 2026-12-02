/** Admin sign-in: one password field. The password is cleared after every attempt and never kept. */
import { useState, type FormEvent } from "react";

import { ApiError } from "../../api/client";
import { useAdmin } from "../../state/admin";
import { Card } from "../ui/Card";
import { CONNECTION_HINT } from "../ui/ErrorState";
import { FIELD, LABEL, PRIMARY } from "./styles";

export function LoginCard() {
  const { signIn, notice } = useAdmin();
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (pending || password === "") return;
    setPending(true);
    setError(null);
    try {
      await signIn(password);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : CONNECTION_HINT);
    } finally {
      setPassword("");
      setPending(false);
    }
  };

  return (
    <Card title="Admin sign-in" className="min-w-0 lg:max-w-xl">
      {notice && <p role="status" className="mb-3 rounded-lg bg-seg px-3 py-2 text-[14px] text-fg">{notice}</p>}
      <form onSubmit={(e) => void submit(e)} className="grid gap-3">
        <div>
          <label htmlFor="admin-password" className={LABEL}>Admin password</label>
          <input id="admin-password" type="password" autoComplete="current-password" value={password}
            onChange={(e) => setPassword(e.target.value)} className={`${FIELD} w-full`} />
        </div>
        {error && <p role="alert" className="text-[14px] text-red">{error}</p>}
        <div>
          <button type="submit" disabled={pending} className={PRIMARY}>{pending ? "Signing in…" : "Sign in"}</button>
        </div>
      </form>
      <p className="mt-3 text-[13px] text-muted">
        Admin controls start and stop replays and run anomaly detection. Everything else is public.
      </p>
    </Card>
  );
}
