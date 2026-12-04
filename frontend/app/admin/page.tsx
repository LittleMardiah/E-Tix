import { redirect } from 'next/navigation';

/**
 * Direct entry point for /admin.
 * Authentication and RBAC are enforced by AdminLayout (useRoleGuard('admin'))
 * and backend admin endpoints; this redirect simply keeps /admin working cleanly.
 */
export default function AdminIndexPage() {
  redirect('/admin/dashboard');
}
