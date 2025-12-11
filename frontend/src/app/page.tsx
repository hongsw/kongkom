'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { useAuth } from '@/hooks/useAuth'

export default function HomePage() {
  const router = useRouter()
  const { user, loading } = useAuth()

  useEffect(() => {
    if (!loading) {
      if (user) {
        router.push('/dashboard')
      } else {
        router.push('/login')
      }
    }
  }, [user, loading, router])

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="animate-pulse">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-primary-500 rounded-full animate-bounce"></div>
          <div className="w-8 h-8 bg-primary-500 rounded-full animate-bounce delay-150"></div>
          <div className="w-8 h-8 bg-primary-500 rounded-full animate-bounce delay-300"></div>
        </div>
      </div>
    </div>
  )
}