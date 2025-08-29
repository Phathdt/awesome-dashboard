import { Link, type MetaFunction } from 'react-router'
import { PublicLayout } from '~/components/layout/Layout'
import { Button } from '~/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card'
import { ArrowLeft, Home, Search } from 'lucide-react'

export const meta: MetaFunction = () => {
  return [
    { title: '404 - Page Not Found | Todo App' },
    { name: 'description', content: 'The page you are looking for could not be found.' },
  ]
}

export default function NotFoundPage() {
  return (
    <PublicLayout>
      <div className="min-h-[60vh] flex items-center justify-center">
        <Card className="max-w-md w-full">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 h-16 w-16 rounded-full bg-muted flex items-center justify-center">
              <Search className="h-8 w-8 text-muted-foreground" />
            </div>
            <CardTitle className="text-2xl">Page Not Found</CardTitle>
            <CardDescription>
              The page you are looking for doesn't exist or has been moved.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col gap-3">
              <Link to="/">
                <Button className="w-full">
                  <Home className="mr-2 h-4 w-4" />
                  Go Home
                </Button>
              </Link>
              <Button 
                variant="outline" 
                onClick={() => window.history.back()}
                className="w-full"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Go Back
              </Button>
            </div>
            <div className="text-center text-sm text-muted-foreground">
              <p>Error Code: 404</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </PublicLayout>
  )
}