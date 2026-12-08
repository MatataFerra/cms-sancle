import { AuthFrame } from "@/features/auth/auth-ui";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return <AuthFrame>{children}</AuthFrame>;
}
