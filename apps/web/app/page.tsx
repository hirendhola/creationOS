import { redirect } from 'next/navigation'

// Root / → dashboard (middleware handles unauthed → /login)
export default function RootPage() {
  redirect('/dashboard/home')
}
