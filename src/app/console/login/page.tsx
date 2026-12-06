import { isFaceAuthRequired } from "@/lib/auth";
import LoginClient from "./LoginClient";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const faceRequired = await isFaceAuthRequired();
  return <LoginClient faceRequired={faceRequired} />;
}
