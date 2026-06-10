import type { Metadata } from 'next'
import { RegisterForm } from '@/components/auth/register-form'

export const metadata: Metadata = {
  title: 'Create Account',
  description: 'Join EventNest and start planning amazing events.',
}

export default function RegisterPage() {
  return <RegisterForm />
}
