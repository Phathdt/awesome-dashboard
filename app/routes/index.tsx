import { type MetaFunction } from 'react-router'
import { Link } from 'react-router'
import { CheckSquare, ArrowRight, Users, Shield, Zap } from 'lucide-react'
import { Button } from '~/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card'
import { PublicLayout } from '~/components/layout/Layout'
import { useAuth } from '~/contexts/AuthContext'

export const meta: MetaFunction = () => {
  return [
    { title: 'Todo App - Organize Your Life' },
    { name: 'description', content: 'A modern, secure todo application built with React Router v7 and Supabase' },
  ]
}

// No server-side loader needed for SPA mode

export default function HomePage() {
  const { user, initialized } = useAuth()

  return (
    <PublicLayout>
      <div className="space-y-16">
        {/* Hero Section */}
        <section className="text-center space-y-6">
          <div className="flex justify-center">
            <CheckSquare className="h-16 w-16 text-primary" />
          </div>
          
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight">
            Organize Your Life
            <span className="text-primary block">Stay Productive</span>
          </h1>
          
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            A modern, secure todo application that helps you manage your tasks, 
            set priorities, and achieve your goals efficiently.
          </p>

          <div className="flex gap-4 justify-center">
            {user ? (
              <Link to="/dashboard">
                <Button size="lg">
                  Go to Dashboard
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/auth/register">
                  <Button size="lg">
                    Get Started Free
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/auth/login">
                  <Button variant="outline" size="lg">
                    Sign In
                  </Button>
                </Link>
              </>
            )}
          </div>
        </section>

        {/* Features Section */}
        <section className="grid gap-8 md:grid-cols-3">
          <Card className="text-center">
            <CardHeader>
              <Shield className="h-12 w-12 text-primary mx-auto mb-4" />
              <CardTitle>Secure & Private</CardTitle>
              <CardDescription>
                Your data is protected with enterprise-grade security and privacy controls
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <Zap className="h-12 w-12 text-primary mx-auto mb-4" />
              <CardTitle>Lightning Fast</CardTitle>
              <CardDescription>
                Built with modern web technologies for optimal performance and user experience
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <Users className="h-12 w-12 text-primary mx-auto mb-4" />
              <CardTitle>Team Ready</CardTitle>
              <CardDescription>
                Collaborate with team members and share todos with fine-grained permissions
              </CardDescription>
            </CardHeader>
          </Card>
        </section>

        {/* CTA Section */}
        {!user && (
          <section className="text-center space-y-6 bg-muted/50 rounded-lg p-8">
            <h2 className="text-3xl font-bold">Ready to get organized?</h2>
            <p className="text-lg text-muted-foreground">
              Join thousands of users who have transformed their productivity with our todo app.
            </p>
            <div className="flex gap-4 justify-center">
              <Link to="/auth/register">
                <Button size="lg">
                  Create Account
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>
          </section>
        )}
      </div>
    </PublicLayout>
  )
}