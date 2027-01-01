import { BrowserRouter, Navigate, Route, Routes, useParams } from 'react-router'
import { useActiveShow } from './core/useActiveShow'
import { AnswerPage } from './features/answer/AnswerPage'
import { ContentPage } from './features/content/ContentPage'
import { HomePage } from './features/home/HomePage'
import { HostPage } from './features/host/HostPage'
import { JoinPage } from './features/join/JoinPage'
import { ScreenPage } from './features/screen/ScreenPage'

/** Skærmen bliver på /tv og skifter selv quiz, når der vælges en anden i kontrolpanelet. */
function ActiveScreen() {
  const [showId] = useActiveShow()
  return showId && <ScreenPage showId={showId} />
}

function ScreenOf() {
  const { showId = '' } = useParams()
  return <ScreenPage showId={showId} />
}

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        {/* Korte genveje til showet. */}
        <Route path="/tv" element={<ActiveScreen />} />
        <Route path="/vaert" element={<HostPage />} />
        {/* Der er kun ét kontrolpanel. De gamle adresser fører derhen. */}
        <Route path="/host/:showId" element={<Navigate to="/vaert" replace />} />
        <Route path="/host/:showId/indhold" element={<ContentPage />} />
        <Route path="/screen/:showId" element={<ScreenOf />} />
        <Route path="/hold/:showId" element={<JoinPage />} />
        {/* Kort, så QR-koden er nem at scanne. */}
        <Route path="/svar" element={<AnswerPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
