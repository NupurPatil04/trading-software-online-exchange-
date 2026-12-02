import type { AuctionStatus } from '../types/auction';

interface HeaderBarProps {
  auctionId: string | null;
  status: AuctionStatus | null;
  userEmail: string;
  remainingSeconds: number;
  isOrganizer: boolean;
  onStartNewRound: () => void;
  isStartingRound: boolean;
  onSignOut: () => void;
}

function formatCountdown(remainingSeconds: number): string {
  const clamped = Math.max(0, Math.floor(remainingSeconds));
  const mins = String(Math.floor(clamped / 60)).padStart(2, '0');
  const secs = String(clamped % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

export default function HeaderBar({
  auctionId,
  status,
  userEmail,
  remainingSeconds,
  isOrganizer,
  onStartNewRound,
  isStartingRound,
  onSignOut,
}: HeaderBarProps) {
  const isUrgent = status === 'OPEN' && remainingSeconds <= 30;
  const canStartRound = isOrganizer && status !== 'OPEN';

  return (
    <header className="header-bar">
      <div className="header-left">
        <div className="brand-mark">CDA</div>
        <div>
          <div className="brand-title-row">
            <h1 className="brand-title">Batch Call Auction</h1>
            {auctionId && <span className="round-badge">Round {auctionId}</span>}
            {status && <span className={`status-pill status-${status.toLowerCase()}`}>{status}</span>}
          </div>
          <div className="user-row">
            <span className="user-subtitle">Signed in as {userEmail}</span>
            <button type="button" className="text-action-btn" onClick={onSignOut}>
              Sign out
            </button>
          </div>
        </div>
      </div>

      <div className="header-right">
        {canStartRound && (
          <button
            type="button"
            className="start-round-btn"
            onClick={onStartNewRound}
            disabled={isStartingRound}
          >
            {isStartingRound ? 'Starting...' : 'Start 5-Min Round'}
          </button>
        )}

        <div className="timer-box" aria-live="polite">
          <span className="timer-label">
            {status === 'OPEN' ? 'Round Closes In' : 'Round Status'}
          </span>
          <span className={`timer-value ${isUrgent ? 'timer-urgent' : ''}`}>
            {status === 'OPEN' ? formatCountdown(remainingSeconds) : '00:00'}
          </span>
        </div>
      </div>
    </header>
  );
}

