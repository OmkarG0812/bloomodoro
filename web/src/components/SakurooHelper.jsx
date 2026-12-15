import { useState } from 'react'
import sakurooImage from '../assets/sakuroo-idle.webp'
import Icon from './Icon.jsx'
import styles from './SakurooHelper.module.css'

// Sakuroo waits in the corner of every page. The chatbot itself comes later;
// for now, clicking him says hello and explains what's coming.
function SakurooHelper() {
  const [open, setOpen] = useState(false)

  return (
    <div className={styles.helper}>
      <div className={styles.bubble} aria-live="polite">
        {open && (
          <>
            <p>
              Hi, I'm Sakuroo! Soon you'll be able to ask me your study doubts
              right here.
            </p>
            <button
              type="button"
              className={styles.close}
              onClick={() => setOpen(false)}
              aria-label="Close"
            >
              <Icon name="close" size={16} />
            </button>
          </>
        )}
      </div>

      <button
        type="button"
        className={styles.button}
        onClick={() => setOpen((isOpen) => !isOpen)}
        aria-expanded={open}
        aria-label="Talk to Sakuroo"
      >
        <img src={sakurooImage} width="200" height="152" alt="" />
      </button>
    </div>
  )
}

export default SakurooHelper
