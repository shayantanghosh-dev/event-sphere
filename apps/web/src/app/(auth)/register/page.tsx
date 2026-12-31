import type { Metadata } from 'next'
import { RegisterForm } from '@/components/auth/register-form'

export const metadata: Metadata = {
  title: 'Create Account',
  description: 'Join Event Sphere and start planning amazing events.',
}

export default async function RegisterPage({searchParams}:{searchParams:Promise<{role?:string}>}) {
  const {role}=await searchParams
  return <RegisterForm initialRole={role==='vendor'?'vendor':'customer'} />
}
