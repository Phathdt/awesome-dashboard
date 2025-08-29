import { useState } from 'react'

import { zodResolver } from '@hookform/resolvers/zod'

import { OAuthButtons } from '~/components/auth/OAuthButtons'
import { Button } from '~/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '~/components/ui/card'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '~/components/ui/form'
import { Input } from '~/components/ui/input'
import { useAuth } from '~/contexts/AuthContext'
import { cn } from '~/lib/utils'
import { registerSchema, type RegisterFormData } from '~/types/auth'
import { Eye, EyeOff, UserPlus } from 'lucide-react'
import { useForm } from 'react-hook-form'

interface RegisterFormProps {
  onSuccess?: () => void
  onSwitchToLogin?: () => void
  className?: string
}

export function RegisterForm({ onSuccess, onSwitchToLogin, className }: RegisterFormProps) {
  const { signUp, loading } = useAuth()
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const form = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      email: '',
      password: '',
      confirmPassword: '',
      fullName: '',
    },
  })

  const onSubmit = async (data: RegisterFormData) => {
    setError(null)
    setSuccessMessage(null)

    const result = await signUp(data)

    if (result.error) {
      setError(result.error)
    } else {
      setSuccessMessage('Account created! Please check your email to confirm your account.')
      form.reset()
      setTimeout(() => {
        onSuccess?.()
      }, 2000)
    }
  }

  const handleOAuthError = (oauthError: string) => {
    setError(oauthError)
  }

  return (
    <Card className={cn('w-full max-w-md', className)}>
      <CardHeader className='space-y-1'>
        <CardTitle className='text-2xl text-center'>Create account</CardTitle>
        <CardDescription className='text-center'>Enter your information to create your account</CardDescription>
      </CardHeader>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <CardContent className='space-y-4'>
            {error && (
              <div className='p-3 text-sm text-red-600 bg-red-50 rounded-md border border-red-200'>{error}</div>
            )}

            {successMessage && (
              <div className='p-3 text-sm text-green-600 bg-green-50 rounded-md border border-green-200'>
                {successMessage}
              </div>
            )}

            <FormField
              control={form.control}
              name='fullName'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Full Name</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      type='text'
                      placeholder='Enter your full name'
                      autoComplete='name'
                      disabled={loading}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name='email'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      type='email'
                      placeholder='Enter your email'
                      autoComplete='email'
                      disabled={loading}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name='password'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Password</FormLabel>
                  <FormControl>
                    <div className='relative'>
                      <Input
                        {...field}
                        type={showPassword ? 'text' : 'password'}
                        placeholder='Create a password'
                        autoComplete='new-password'
                        disabled={loading}
                        className='pr-10'
                      />
                      <Button
                        type='button'
                        variant='ghost'
                        size='sm'
                        className='absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent'
                        onClick={() => setShowPassword(!showPassword)}
                        disabled={loading}
                      >
                        {showPassword ? (
                          <EyeOff className='h-4 w-4 text-gray-500' />
                        ) : (
                          <Eye className='h-4 w-4 text-gray-500' />
                        )}
                      </Button>
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name='confirmPassword'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Confirm Password</FormLabel>
                  <FormControl>
                    <div className='relative'>
                      <Input
                        {...field}
                        type={showConfirmPassword ? 'text' : 'password'}
                        placeholder='Confirm your password'
                        autoComplete='new-password'
                        disabled={loading}
                        className='pr-10'
                      />
                      <Button
                        type='button'
                        variant='ghost'
                        size='sm'
                        className='absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent'
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        disabled={loading}
                      >
                        {showConfirmPassword ? (
                          <EyeOff className='h-4 w-4 text-gray-500' />
                        ) : (
                          <Eye className='h-4 w-4 text-gray-500' />
                        )}
                      </Button>
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>

          <CardFooter className='flex flex-col space-y-4'>
            <Button type='submit' className='w-full' disabled={loading || !form.formState.isValid}>
              {loading ? (
                <>
                  <div className='mr-2 h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent' />
                  Creating account...
                </>
              ) : (
                <>
                  <UserPlus className='mr-2 h-4 w-4' />
                  Create Account
                </>
              )}
            </Button>

            <OAuthButtons disabled={loading} onError={handleOAuthError} />

            {onSwitchToLogin && (
              <div className='text-center text-sm text-gray-600'>
                Already have an account?{' '}
                <Button
                  type='button'
                  variant='link'
                  className='h-auto p-0 text-sm font-medium'
                  onClick={onSwitchToLogin}
                  disabled={loading}
                >
                  Sign in
                </Button>
              </div>
            )}
          </CardFooter>
        </form>
      </Form>
    </Card>
  )
}
