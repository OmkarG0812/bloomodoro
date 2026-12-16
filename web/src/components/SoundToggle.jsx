import { play, setSoundOn } from '../sound/sound.js'
import useSoundOn from '../sound/useSoundOn.js'
import Icon from './Icon.jsx'

// A button that switches every Bloomodoro sound on or off.
// Pass className to style it for the place it sits in, and labelClassName
// to style (or hide on small screens) the words next to the icon.
function SoundToggle({ className, labelClassName, showLabel = true }) {
  const soundOn = useSoundOn()

  function toggle() {
    setSoundOn(!soundOn)
    if (!soundOn) play('pop') // a little hello, so you know it's back
  }

  return (
    <button
      type="button"
      className={className}
      onClick={toggle}
      aria-pressed={soundOn}
      aria-label={showLabel ? undefined : 'Sound'}
    >
      <Icon name={soundOn ? 'soundOn' : 'soundOff'} size={20} />
      {showLabel && <span className={labelClassName}>{soundOn ? 'Sound on' : 'Sound off'}</span>}
    </button>
  )
}

export default SoundToggle
