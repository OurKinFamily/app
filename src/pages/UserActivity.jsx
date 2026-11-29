import { useOutletContext } from 'react-router-dom'
import { StatsPanel, AuditPanel } from '../ui/admin/users/UserSidePanels'

/** How much they use it, and who has changed their access. */
export function UserActivity() {
  const { d } = useOutletContext()
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'flex-start', maxWidth: 1000 }}>
      <div style={{ flex: '1 1 380px', minWidth: 0 }}><StatsPanel stats={d.stats} recent={[]} /></div>
      <div style={{ flex: '1 1 380px', minWidth: 0 }}><AuditPanel audit={d.audit} /></div>
    </div>
  )
}
