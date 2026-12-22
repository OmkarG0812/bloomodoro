import { Route, Routes } from 'react-router'
import { GuestOnly, RequireAuth } from './auth/RouteGuards.jsx'
import NumberBloom from './games/NumberBloom.jsx'
import PetalPairs from './games/PetalPairs.jsx'
import SakurooSays from './games/SakurooSays.jsx'
import AppLayout from './layouts/AppLayout.jsx'
import Blurt from './pages/Blurt.jsx'
import ComingSoon from './pages/ComingSoon.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Deck from './pages/Deck.jsx'
import Focus from './pages/Focus.jsx'
import Forest from './pages/Forest.jsx'
import Games from './pages/Games.jsx'
import Landing from './pages/Landing.jsx'
import Leaderboard from './pages/Leaderboard.jsx'
import Login from './pages/Login.jsx'
import NotFound from './pages/NotFound.jsx'
import Recall from './pages/Recall.jsx'
import SignUp from './pages/SignUp.jsx'
import Study from './pages/Study.jsx'

// Sections in the sidebar that aren't built yet
const SOON = [
  {
    path: '/tasks',
    title: 'Tasks',
    description:
      'A full page for planning tasks and goals. For now, add today’s tasks on your Home page.',
  },
  {
    path: '/reports',
    title: 'Reports',
    description: 'Your study hours, week by week and month by month.',
  },
  { path: '/settings', title: 'Settings', description: 'Timer lengths, sounds and your profile.' },
]

// Which page shows for which address.
// "*" catches any address that doesn't match the others.
function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route
        path="/login"
        element={
          <GuestOnly>
            <Login />
          </GuestOnly>
        }
      />
      <Route
        path="/signup"
        element={
          <GuestOnly>
            <SignUp />
          </GuestOnly>
        }
      />

      {/* The focus timer is full screen, so it sits outside the sidebar layout */}
      <Route
        path="/focus"
        element={
          <RequireAuth>
            <Focus />
          </RequireAuth>
        }
      />

      {/* Every page in here gets the sidebar, and only logged-in students can see them */}
      <Route
        element={
          <RequireAuth>
            <AppLayout />
          </RequireAuth>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/forest" element={<Forest />} />
        <Route path="/recall" element={<Recall />} />
        <Route path="/recall/decks/:deckId" element={<Deck />} />
        <Route path="/recall/decks/:deckId/study" element={<Study />} />
        <Route path="/recall/blurt" element={<Blurt />} />
        <Route path="/games" element={<Games />} />
        <Route path="/games/pairs" element={<PetalPairs />} />
        <Route path="/games/says" element={<SakurooSays />} />
        <Route path="/games/numbers" element={<NumberBloom />} />
        <Route path="/leaderboard" element={<Leaderboard />} />
        {SOON.map((section) => (
          <Route
            key={section.path}
            path={section.path}
            element={<ComingSoon title={section.title} description={section.description} />}
          />
        ))}
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

export default App
