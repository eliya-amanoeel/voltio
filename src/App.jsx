import { useEffect } from 'react'
import { Routes, Route, Navigate, useLocation, useNavigationType } from 'react-router'
import { Toaster } from 'sonner'
import Header from './components/Header'
import Footer from './components/Footer'
import Home from './pages/Home'
import Tjanster from './pages/Tjanster'
import OmOss from './pages/OmOss'
import Kontakt from './pages/Kontakt'
import Integritet from './pages/Integritet'

export default function App() {
  const { pathname } = useLocation()
  const navigationType = useNavigationType()

  // A new page opens at its top. Back and forward (POP) are left to the browser, which returns to where you were.
  useEffect(() => {
    if (navigationType !== 'POP') window.scrollTo(0, 0)
  }, [pathname, navigationType])

  return (
    <>
      <Toaster position="top-center" richColors />
      <Header />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/tjanster" element={<Tjanster />} />
          <Route path="/om-oss" element={<OmOss />} />
          <Route path="/kontakt" element={<Kontakt />} />
          <Route path="/integritet" element={<Integritet />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
    </>
  )
}
