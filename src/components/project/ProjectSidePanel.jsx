import { useState } from 'react';
import { ProjectChat } from './ProjectChat';
import { TeamNotes } from './TeamNotes';

/**
 * Right-hand panel on the developer and admin project pages:
 * the client chat and the private Team notes, one tab each.
 */
export function ProjectSidePanel({ chat, team, chatLabel = 'Client chat', openFlags = 0, defaultTab = 'chat' }) {
  const [tab, setTab] = useState(defaultTab);

  return (
    <div>
      <div className="st-tabs" role="tablist" aria-label="Project conversations">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'chat'}
          className={`st-tab ${tab === 'chat' ? 'is-active' : ''}`}
          onClick={() => setTab('chat')}
        >
          {chatLabel}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'team'}
          className={`st-tab is-team ${tab === 'team' ? 'is-active' : ''}`}
          onClick={() => setTab('team')}
        >
          Team notes
          {openFlags > 0 && <span className="st-dot">{openFlags}</span>}
        </button>
      </div>

      {/* Both stay mounted so live updates keep arriving on the hidden tab. */}
      <div hidden={tab !== 'chat'}>
        <ProjectChat {...chat} visible={tab === 'chat'} />
      </div>
      <div hidden={tab !== 'team'}>
        <TeamNotes {...team} visible={tab === 'team'} />
      </div>
    </div>
  );
}
