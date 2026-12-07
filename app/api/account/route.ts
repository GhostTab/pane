import { signOut } from "@/lib/store";
import { submitAccount } from "@/lib/account-form";

export async function POST(request: Request) {
  const data = await request.json().catch(() => null);
  if (data?.action === "signout") {
    await signOut();
    return Response.json({ ok: true });
  }
  const { error, confirmationRequired } = await submitAccount(data?.action, data?.email, data?.password);
  return error ? Response.json({ error }, { status: 400 }) : Response.json({ ok: true, confirmationRequired });
}
