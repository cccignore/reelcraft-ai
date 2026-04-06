import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth/request'
import DashboardShell from '@/components/dashboard/dashboard-shell'

export default async function TemplatesLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser()
  if (!user) redirect('/auth/login')
  return <DashboardShell user={user}>{children}</DashboardShell>
}
