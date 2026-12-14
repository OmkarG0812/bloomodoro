import Button from './components/Button.jsx'
import './App.css'

// A temporary style guide that shows the design system working.
// The real landing page replaces it in the next step.
const palette = [
  { name: 'Cream', token: '--cream', job: 'Page background' },
  { name: 'Sakura', token: '--sakura', job: 'Cards and panels' },
  { name: 'Blossom', token: '--blossom', job: 'Highlights, progress' },
  { name: 'Rose', token: '--rose', job: 'Decoration only' },
  { name: 'Plum', token: '--plum', job: 'Buttons and links' },
  { name: 'Ink', token: '--ink', job: 'All text' },
  { name: 'Sage', token: '--sage', job: 'Leaves, decoration only' },
]

function App() {
  return (
    <main className="style-guide">
      <h1>Bloomodoro</h1>
      <p>Focus. Bloom. Repeat.</p>

      <div className="button-row">
        <Button>Keep going</Button>
        <Button variant="quiet">Stop anyway</Button>
      </div>

      <h2>Palette</h2>
      <ul className="swatches">
        {palette.map((color) => (
          <li key={color.token}>
            <span
              className="swatch"
              style={{ background: `var(${color.token})` }}
            />
            <strong>{color.name}</strong>
            <span className="swatch-job">{color.job}</span>
          </li>
        ))}
      </ul>
    </main>
  )
}

export default App
