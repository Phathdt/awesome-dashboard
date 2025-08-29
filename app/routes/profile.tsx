import { ClientRouteGuard } from '~/components/auth/ClientRouteGuard'
import { Layout } from '~/components/layout/Layout'
import { ProfilePage } from '~/components/profile/ProfilePage'

export default function Profile() {
  return (
    <ClientRouteGuard>
      <Layout>
        <ProfilePage />
      </Layout>
    </ClientRouteGuard>
  )
}