import { authenticate } from "./store";

export async function submitAccount(action: unknown, inputEmail: unknown, inputPassword: unknown): Promise<{ error: string; confirmationRequired?: boolean }> {
  const email = typeof inputEmail === "string" ? inputEmail.trim().toLowerCase() : "";
  const password = typeof inputPassword === "string" ? inputPassword : "";
  if (action !== "signup" && action !== "signin") return { error: "Choose sign-in or account creation." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return { error: "Enter a valid email address." };
  }
  if (!password || password.length > 128 || (action === "signup" && password.length < 8)) {
    return { error: action === "signup" ? "Choose a password with 8–128 characters." : "Enter your password." };
  }

  try {
    return await authenticate(email, password, action === "signup");
  } catch (error) {
    console.error("Pane account request failed", error instanceof Error ? error.name : "Unknown error");
    return { error: "Pane couldn’t reach sign-in. Try again in a moment." };
  }
}
