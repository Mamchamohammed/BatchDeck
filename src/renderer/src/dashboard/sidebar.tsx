import { Icon, type IconName } from '../components/ui'
import logo from '../../../../resources/batchdeck.png'

export type Section = 'Overview' | 'Scripts' | 'Settings'

const links: { label: Section; icon: IconName }[] = [
  { label: 'Overview', icon: 'overview' },
  { label: 'Scripts', icon: 'folder' },
  { label: 'Settings', icon: 'settings' }
]
export function Sidebar({
  section,
  navigate,
  directory,
  openFolder
}: {
  section: Section
  navigate: (section: Section) => void
  directory?: string
  openFolder: () => void
}): React.JSX.Element {
  return (
    <aside className="sidebar">
      <div className="app-brand">
        <img className="brand-icon" src={logo} alt="" />
        <span className="brand-name">BatchDeck</span>
      </div>
      <nav aria-label="Workspace" className="sidebar-nav">
        <span className="nav-label">Workspace</span>
        {links.map(({ label, icon }) => (
          <button
            key={label}
            type="button"
            className={`nav-button ${section === label ? 'nav-active' : ''}`}
            aria-current={section === label ? 'page' : undefined}
            onClick={() => navigate(label)}
          >
            <Icon name={icon} />
            <span>{label}</span>
          </button>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <button
          type="button"
          className="folder-button"
          onClick={openFolder}
          disabled={!directory}
          title={directory || 'Open scripts folder'}
        >
          <Icon name="folder" />
          <span>Open scripts folder</span>
          <Icon name="external" />
        </button>
      </div>
    </aside>
  )
}
