import { useCallback, useEffect, useState } from 'react';
import AuctionOutputPanel from './components/AuctionOutputPanel';
import AuthScreen from './components/AuthScreen';
import HeaderBar from './components/HeaderBar';
import OrderEntryCard from './components/OrderEntryCard';
import {
  ApiError,
  getCurrentAuction,
  startNewRound,
  submitOrder,
} from './services/auctionApi';
import { getAuthenticatedUser, logoutUser } from './services/auth';
import type { AuctionState, AuthUser, OrderSide } from './types/auction';
import './App.css';

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [auction, setAuction] = useState<AuctionState | null>(null);
  const [hasLoadedAuction, setHasLoadedAuction] = useState(false);
  const [clockOffsetMs, setClockOffsetMs] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isStartingRound, setIsStartingRound] = useState(false);
  const [bannerError, setBannerError] = useState<string | null>(null);

  const applyAuctionData = useCallback((data: AuctionState | null) => {
    if (!data || !data.auction_id) {
      setAuction(null);
      setHasLoadedAuction(true);
      setBannerError(null);
      return;
    }

    const offset = new Date(data.server_time).getTime() - Date.now();
    const endMs = new Date(data.end_time).getTime();
    const remaining = Math.max(0, Math.ceil((endMs - (Date.now() + offset)) / 1000));

    setClockOffsetMs(offset);
    setRemainingSeconds(remaining);
    setAuction(data);
    setHasLoadedAuction(true);
    setBannerError(null);
  }, []);

  const refreshAuction = useCallback(async () => {
    if (!user) return;
    try {
      const data = await getCurrentAuction();
      applyAuctionData(data);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        applyAuctionData(null);
      } else {
        setHasLoadedAuction(true);
        setBannerError(err instanceof Error ? err.message : 'Unable to load auction status.');
      }
    }
  }, [user, applyAuctionData]);

  useEffect(() => {
    let cancelled = false;
    getAuthenticatedUser()
      .then((authedUser) => {
        if (!cancelled) {
          setUser(authedUser);
          setAuthChecked(true);
        }
      })
      .catch(() => {
        if (!cancelled) setAuthChecked(true);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!user) return undefined;
    let cancelled = false;

    getCurrentAuction()
      .then((data) => {
        if (!cancelled) applyAuctionData(data);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 404) {
          applyAuctionData(null);
        } else {
          setHasLoadedAuction(true);
          setBannerError(err instanceof Error ? err.message : 'Unable to load auction status.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [user, applyAuctionData]);

  useEffect(() => {
    if (!user || !auction || auction.status === 'COMPLETED') return undefined;

    const tickInterval = setInterval(() => {
      const endMs = new Date(auction.end_time).getTime();
      const serverNow = Date.now() + clockOffsetMs;
      const secs = Math.max(0, Math.ceil((endMs - serverNow) / 1000));
      setRemainingSeconds(secs);

      if (secs === 0 && auction.status === 'OPEN') {
        void refreshAuction();
      }
    }, 1000);

    return () => clearInterval(tickInterval);
  }, [user, auction, clockOffsetMs, refreshAuction]);

  useEffect(() => {
    if (!user || !auction || auction.status === 'COMPLETED') return undefined;
    if (remainingSeconds > 15 && auction.status === 'OPEN') return undefined;

    const pollInterval = setInterval(() => {
      void refreshAuction();
    }, 3000);

    return () => clearInterval(pollInterval);
  }, [user, auction, remainingSeconds, refreshAuction]);

  async function handleSubmitOrder({ side, pricePaise }: { side: OrderSide; pricePaise: number }) {
    if (!auction) return;
    setIsSubmitting(true);
    try {
      await submitOrder({
        auctionId: auction.auction_id,
        side,
        pricePaise,
      });
      await refreshAuction();
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleStartNewRound() {
    setIsStartingRound(true);
    setBannerError(null);
    try {
      await startNewRound();
      await refreshAuction();
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Failed to start auction round.');
    } finally {
      setIsStartingRound(false);
    }
  }

  async function handleSignOut() {
    await logoutUser();
    setUser(null);
    setAuction(null);
    setHasLoadedAuction(false);
    setBannerError(null);
  }

  if (!authChecked) {
    return (
      <main className="app-shell">
        <div className="loading-state">Checking session...</div>
      </main>
    );
  }

  if (!user) {
    return <AuthScreen onAuthenticated={setUser} />;
  }

  if (!hasLoadedAuction) {
    return (
      <main className="app-shell">
        <div className="loading-state">Loading auction state...</div>
      </main>
    );
  }

  return (
    <main className="app-shell">
      <HeaderBar
        auctionId={auction?.auction_id ?? null}
        status={auction?.status ?? null}
        userEmail={user.email}
        remainingSeconds={remainingSeconds}
        isOrganizer={user.isOrganizer}
        onStartNewRound={handleStartNewRound}
        isStartingRound={isStartingRound}
        onSignOut={handleSignOut}
      />

      {bannerError && (
        <div className="banner-error" role="alert">
          {bannerError}
        </div>
      )}

      {!auction ? (
        <section className="card sealed-state">
          <h3>No Active Auction Round</h3>
          <p>
            {user.isOrganizer
              ? 'Click "Start 5-Min Round" in the header above to open a new batch auction.'
              : 'Waiting for an organizer to open the next 5-minute batch auction round.'}
          </p>
        </section>
      ) : (
        <div className="main-grid">
          <OrderEntryCard
            auction={auction}
            myOrder={auction.my_order}
            onSubmitOrder={handleSubmitOrder}
            isSubmitting={isSubmitting}
          />

          <AuctionOutputPanel auction={auction} currentUserId={user.id} />
        </div>
      )}
    </main>
  );
}

