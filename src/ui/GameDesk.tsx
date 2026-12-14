import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
} from 'react';
import type { Action } from '../core/actions';
import { getPassengerView, reduceSession } from '../core/engine';
import type { ContentBundle, GameSession, Stage } from '../core/types';
import {
  browserStorage,
  restoreSessionProgress,
  saveProgress,
  type RestoreResult,
} from '../storage/progress';
import { recordDailyResult } from '../storage/daily-results';
import { PassengerDesk } from './PassengerDesk';
import { ResultView } from './ResultView';
import { Rulebook } from './Rulebook';
import { StageSummary } from './StageSummary';
import { Icon } from './Icons';
import type { LookupFilter } from './ruleMatching';

export interface DeskMetadata {
  title: string;
  flightLabel: string;
  departureLabel: string;
  notice: string;
  tutorial?: string;
  kind: 'DAILY' | 'PRACTICE' | 'TRAINING';
  airport: string;
  historical?: boolean;
  network?: Stage['network'];
  corridor?: Stage['corridor'];
  corridors?: Array<{
    stageTitle: string;
    airport: string;
    corridor: NonNullable<Stage['corridor']>;
  }>;
}

interface DeskState {
  session: GameSession | null;
  notice: string;
  error: string;
}

let atlasWarmed = false;

const RESTORE_NOTICES: Record<RestoreResult['status'], string> = {
  RESTORED: 'Your saved progress has been restored.',
  EMPTY: '',
  INVALID: 'Your saved progress could not be read. You can start a new shift.',
  INCOMPATIBLE:
    'Your saved progress uses an incompatible version. You can start a new shift.',
  UNAVAILABLE:
    'Saving is unavailable in this browser. You can still play while this page stays open.',
};

