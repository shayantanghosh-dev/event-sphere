import { RecoveryForm } from '@/components/auth/recovery-form'
import { ResetPasswordForm } from '@/components/auth/reset-password-form'

export const metadata = { title: 'Reset Password — Event Sphere' }

export default function ResetPasswordPage() {
  return process.env.EVENT_SPHERE_BACKEND==='atlas'?<RecoveryForm/>:<ResetPasswordForm />
}
