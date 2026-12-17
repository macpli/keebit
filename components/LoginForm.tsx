import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { LoginFormClient } from "@/components/LoginFormClient";

export async function LoginForm({
  className,
  ...props
}: React.ComponentPropsWithoutRef<"div">) {
  const session = await auth();
  if (session) redirect("/");

  return <LoginFormClient className={className} {...props} />;
}
