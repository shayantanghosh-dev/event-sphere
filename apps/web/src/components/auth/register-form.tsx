'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import Link from 'next/link'
import { Eye, EyeOff, Mail, Lock, User, Building2, Users } from 'lucide-react'
import { toast } from 'sonner'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'
import { registerSchema, type RegisterInput } from '@/lib/validations/auth'
import { signUp, signInWithGoogle } from '@/lib/auth/actions'

const ROLES = [
  {
    value: 'customer' as const,
    label: 'Plan Events',
    description: 'I want to plan and manage events',
    icon: Users,
    emoji: '🎉',
  },
  {
    value: 'vendor' as const,
    label: 'Offer Services',
    description: 'I provide event-related services',
    icon: Building2,
    emoji: '🏢',
  },
]

export function RegisterForm({ initialRole = "customer" }: { initialRole?: "customer" | "vendor" }) {
  const [showPassword, setShowPassword] = useState(false)
  const [success, setSuccess] = useState(false)
  const [recoveryCode,setRecoveryCode]=useState('')
  const atlas = process.env.NEXT_PUBLIC_EVENT_SPHERE_BACKEND === 'atlas'

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { role: initialRole },
  })

  const selectedRole = watch('role')

  async function onSubmit(data: RegisterInput) {
    const result = await signUp(data)
    if (result && 'error' in result && result.error) {
      toast.error(result.error)
    } else {
      if(result&&'recoveryCode' in result&&result.recoveryCode)setRecoveryCode(result.recoveryCode)
      setSuccess(true)
    }
  }

  async function handleGoogleSignIn() {
    const result = await signInWithGoogle()
    if (result?.error) {
      toast.error(result.error)
    }
  }

  if (success) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center space-y-4"
      >
        
        <h2 className="text-xl font-bold">{atlas ? "Account created" : "Check your inbox"}</h2>
        <p className="text-muted-foreground text-sm">
          {atlas ? 'Your portfolio account is ready. Sign in to start planning. Use a unique demo password and fictional event details.' : 'Check your email to activate your account and start planning.'}
        </p>
        {recoveryCode&&<div className="rounded-lg border p-3 text-left"><p className="font-medium text-sm">Save your one-time account recovery code</p><code className="break-all select-all text-xs">{recoveryCode}</code><p className="text-xs text-muted-foreground mt-2">Email verification is not enabled in this demo. Store the recovery code privately; it is shown only now.</p></div>}
        <Button asChild variant="outline" className="w-full">
          <Link href="/login">Back to Sign In</Link>
        </Button>
      </motion.div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Create your account</h1>
        <p className="text-muted-foreground mt-1">Join thousands planning amazing events</p>
      </div>

      {/* Role Selection */}
      <div className="space-y-2">
        <Label>I want to...</Label>
        <div className="grid grid-cols-2 gap-3">
          {ROLES.map((role) => (
            <button
              key={role.value}
              type="button"
              onClick={() => setValue('role', role.value)}
              className={cn(
                'relative flex flex-col items-start gap-1 rounded-xl border p-4 text-left transition-all duration-200',
                selectedRole === role.value
                  ? 'border-primary bg-primary/5 ring-2 ring-primary ring-offset-1'
                  : 'border-border hover:border-primary/50 hover:bg-muted/50'
              )}
            >
              <span className="text-xl">{role.emoji}</span>
              <span className="font-semibold text-sm">{role.label}</span>
              <span className="text-xs text-muted-foreground leading-tight">
                {role.description}
              </span>
              {selectedRole === role.value && (
                <div className="absolute right-2 top-2 h-2 w-2 rounded-full bg-primary" />
              )}
            </button>
          ))}
        </div>
        {errors.role && <p className="text-xs text-destructive">{errors.role.message}</p>}
      </div>

      {process.env.NEXT_PUBLIC_GOOGLE_OAUTH_ENABLED === "true" && <>
      <Button
        type="button"
        variant="outline"
        className="w-full"
        onClick={handleGoogleSignIn}
      >
        <svg viewBox="0 0 24 24" className="size-4">
          <path
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            fill="#4285F4"
          />
          <path
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            fill="#34A853"
          />
          <path
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            fill="#FBBC05"
          />
          <path
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            fill="#EA4335"
          />
        </svg>
        Continue with Google
      </Button>

      <div className="flex items-center gap-3">
        <Separator className="flex-1" />
        <span className="text-xs text-muted-foreground">or</span>
        <Separator className="flex-1" />
      </div>
      </>}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="full_name">Full name</Label>
          <div className="relative">
            <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="full_name"
              type="text"
              placeholder="Priya Sharma"
              className="pl-9"
              error={!!errors.full_name}
              {...register('full_name')}
            />
          </div>
          {errors.full_name && (
            <p className="text-xs text-destructive">{errors.full_name.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="email">Email address</Label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="email"
              type="email"
              placeholder="you@example.com"
              className="pl-9"
              error={!!errors.email}
              {...register('email')}
            />
          </div>
          {errors.email && (
            <p className="text-xs text-destructive">{errors.email.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              placeholder="••••••••"
              className="pl-9 pr-9"
              error={!!errors.password}
              {...register('password')}
            />
            <button
              type="button"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword((v) => !v)}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.password && (
            <p className="text-xs text-destructive">{errors.password.message}</p>
          )}
        </div>

        <Button type="submit" className="w-full" loading={isSubmitting}>
          Create account
        </Button>
      </form>

      <p className="text-center text-xs text-muted-foreground">
        By creating an account, you agree to our{' '}
        <Link href="/terms" className="text-primary hover:underline">
          Terms of Service
        </Link>{' '}
        and{' '}
        <Link href="/privacy" className="text-primary hover:underline">
          Privacy Policy
        </Link>
      </p>

      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{' '}
        <Link href="/login" className="text-primary font-medium hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  )
}
