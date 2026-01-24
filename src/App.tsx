import { Navigate, Route, Routes } from 'react-router-dom'
import LoadingSpinner from './components/LoadingSpinner'
import { useAuth } from './hooks/useAuth'
import ChatPage from './pages/ChatPage'
import LoginPage from './pages/LoginPage'

function App() {
  const { user, loading } = useAuth()

  if (loading) {
    return <LoadingSpinner />
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={
          user ? (
            <Navigate
              to="/"
              replace
            />
          ) : (
            <LoginPage />
          )
        }
      />
      <Route
        path="/*"
        element={
          user ? (
            <ChatPage />
          ) : (
            <Navigate
              to="/login"
              replace
            />
          )
        }
      />
    </Routes>
  )
}

export default App
