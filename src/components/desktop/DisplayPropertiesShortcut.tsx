import { icons } from '@/lib/icons'
import { useDesktop } from './DesktopContext'
import styles from './styles/displayProperties.module.css'

export function DisplayPropertiesShortcut() {
  const { openProperties } = useDesktop()

  return (
    <button
      type="button"
      className={styles.shortcut}
      aria-haspopup="dialog"
      onClick={openProperties}
    >
      <img
        src={icons.displayProperties}
        alt=""
        aria-hidden="true"
        className={styles.shortcutIcon}
        width={32}
        height={32}
        decoding="async"
      />
      <span className={styles.shortcutLabel}>Display Properties</span>
    </button>
  )
}
