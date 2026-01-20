import { Outlet } from 'react-router-dom'
import Header from './Header'
import Navigation from './Navigation'

export default function AppLayout() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Header />
      <main className="flex-1 pb-20 md:pb-4">
        <Outlet />
      </main>
      <Navigation />
    </div>
  )
}