export function GameDesk({
  content,
  metadata,
  initialSession,
  onExit,
  onStatusChange,
  dailyDate,
  today,
  onChangeDailyDate,
  onPlayToday,
}: {
  content: ContentBundle;
  metadata: DeskMetadata;
  initialSession: GameSession;
  onExit: () => void;
  onStatusChange?: (status: 'ACTIVE' | 'COMPLETED' | 'RECOVERY') => void;
  dailyDate?: string;
  today?: string;
  onChangeDailyDate?: (nextDate: string) => void;
  onPlayToday?: () => void;
}) {
  const [storage] = useState(browserStorage);
  const [state, dispatch] = useReducer(
    (
      current: DeskState,
      action: Action | { type: 'START_SESSION' } | { type: 'DISMISS_NOTICE' },
    ): DeskState => {
      if (action.type === 'DISMISS_NOTICE') {
        return { ...current, notice: '' };
      }
      if (action.type === 'START_SESSION')
        return {
          session: structuredClone(initialSession),
          notice: '',
          error: '',
        };
      if (!current.session) return current;
      try {
        return {
          ...current,
          session: reduceSession(current.session, action, content),
          error: '',
        };
      } catch (error) {
        return {
          ...current,
          error:
            error instanceof Error
              ? error.message
              : 'That action could not be completed.',
        };
      }
    },
    undefined,
    () => {
      const restored = restoreSessionProgress(storage, content, initialSession);
      const notice =
        initialSession.challenge.kind === 'DAILY'
          ? RESTORE_NOTICES[restored.status].replace('stage', 'challenge')
          : RESTORE_NOTICES[restored.status];
      // Enter Counter 01 directly for fresh sessions and blocked-storage sessions;
      // pause only for incompatible/corrupt saves so user data is never overwritten silently.
      if (restored.status === 'EMPTY' || restored.status === 'UNAVAILABLE') {
        return {
          session: structuredClone(initialSession),
          notice,
          error: '',
        };
      }
      return {
        session: restored.session,
        notice,
        error: '',
      };
    },
  );

  const [saveStatus, setSaveStatus] = useState('');
  const [confirmRestart, setConfirmRestart] = useState(false);
  const [shiftInfoOpen, setShiftInfoOpen] = useState(false);
  const [pane, setPane] = useState<'PASSENGER' | 'REFERENCE'>('PASSENGER');
  const [activeLookup, setActiveLookup] = useState<LookupFilter | null>(null);
  const [hasUsedManual, setHasUsedManual] = useState(false);
  const [selectedDocId, setSelectedDocId] = useState<string>('');

  const searchInputRef = useRef<HTMLInputElement>(null);
  const restartTriggerRef = useRef<HTMLButtonElement>(null);
  const drawerRestartTriggerRef = useRef<HTMLButtonElement>(null);
  const keepPlayingRef = useRef<HTMLButtonElement>(null);
  const wasConfirmRestartRef = useRef(false);

  const { session } = state;
  const scoring = content.manifest.scoring;
  const maximumScore =
    initialSession.caseIds.length *
    (scoring.correctDecision + scoring.appropriateInquiry + scoring.efficiency);

  useLayoutEffect(() => {
    if (!onStatusChange) return;
    if (!session) onStatusChange('RECOVERY');
    else if (session.status === 'COMPLETED') onStatusChange('COMPLETED');
    else onStatusChange('ACTIVE');
  }, [session, onStatusChange]);

  useEffect(() => {
    if (!session) return;
    const messages = [
      saveProgress(storage, session)
        ? 'Progress saved on this device.'
        : 'Progress cannot be saved. You can still play while this page stays open.',
    ];
    if (session.challenge.kind === 'DAILY' && session.status === 'COMPLETED') {
      const result = recordDailyResult(
        storage,
        session,
        new Date().toISOString(),
      );
      messages.push(
        result === 'SAVED' || result === 'ALREADY_SAVED'
          ? 'Your first daily result is saved. Replays do not replace it.'
          : 'The daily result could not be saved. Existing records have been kept.',
      );
    }
    setSaveStatus(messages.join(' '));
  }, [storage, session]);

  const passengerCase =
    session && session.status !== 'COMPLETED'
      ? content.cases.find(
          (item) => item.id === session.caseIds[session.passengerIndex],
        )!
      : null;

  const snapshot = passengerCase
    ? content.ruleSnapshots.find(
        (item) => item.id === passengerCase.ruleSnapshotId,
      )!
    : null;

  const passengerView =
    session && passengerCase ? getPassengerView(session, content) : null;

  // Warm compressed country-pattern atlases once when a shift opens so offline card flips work cleanly.
  useEffect(() => {
    if (atlasWarmed || typeof Image === 'undefined') return;
    atlasWarmed = true;
    for (const file of [
      'issuer-patterns-v1.webp',
      'issuer-patterns-corridors-v1.webp',
    ]) {
      const img = new Image();
      img.src = `${import.meta.env.BASE_URL}art/documents/${file}`;
    }
  }, []);

  // Reset per-passenger lookup filter and default face-up document on passenger change.
  useEffect(() => {
    setActiveLookup(null);
    setSelectedDocId(passengerCase?.initiallyPresentedDocumentIds[0] ?? '');
  }, [passengerCase?.id]);

  // Focus management for inline restart confirmation (prevents focus dropping to body).
  useEffect(() => {
    if (confirmRestart) {
      wasConfirmRestartRef.current = true;
      keepPlayingRef.current?.focus();
    } else if (wasConfirmRestartRef.current) {
      wasConfirmRestartRef.current = false;
      (restartTriggerRef.current ?? drawerRestartTriggerRef.current)?.focus();
    }
  }, [confirmRestart]);

  // Lightweight keyboard shortcuts while working the desk.
  useEffect(() => {
    if (!session || session.status === 'COMPLETED' || !passengerView) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const inField =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (event.key === 'Escape') {
        if (document.querySelector('dialog[open]')) return;
        if (confirmRestart) {
          setConfirmRestart(false);
          return;
        }
        if (shiftInfoOpen) {
          setShiftInfoOpen(false);
          return;
        }
        if (activeLookup) {
          setActiveLookup(null);
        }
        return;
      }

      if (inField || event.metaKey || event.ctrlKey || event.altKey) return;

      if (event.key === '/') {
        event.preventDefault();
        setPane('REFERENCE');
        requestAnimationFrame(() => searchInputRef.current?.focus());
        return;
      }

      if (/^[1-9]$/.test(event.key)) {
        const idx = Number(event.key) - 1;
        const doc = passengerView.documents[idx];
        if (doc) {
          setSelectedDocId(doc.id);
          if (session.status === 'IN_PROGRESS') {
            dispatch({ type: 'INSPECT_DOCUMENT', documentId: doc.id });
          }
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [session, passengerView, confirmRestart, shiftInfoOpen, activeLookup]);

  const start = () => {
    setConfirmRestart(false);
    setShiftInfoOpen(false);
    setActiveLookup(null);
    setPane('PASSENGER');
    dispatch({ type: 'START_SESSION' });
  };

  const handleOpenRule = useCallback(
    (ruleId: string) => {
      setHasUsedManual(true);
      if (session?.status === 'IN_PROGRESS') {
        dispatch({ type: 'OPEN_RULE', ruleId });
      }
    },
    [session?.status],
  );

  const handleLookup = useCallback((filter: LookupFilter) => {
    setHasUsedManual(true);
    setActiveLookup((current) => (current?.id === filter.id ? null : filter));
    setPane('REFERENCE');
  }, []);

  const isDailyArchiveView = Boolean(
    metadata.kind === 'DAILY' && dailyDate && today && dailyDate !== today,
  );

  return (
    <div className="shift-workspace">
      {session && session.status !== 'COMPLETED' ? (
        <header className="counter-hud" aria-label="Active shift counter">
          <div className="counter-hud-left">
            <button
              type="button"
              className="hud-back-btn"
              onClick={onExit}
              aria-label="Back to terminal"
            >
              <Icon name="back" />
              <span>Terminal</span>
            </button>
            <div className="counter-sign">
              <Icon name="plane" />
              <span>
                {passengerCase?.itinerary[0]?.from ?? metadata.airport}
                <small>COUNTER 01</small>
              </span>
            </div>
            <div className="hud-shift-title">
              <h1>{metadata.title}</h1>
              <div className="hud-badges">
                {metadata.kind === 'TRAINING' && (
                  <span className="hud-pill hud-pill-training">
                    Illustrative training
                  </span>
                )}
                {metadata.historical && (
                  <span className="hud-pill hud-pill-historical">
                    Historical · {passengerCase?.travelDate}
                  </span>
                )}
                {metadata.kind === 'DAILY' && dailyDate && (
                  <span className="hud-pill hud-pill-daily">
                    Daily · {dailyDate} UTC
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="counter-hud-right">
            <div
              className="hud-progress"
              aria-label={`${session.results.length} of ${session.caseIds.length} passengers reviewed`}
            >
              <span className="hud-progress-count">
                {session.results.length}/{session.caseIds.length}
              </span>
              <div className="queue-progress" aria-hidden="true">
                {session.caseIds.map((id, index) => {
                  const done = session.results[index];
                  const cls = done
                    ? done.correct
                      ? 'reviewed'
                      : 'reviewed-wrong'
                    : index === session.passengerIndex
                      ? 'current'
                      : '';
                  return <span key={id} className={cls} />;
                })}
              </div>
            </div>

            <div className="hud-score">
              <strong>
                Score: {session.totalScore} / {maximumScore}
              </strong>
            </div>

            <button
              type="button"
              className={`hud-info-btn ${shiftInfoOpen ? 'is-open' : ''}`}
              aria-expanded={shiftInfoOpen}
              aria-controls="shift-info-drawer"
              onClick={() => setShiftInfoOpen((open) => !open)}
            >
              <Icon name="info" />
              <span>Shift info</span>
            </button>
          </div>
        </header>
      ) : (
        <header className="shift-strip">
          <div className="counter-sign">
            <Icon name="plane" />
            <span>
              {metadata.airport}
              <small>COUNTER 01</small>
            </span>
          </div>
          <div className="shift-identity">
            <h2>{metadata.title}</h2>
            <p className="shift-route">{metadata.flightLabel}</p>
            <p>{metadata.departureLabel}</p>
          </div>
          <div className="shift-score">
            <span>
              {session
                ? `${session.results.length} / ${session.caseIds.length} reviewed`
                : `${initialSession.caseIds.length} passengers`}
            </span>
            {session && (
              <strong>
                Score: {session.totalScore} / {maximumScore}
              </strong>
            )}
          </div>
        </header>
      )}

      {shiftInfoOpen && session && session.status !== 'COMPLETED' && (
        <section
          id="shift-info-drawer"
          className="panel shift-info-drawer"
          aria-label="Shift details and settings"
        >
          <div className="shift-info-grid">
            <div>
              <h3>{metadata.title}</h3>
              <p className="shift-info-route">
                {metadata.flightLabel} · {metadata.departureLabel}
              </p>
              {metadata.tutorial && <p>{metadata.tutorial}</p>}
              {metadata.network && (
                <p className="shift-info-network">
                  Modeled on {metadata.network.modeledOn} (hubs:{' '}
                  {metadata.network.hubs.join(' / ')}). Route references:{' '}
                  {metadata.network.sources.map((source, index) => (
                    <span key={source.url}>
                      {index > 0 && ' · '}
                      <a href={source.url} target="_blank" rel="noreferrer">
                        {source.publisher} network {index + 1}
                      </a>
                    </span>
                  ))}
                </p>
              )}
              {metadata.corridor && (
                <p className="shift-info-network">
                  <strong>{metadata.corridor.series}</strong> ·{' '}
                  {metadata.corridor.tagline} Route references:{' '}
                  {metadata.corridor.sources.map((source, index) => (
                    <span key={source.url}>
                      {index > 0 && ' · '}
                      <a href={source.url} target="_blank" rel="noreferrer">
                        {source.publisher}
                      </a>
                    </span>
                  ))}
                </p>
              )}
              {!metadata.corridor &&
                metadata.corridors?.map((entry) => (
                  <p key={entry.airport} className="shift-info-network">
                    <strong>
                      {entry.airport} · {entry.stageTitle}
                    </strong>{' '}
                    — {entry.corridor.tagline} Route references:{' '}
                    {entry.corridor.sources.map((source, index) => (
                      <span key={source.url}>
                        {index > 0 && ' · '}
                        <a href={source.url} target="_blank" rel="noreferrer">
                          {source.publisher}
                        </a>
                      </span>
                    ))}
                  </p>
                ))}
              <p className="shift-info-scoring">
                <strong>Scoring:</strong> No timer. A correct evidence-backed
                decision earns up to{' '}
                {scoring.correctDecision +
                  scoring.appropriateInquiry +
                  scoring.efficiency}{' '}
                points ({scoring.correctDecision} decision +{' '}
                {scoring.appropriateInquiry} inquiry + {scoring.efficiency}{' '}
                efficiency). Justified checks are free; each unnecessary
                question costs {scoring.extraQuestionPenalty} efficiency points.
              </p>
              <p className="shift-info-notice">{metadata.notice}</p>
            </div>

            <div className="shift-info-controls">
              {metadata.kind === 'DAILY' &&
                dailyDate &&
                today &&
                onChangeDailyDate && (
                  <div className="drawer-date-choice">
                    <label htmlFor="daily-date">Daily UTC date</label>
                    <input
                      id="daily-date"
                      aria-label="Daily UTC date"
                      type="date"
                      value={dailyDate}
                      onChange={(event) =>
                        onChangeDailyDate(event.target.value)
                      }
                    />
                    <p>Today is {today} UTC</p>
                  </div>
                )}

              <div className="drawer-actions">
                <button
                  ref={drawerRestartTriggerRef}
                  type="button"
                  onClick={() => setConfirmRestart(true)}
                >
                  Restart
                </button>
                <button
                  type="button"
                  className="button-primary"
                  onClick={() => setShiftInfoOpen(false)}
                >
                  Back to counter
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {isDailyArchiveView && onPlayToday && (
        <div className="archive-notice" role="status">
          <span>
            Today is {today} UTC — you’re playing the {dailyDate} shift.
          </span>
          <button type="button" className="text-button" onClick={onPlayToday}>
            Play today's challenge
          </button>
        </div>
      )}

      {session &&
        (state.notice ||
          (metadata.kind === 'TRAINING' && session.status !== 'COMPLETED')) && (
          <div className="desk-status-strip">
            {metadata.kind === 'TRAINING' && session.status !== 'COMPLETED' && (
              <p className="notice illustrative-notice">{metadata.notice}</p>
            )}
            {state.notice && (
              <div className="status-toast" role="status">
                <span>{state.notice}</span>
                <button
                  type="button"
                  className="toast-dismiss-btn"
                  aria-label="Dismiss notice"
                  onClick={() => dispatch({ type: 'DISMISS_NOTICE' })}
                >
                  ×
                </button>
              </div>
            )}
          </div>
        )}

      {session && session.status === 'COMPLETED' && saveStatus && (
        <p role="status" className="completed-save-note">
          {saveStatus}
        </p>
      )}

      {state.error && (
        <p className="notice" role="alert">
          {state.error}
        </p>
      )}

      {!session ? (
        <section
          className="panel recovery-panel"
          aria-labelledby="recovery-heading"
        >
          <h2 id="recovery-heading">Start a fresh shift</h2>
          <p>
            {state.notice || 'Saved progress for this shift cannot be resumed.'}
          </p>
          <button type="button" className="button-primary" onClick={start}>
            {initialSession.challenge.kind === 'DAILY'
              ? 'Start daily shift'
              : 'Start shift'}
            <Icon name="arrow" />
          </button>
        </section>
      ) : session.status === 'COMPLETED' ? (
        <StageSummary
          session={session}
          content={content}
          maximumScore={maximumScore}
          onRestart={start}
          onExit={onExit}
          shiftTitle={`${metadata.airport} · ${metadata.title}`}
        />
      ) : (
        <>
          <nav className="desk-tabs" aria-label="Desk panels">
            <button
              type="button"
              aria-pressed={pane === 'PASSENGER'}
              aria-controls="passenger-pane"
              onClick={() => setPane('PASSENGER')}
            >
              <Icon name="ticket" />
              Passenger
            </button>
            <button
              type="button"
              aria-pressed={pane === 'REFERENCE'}
              aria-controls="reference-pane"
              onClick={() => setPane('REFERENCE')}
            >
              <Icon name="book" />
              Travel reference
              {activeLookup && (
                <span className="tab-filter-dot" aria-label="Filtered" />
              )}
            </button>
          </nav>

          <div className="desk-layout">
            <div
              id="passenger-pane"
              className="passenger-pane"
              data-mobile-active={pane === 'PASSENGER'}
            >
              <PassengerDesk
                key={`passenger-${passengerCase!.id}`}
                session={session}
                content={content}
                dispatch={dispatch}
                onLookup={handleLookup}
                activeLookupId={activeLookup?.id}
                showOnboardingHint={
                  session.passengerIndex === 0 && !hasUsedManual
                }
                selectedDocId={selectedDocId}
                onSelectDoc={setSelectedDocId}
                resultSlot={
                  session.status === 'AWAITING_NEXT' ? (
                    <ResultView
                      key={passengerCase!.id}
                      result={session.results.at(-1)!}
                      passengerCase={passengerCase!}
                      snapshot={snapshot!}
                      isLast={
                        session.passengerIndex === session.caseIds.length - 1
                      }
                      onNext={() => {
                        setPane('PASSENGER');
                        setActiveLookup(null);
                        dispatch({ type: 'NEXT_PASSENGER' });
                      }}
                      summaryLabel="View shift report"
                    />
                  ) : undefined
                }
              />
            </div>

            <div
              id="reference-pane"
              className="reference-pane"
              data-mobile-active={pane === 'REFERENCE'}
            >
              <Rulebook
                key={`rulebook-${passengerCase!.id}`}
                snapshot={snapshot!}
                itinerary={passengerCase!.itinerary}
                passenger={passengerCase!.passenger}
                travelDate={passengerCase!.travelDate}
                documents={passengerView!.documents}
                openedRuleIds={session.openedRuleIds}
                activeLookup={activeLookup}
                onClearLookup={() => setActiveLookup(null)}
                onBack={() => setPane('PASSENGER')}
                onOpenRule={handleOpenRule}
                searchInputRef={searchInputRef}
              />
            </div>
          </div>

          <div className="desk-utility-row">
            {confirmRestart ? (
              <section
                className="panel restart-confirmation"
                aria-label="Restart shift"
              >
                <p>
                  Restart this shift? This clears your current progress on this
                  device. Your first completed daily result is kept.
                </p>
                <div className="actions">
                  <button
                    ref={keepPlayingRef}
                    type="button"
                    onClick={() => setConfirmRestart(false)}
                  >
                    Keep playing
                  </button>
                  <button type="button" onClick={start}>
                    Restart shift
                  </button>
                </div>
              </section>
            ) : (
              <div className="desk-utility-bar">
                <span className="desk-save-indicator" role="status">
                  {saveStatus || 'Autosaves on this device'}
                </span>
                <button
                  ref={restartTriggerRef}
                  className="restart text-button"
                  type="button"
                  onClick={() => setConfirmRestart(true)}
                >
                  Restart
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
