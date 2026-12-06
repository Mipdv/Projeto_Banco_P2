import { Outlet } from 'react-router-dom'
import Header from './Header'
import Footer from './Footer'
import { EspecialistaProvider } from '../contexts/EspecialistaContext'

export default function Layout() {
  return (
    <EspecialistaProvider>
      <Header />
      <main><Outlet /></main>
      <Footer />
    </EspecialistaProvider>
  )
}
