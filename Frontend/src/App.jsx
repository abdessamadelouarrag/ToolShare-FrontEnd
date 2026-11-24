import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthProvider'
import { GuestOnly, RequireAuth } from './components/RouteGuards'
import { AppLayout } from './components/AppLayout'
import { Home } from './pages/home'
import { Login } from './pages/Login'
import { Register } from './pages/Register'
import { Dashboard } from './pages/Dashboard'
import { StatusPage } from './pages/StatusPage'
import { Magasins } from './pages/Magasins'
import { MagasinDetail } from './pages/MagasinDetail'
import { MagasinForm } from './pages/MagasinForm'
import { Materiels } from './pages/Materiels'
import { MaterielDetail } from './pages/MaterielDetail'
import { MaterielForm } from './pages/MaterielForm'
import './App.css'

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Home />} />

          <Route element={<GuestOnly />}>
            <Route path="/login" element={<Login />} />
            <Route path="/setup" element={<Register setup />} />
          </Route>

          <Route element={<RequireAuth />}>
            <Route element={<AppLayout />}>
              <Route path="/dashboard" element={<Home />} />
              <Route path="/magasins" element={<Magasins />} />
              <Route path="/magasins/:id" element={<MagasinDetail />} />
              <Route path="/materiels" element={<Materiels />} />
              <Route path="/materiels/:id" element={<MaterielDetail />} />

              <Route element={<RequireAuth roles={['ADMIN']} />}>
                <Route path="/admin" element={<Dashboard />} />
                <Route path="/magasins/nouveau" element={<MagasinForm />} />
                <Route path="/magasins/:id/modifier" element={<MagasinForm />} />
              </Route>

              <Route element={<RequireAuth roles={['GESTIONNAIRE']} />}>
                <Route path="/manager" element={<Dashboard />} />
              </Route>

              <Route element={<RequireAuth roles={['UTILISATEUR']} />}>
                <Route path="/client" element={<Dashboard />} />
              </Route>

              <Route element={<RequireAuth roles={['ADMIN', 'GESTIONNAIRE']} />}>
                <Route path="/materiels/nouveau" element={<MaterielForm />} />
                <Route path="/materiels/:id/modifier" element={<MaterielForm />} />
              </Route>
            </Route>
          </Route>

          <Route element={<RequireAuth roles={['ADMIN', 'GESTIONNAIRE']} />}>
            <Route path="/register" element={<Register />} />
          </Route>

          <Route path="/forbidden" element={<StatusPage forbidden />} />
          <Route path="/404" element={<StatusPage />} />
          <Route path="*" element={<Navigate to="/404" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
