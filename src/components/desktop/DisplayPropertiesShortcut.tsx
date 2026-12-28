import { icons } from '@/lib/icons'
import { useDesktop } from './DesktopContext'
import styles from './styles/displayProperties.module.css'

export function DisplayPropertiesShortcut({
  browserRight,
  browserBottom,
}: {
  browserRight: number
  browserBottom: number
}) {
  const { openProperties } = useDesktop()

  return (
    <div
      className={styles.shortcutArea}
      style={{ left: browserRight, top: browserBottom }}
    >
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
          width={28}
          height={28}
          decoding="async"
        />
        <span className={styles.shortcutLabel}>
          Display
          <br />
          Properties
        </span>
      </button>
    </div>
  )
}
