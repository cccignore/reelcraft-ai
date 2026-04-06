import { redirect } from 'next/navigation'

/** 公开注册已关闭，直接重定向到登录页 */
export default function RegisterPage() {
  redirect('/auth/login')
}
