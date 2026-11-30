

import Navbar from './components/Navbar.jsx'
import Footer from './components/Footer.jsx'
import Home from './pages/Home.jsx'
import Login from './pages/Login.jsx'
import Portal from './pages/Portal.jsx'
import HelpRequests from './pages/HelpRequests.jsx'
import GuidanceOverview from './pages/GuidanceOverview.jsx'
import './App.css'
import Register from './pages/Register.jsx'
import './pages/RequestPages.css'

function App() {
  const path = window.location.pathname
  const editMatch = path.match(/^\/hulpvraag\/([^/]+)\/bewerk$/)

  if (path === '/hulpvragen') {
    return <HelpRequests />
  }

  if (path === '/mijn-begeleidingen') {
    return <GuidanceOverview />
  }

  if (path === '/docent/begeleidingen') {
    return <GuidanceOverview teacherView />
  }

  if (path === '/docent/matches') {
    return <Portal initialPage="docent-matches" />
  }

  if (path === '/mijn-hulpvragen') {
    return <Portal initialPage="mijn-hulpvragen" />
  }

  if (path === '/hulpvraag/nieuw') {
    return <Portal initialPage="hulpvraag-nieuw" />
  }

  if (editMatch) {
    return (
      <Portal
        initialPage="hulpvraag-bewerken"
        initialRequestId={decodeURIComponent(editMatch[1])}
      />
    )
  }

  if (path === '/register') {
    return <Register />
  }

  if (path === '/portaal') {
    return <Portal />
  }

  return (
    <div className="app-shell">
      <Navbar />
      <div className="page-content">{path === '/login' ? <Login /> : <Home />}</div>
      <Footer />
    </div>
  )
}

export default App
