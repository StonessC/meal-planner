import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const AuthContext = createContext({})

export function useAuth() {
  return useContext(AuthContext)
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [household, setHousehold] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      if (session?.user) {
        fetchProfile(session.user.id)
      } else {
        setLoading(false)
      }
    })

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      setUser(session?.user ?? null)
      if (session?.user) {
        await fetchProfile(session.user.id)
      } else {
        setProfile(null)
        setHousehold(null)
        setLoading(false)
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  async function fetchProfile(userId) {
    try {
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('*, households(*)')
        .eq('id', userId)
        .single()

      if (profileError) throw profileError

      setProfile(profileData)
      setHousehold(profileData?.households || null)
    } catch (error) {
      console.error('Error fetching profile:', error)
    } finally {
      setLoading(false)
    }
  }

  async function signInWithMagicLink(email) {
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: window.location.origin
      }
    })
    return { error }
  }

  async function signOut() {
    const { error } = await supabase.auth.signOut()
    return { error }
  }

  async function createHousehold(name) {
    if (!user) return { error: new Error('Not authenticated') }

    const { data, error } = await supabase
      .from('households')
      .insert({ name })
      .select()
      .single()

    if (error) return { error }

    // Update profile with household_id
    const { error: profileError } = await supabase
      .from('profiles')
      .update({ household_id: data.id })
      .eq('id', user.id)

    if (profileError) return { error: profileError }

    setHousehold(data)
    await fetchProfile(user.id)
    return { data }
  }

  async function joinHousehold(inviteCode) {
    if (!user) return { error: new Error('Not authenticated') }

    const { data: householdData, error: findError } = await supabase
      .from('households')
      .select('*')
      .eq('invite_code', inviteCode)
      .single()

    if (findError) return { error: new Error('Invalid invite code') }

    const { error: updateError } = await supabase
      .from('profiles')
      .update({ household_id: householdData.id })
      .eq('id', user.id)

    if (updateError) return { error: updateError }

    setHousehold(householdData)
    await fetchProfile(user.id)
    return { data: householdData }
  }

  const value = {
    user,
    profile,
    household,
    loading,
    signInWithMagicLink,
    signOut,
    createHousehold,
    joinHousehold,
    refreshProfile: () => user && fetchProfile(user.id)
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}
