import { AuthForm } from "../AuthForm";

export const metadata = {
  title: "Reset password",
  description: "Request a secure password reset link for your WellCraft account.",
};

export default function ForgotPasswordPage() {
  return <AuthForm initialMode="forgot" />;
}
