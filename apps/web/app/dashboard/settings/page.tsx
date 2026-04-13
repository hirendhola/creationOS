'use client'

import { redirect } from 'next/navigation'

// /dashboard/settings → /dashboard/settings/general
export default function SettingsRootPage() {
  redirect('/dashboard/settings/general')
}
