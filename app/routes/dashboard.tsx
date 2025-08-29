import { ClientRouteGuard } from '~/components/auth/ClientRouteGuard'
import { EnhancedDashboard } from '~/components/dashboard/EnhancedDashboard'
import { Layout } from '~/components/layout/Layout'
import { type MetaFunction } from 'react-router'

export const meta: MetaFunction = () => {
  return [{ title: 'Dashboard | Todo App' }, { name: 'description', content: 'Your personal todo dashboard' }]
}

// No server-side loader needed for SPA mode

export default function DashboardPage() {
  return (
    <ClientRouteGuard>
      <Layout>
        <EnhancedDashboard />
      </Layout>
    </ClientRouteGuard>
  )
}
