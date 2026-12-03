/**
 * Host helpers shared by middleware (edge) and server code. No Node-only imports here.
 */
export const ADMIN_INTERNAL_PREFIX = "/console";

export function adminHostnames(): string[] {
  return (process.env.ADMIN_HOSTNAMES ?? "admin.localhost")
    .split(",")
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean);
}

export function stripPort(host: string): string {
  return host.toLowerCase().replace(/:\d+$/, "");
}

export function isAdminHost(host: string | null | undefined): boolean {
  if (!host) return false;
  return adminHostnames().includes(stripPort(host));
}

export function siteUrl(path = ""): string {
  const base = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  return `${base}${path}`;
}

export function adminUrl(path = ""): string {
  const base = (process.env.NEXT_PUBLIC_ADMIN_URL ?? "http://admin.localhost:3000").replace(/\/$/, "");
  return `${base}${path}`;
}
