import { RecoveryForm } from '@/components/auth/recovery-form'
import { ForgotPasswordForm } from '@/components/auth/forgot-password-form'

export const metadata = { title: 'Forgot Password — Event Sphere' }

export default function ForgotPasswordPage() {
  return process.env.EVENT_SPHERE_BACKEND==='atlas'?<RecoveryForm/>:<ForgotPasswordForm />
}
