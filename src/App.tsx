import { useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { fetchActiveShow } from './core/shows'
import { supabase } from './core/supabase'
import { AnswerPage } from './features/answer/AnswerPage'
import { ContentPage } from './features/content/ContentPage'
import { HomePage } from './features/home/HomePage'
import { HostPage } from './features/host/HostPage'
import { JoinPage } from './features/join/JoinPage'
import { ScreenPage } from './features/screen/ScreenPage'

/** De korte adresser følger den aktive quiz. */
function ToActive({ page }: { page: 'screen' | 'host' }) {
  const [showId, setShowId] = useState<string | null>(null)
  useEffect(() => void fetchActiveShow(supabase).then(setShowId), [])
  return showId && <Navigate to={`/${page}/${showId}`} replace />
}

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        {/* Korte genveje til showet. */}
        <Route path="/tv" element={<ToActive page="screen" />} />
        <Route path="/vaert" element={<ToActive page="host" />} />
        <Route path="/host/:showId" element={<HostPage />} />
        <Route path="/host/:showId/indhold" element={<ContentPage />} />
        <Route path="/screen/:showId" element={<ScreenPage />} />
        <Route path="/hold/:showId" element={<JoinPage />} />
        {/* Kort, så QR-koden er nem at scanne. */}
        <Route path="/svar" element={<AnswerPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
