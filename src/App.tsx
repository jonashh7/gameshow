import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { ContentPage } from './features/content/ContentPage'
import { HomePage } from './features/home/HomePage'
import { HostPage } from './features/host/HostPage'
import { ScreenPage } from './features/screen/ScreenPage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/host/:showId" element={<HostPage />} />
        <Route path="/host/:showId/indhold" element={<ContentPage />} />
        <Route path="/screen/:showId" element={<ScreenPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
