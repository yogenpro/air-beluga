import { useEffect, useMemo, useState } from 'react';
import { DateSchema } from '../content/schemas';
import {
  dailyForDate,
  dailyVersionForDate,
  type ContentLibrary,
} from '../content/library';
import { createDailySession, createStageSession } from '../core/engine';
import { utcDate } from '../core/daily';
import type { ContentBundle, Stage } from '../core/types';
import { browserStorage, restoreSessionProgress } from '../storage/progress';
import { readDailyResults } from '../storage/daily-results';
import { DailyHistory } from './DailyHistory';
import { GameDesk } from './GameDesk';
import { BelugaMark, Icon } from './Icons';

type Mode = 'HOME' | 'STAGE' | 'TRAINING' | 'DAILY' | 'RESULTS';
interface Route {
  mode: Mode;
  stageId: string;
  date: string;
}

function readRoute(): Route {
  const params = new URLSearchParams(location.search);
  const value = params.get('mode')?.toUpperCase();
  const mode =
    value && ['STAGE', 'TRAINING', 'DAILY', 'RESULTS'].includes(value)
      ? (value as Mode)
      : 'HOME';
  const date = params.get('date');
  return {
    mode,
    stageId: params.get('stage') ?? '',
    date: DateSchema.safeParse(date).success ? date! : utcDate(new Date()),
  };
}

export function displayDate(value: string) {
  return new Intl.DateTimeFormat('en', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${value}T12:00:00Z`));
}

function getDaily(library: ContentLibrary, date: string) {
  try {
    if (!DateSchema.safeParse(date).success)
      return { error: 'Choose a valid UTC date.' };
    return (
      dailyForDate(library, date) ?? {
        error: `Daily shifts begin on ${library.index.dailySchedule[0]?.from ?? 'a future date'}. You can visit Training in the meantime.`,
      }
    );
  } catch (error) {
    return {
      error:
        error instanceof Error
          ? error.message
          : 'This daily shift is unavailable.',
    };
  }
}

function dailyDeskDetails(
  content: ContentBundle,
  poolId: string,
  caseIds: string[],
) {
  const pool = content.dailyPools.find((entry) => entry.id === poolId);
  const singleStage = pool?.stageId
    ? content.stages.find((stage) => stage.id === pool.stageId)
    : !pool?.stageIds && pool?.title
      ? content.stages.find(
          (stage) => stage.title === pool.title && Boolean(stage.corridor),
        )
      : undefined;
  const linkedStages = singleStage
    ? [singleStage]
    : (pool?.stageIds ?? [])
        .map((id) => content.stages.find((stage) => stage.id === id))
        .filter((stage): stage is Stage => Boolean(stage));
  const airport = [
    ...new Set(
      caseIds.map(
        (id) =>
          content.cases.find((item) => item.id === id)!.itinerary[0]!.from,
      ),
    ),
  ].join(' / ');
  const corridors = linkedStages
    .filter((stage) => stage.corridor)
    .map((stage) => ({
      stageTitle: stage.title,
      airport: stage.departureAirport,
      corridor: stage.corridor!,
    }));
  const summary = singleStage
    ? `${singleStage.departureAirport} · ${singleStage.title}`
    : pool?.title
      ? `${linkedStages.map((stage) => stage.departureAirport).join(' / ') || airport} · ${pool.title}`
      : undefined;
  return {
    title: pool?.title ?? singleStage?.title ?? 'Daily documents desk',
    flightLabel:
      pool?.flightLabel ??
      singleStage?.flightLabel ??
      'Air Beluga · curated passenger queue',
    tutorial:
      pool?.tutorial ??
      singleStage?.tutorial ??
      'Read each passenger’s itinerary, inspect their documents, and ask a question when something is missing. Everyone gets the same queue. Your first completed result is kept on this device.',
    notice: pool!.notice,
    airport,
    summary,
    network: singleStage?.network,
    corridor: singleStage?.corridor,
    corridors: !singleStage && corridors.length > 0 ? corridors : undefined,
  };
}

function isFirstTimePlayer(): boolean {
  const storage = browserStorage();
  if (!storage) return true;
  const history = readDailyResults(storage);
  if (history.status === 'READY' && history.entries.length > 0) return false;
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (key?.startsWith('air-beluga:')) return false;
    }
  } catch {
    return true;
  }
  return true;
}

export function GameLibrary({
  library,
  onEnsureVersions,
}: {
  library: ContentLibrary;
  onEnsureVersions?: (versions: string[]) => void;
}) {
  const content = library.current;
  const [today, setToday] = useState(() => utcDate(new Date()));
  const [route, setRoute] = useState(readRoute);
  const [deskStatus, setDeskStatus] = useState<
    'ACTIVE' | 'COMPLETED' | 'RECOVERY'
  >('ACTIVE');
  const { mode, stageId, date } = route;

  const dateVersion =
    mode === 'DAILY' ? dailyVersionForDate(library.index, date) : null;
  const todayVersion =
    mode === 'HOME' ? dailyVersionForDate(library.index, today) : null;

  useEffect(() => {
    const needed: string[] = [];
    if (
      dateVersion &&
      !library.versions[dateVersion] &&
      !library.unavailableVersions.includes(dateVersion)
    ) {
      needed.push(dateVersion);
    }
    if (
      todayVersion &&
      !library.versions[todayVersion] &&
      !library.unavailableVersions.includes(todayVersion)
    ) {
      needed.push(todayVersion);
    }
    if (needed.length > 0) onEnsureVersions?.(needed);
  }, [
    dateVersion,
    todayVersion,
    library.versions,
    library.unavailableVersions,
    onEnsureVersions,
  ]);

  const isLoadingDaily = Boolean(
    dateVersion &&
    !library.versions[dateVersion] &&
    !library.unavailableVersions.includes(dateVersion),
  );
  const isLoadingToday = Boolean(
    todayVersion &&
    !library.versions[todayVersion] &&
    !library.unavailableVersions.includes(todayVersion),
  );

  useEffect(() => {
    const timer = setInterval(() => setToday(utcDate(new Date())), 60_000);
    const onPop = () => {
      setDeskStatus('ACTIVE');
      setRoute(readRoute());
    };
    window.addEventListener('popstate', onPop);
    return () => {
      clearInterval(timer);
      window.removeEventListener('popstate', onPop);
    };
  }, []);

  function navigate(next: Partial<Route> & { mode: Mode }) {
    const updated = { ...route, ...next };
    const url = new URL(location.href);
    url.search = '';
    url.hash = '';
    if (updated.mode !== 'HOME')
      url.searchParams.set('mode', updated.mode.toLowerCase());
    if (updated.mode === 'STAGE' && updated.stageId)
      url.searchParams.set('stage', updated.stageId);
    if (updated.mode === 'DAILY') url.searchParams.set('date', updated.date);
    history.pushState(null, '', url);
    setDeskStatus('ACTIVE');
    setRoute(updated);
    window.scrollTo({ top: 0 });
  }

  const daily = useMemo(() => getDaily(library, date), [library, date]);
  const todaysDaily = getDaily(library, today);
  const dailyDetails =
    'error' in daily
      ? undefined
      : dailyDeskDetails(
          daily.content,
          daily.selection.poolId,
          daily.selection.caseIds,
        );
  const todaysDetails =
    'error' in todaysDaily
      ? undefined
      : dailyDeskDetails(
          todaysDaily.content,
          todaysDaily.selection.poolId,
          todaysDaily.selection.caseIds,
        );
  const todaysSession =
    'error' in todaysDaily
      ? null
      : createDailySession(todaysDaily.content, todaysDaily.selection);
  const savedToday =
    todaysSession && !('error' in todaysDaily)
      ? restoreSessionProgress(
          browserStorage(),
          todaysDaily.content,
          todaysSession,
        ).session
      : null;
  const todayAction =
    savedToday?.status === 'COMPLETED'
      ? 'View shift report'
      : savedToday
        ? 'Continue shift'
        : 'Start daily shift';
  const training = content.stages.find(
    (item) => item.verificationStatus === 'ILLUSTRATIVE_ONLY',
  );
  const stage =
    mode === 'TRAINING'
      ? training
      : content.stages.find((item) => item.id === stageId);
  const firstTimer = mode === 'HOME' && isFirstTimePlayer();

  const isPlayableShiftRoute =
    (mode === 'DAILY' && !('error' in daily)) ||
    ((mode === 'STAGE' || mode === 'TRAINING') && Boolean(stage));
  const inFocusCounter = isPlayableShiftRoute && deskStatus === 'ACTIVE';

  const goHome = () => navigate({ mode: 'HOME' });
  const openToday = () => navigate({ mode: 'DAILY', date: today });

  return (
    <>
      {!inFocusCounter && (
        <header className="site-header">
          <button
            type="button"
            className="brand"
            onClick={goHome}
            aria-label="Air Beluga · Back to terminal"
          >
            <BelugaMark />
            <span>AIR BELUGA</span>
          </button>
          <nav aria-label="Game modes" className="main-nav">
            <button
              type="button"
              aria-current={mode === 'DAILY' ? 'page' : undefined}
              onClick={() => navigate({ mode: 'DAILY' })}
            >
              Daily shift
            </button>
            <button
              type="button"
              aria-current={mode === 'STAGE' ? 'page' : undefined}
              onClick={() => navigate({ mode: 'STAGE', stageId: '' })}
            >
              Practice shifts
            </button>
            {training && (
              <button
                type="button"
                aria-current={mode === 'TRAINING' ? 'page' : undefined}
                onClick={() => navigate({ mode: 'TRAINING' })}
              >
                Training
              </button>
            )}
          </nav>
          <button
            type="button"
            className="history-link"
            onClick={() => navigate({ mode: 'RESULTS' })}
          >
            <Icon name="history" />
            <span>Shift history</span>
          </button>
        </header>
      )}
      <main
        id="desk"
        className={
          mode === 'HOME'
            ? 'terminal-home'
            : inFocusCounter
              ? 'workspace-page workspace-focus'
              : 'workspace-page'
        }
      >
        {mode === 'HOME' ? (
          <>
            <div className="home-heading">
              <h1>
                AIR <span>BELUGA</span>
              </h1>
              <p className="home-tagline">Every journey starts at your desk.</p>
              <p className="home-description">
                A daily check-in puzzle. Inspect documents, consult real travel
                rules, and make the call.
              </p>
            </div>
            <div className="terminal-menu">
              <button
                type="button"
                className="daily-card"
                onClick={openToday}
                aria-label={`Today's shift · ${todayAction}`}
              >
                <span className="card-topline">
                  <span className="card-kicker">
                    <Icon name="ticket" /> Daily departure
                  </span>
                  <span>{displayDate(today)}</span>
                </span>
                <span className="daily-card-body">
                  <span>
                    <span className="card-title">Today’s shift</span>
                    <span className="card-description">
                      {todaysDetails?.summary ??
                        'Different passengers. One desk. Your call.'}
                    </span>
                  </span>
                  <span className="daily-count">
                    <strong>{todaysSession?.caseIds.length ?? '—'}</strong>
                    <span>passengers</span>
                  </span>
                </span>
                <span className="card-cta">
                  {todayAction}
                  <Icon name="arrow" />
                </span>
              </button>
              <button
                type="button"
                className="mode-card practice-card"
                onClick={() => navigate({ mode: 'STAGE', stageId: '' })}
              >
                <Icon name="bag" />
                <span className="card-title">Practice shifts</span>
                <span className="card-description">
                  Explore routes, document curveballs, and historical desks.
                </span>
                <Icon name="arrow" className="card-arrow" />
              </button>
              {training && (
                <button
                  type="button"
                  className={`mode-card training-card ${firstTimer ? 'is-recommended' : ''}`}
                  onClick={() => navigate({ mode: 'TRAINING' })}
                >
                  <div className="mode-card-top">
                    <Icon name="book" />
                    {firstTimer && (
                      <span className="start-here-badge">Start here</span>
                    )}
                  </div>
                  <span className="card-title">Training</span>
                  <span className="card-description">
                    First day? 8 quick cases with simple invented rules.
                  </span>
                  <Icon name="arrow" className="card-arrow" />
                </button>
              )}
              <p className="menu-note">
                <Icon name="clock" /> No timer. Take your time.
                <span>New shift at 00:00 UTC</span>
              </p>
            </div>
            {'error' in todaysDaily && !isLoadingToday && (
              <p className="notice home-notice" role="status">
                {todaysDaily.error}
              </p>
            )}
          </>
        ) : (
          <>
            {!inFocusCounter && (
              <button className="back-link" type="button" onClick={goHome}>
                <Icon name="back" /> Back to terminal
              </button>
            )}
            {mode === 'RESULTS' ? (
              <DailyHistory
                library={library}
                onEnsureVersions={onEnsureVersions}
              />
            ) : mode === 'DAILY' ? (
              <>
                {!inFocusCounter && (
                  <div className="page-heading daily-page-heading">
                    <div>
                      <h1>
                        {date === today ? 'Today’s shift' : 'Daily shift'}
                      </h1>
                      <p>
                        One queue, shared by everyone. A fresh start each day.
                      </p>
                    </div>
                    <div className="date-choice">
                      <label htmlFor="daily-date-header">
                        Shift date · UTC
                      </label>
                      <input
                        id="daily-date-header"
                        aria-label="Daily UTC date"
                        type="date"
                        value={date}
                        onChange={(event) =>
                          navigate({ mode: 'DAILY', date: event.target.value })
                        }
                      />
                      <p>Today is {today} UTC</p>
                    </div>
                  </div>
                )}
                {isLoadingDaily ? (
                  <p className="panel recovery-panel" role="status">
                    Loading archived shift…
                  </p>
                ) : 'error' in daily ? (
                  <p className="panel recovery-panel" role="status">
                    {daily.error}
                  </p>
                ) : (
                  <GameDesk
                    key={daily.selection.id}
                    content={daily.content}
                    initialSession={createDailySession(
                      daily.content,
                      daily.selection,
                    )}
                    onExit={goHome}
                    onStatusChange={setDeskStatus}
                    dailyDate={date}
                    today={today}
                    onChangeDailyDate={(nextDate) =>
                      navigate({ mode: 'DAILY', date: nextDate })
                    }
                    onPlayToday={openToday}
                    metadata={{
                      title: dailyDetails!.title,
                      flightLabel: dailyDetails!.flightLabel,
                      departureLabel: `Travel date: ${[...new Set(daily.selection.caseIds.map((id) => daily.content.cases.find((item) => item.id === id)!.travelDate))].join(', ')}`,
                      notice: dailyDetails!.notice,
                      kind: 'DAILY',
                      airport: dailyDetails!.airport,
                      network: dailyDetails!.network,
                      corridor: dailyDetails!.corridor,
                      corridors: dailyDetails!.corridors,
                      tutorial: dailyDetails!.tutorial,
                    }}
                  />
                )}
              </>
            ) : stage ? (
              <>
                {!inFocusCounter && (
                  <div className="page-heading">
                    <h1>
                      {stage.historical
                        ? 'Historical shift'
                        : stage.verificationStatus === 'ILLUSTRATIVE_ONLY'
                          ? 'First day at the desk'
                          : 'Practice shift'}
                    </h1>
                    <p>
                      {stage.historical
                        ? 'Turn back the clock. The rules at this desk belong to its travel date.'
                        : stage.verificationStatus === 'ILLUSTRATIVE_ONLY'
                          ? 'Learn the ropes, one passenger at a time.'
                          : 'Settle in and work through a handpicked queue.'}
                    </p>
                  </div>
                )}
                <GameDesk
                  key={`${content.manifest.contentVersion}:${stage.id}`}
                  content={content}
                  initialSession={createStageSession(content, stage.id)}
                  onExit={goHome}
                  onStatusChange={setDeskStatus}
                  metadata={{
                    title: stage.title,
                    flightLabel: stage.flightLabel,
                    departureLabel: `Departure: ${stage.scheduledDeparture.replace('T', ' ').replace('Z', ' UTC')}`,
                    notice: stage.notice,
                    tutorial: stage.tutorial,
                    kind:
                      stage.verificationStatus === 'ILLUSTRATIVE_ONLY'
                        ? 'TRAINING'
                        : 'PRACTICE',
                    airport: stage.departureAirport,
                    historical: stage.historical,
                    network: stage.network,
                    corridor: stage.corridor,
                  }}
                />
              </>
            ) : (
              <>
                <div className="page-heading">
                  <h1>Practice shifts</h1>
                  <p>
                    Familiarize yourself with a destination. Every passenger has
                    a story to work out.
                  </p>
                </div>
                {(() => {
                  const verifiedStages = content.stages.filter(
                    (item) => item.verificationStatus === 'VERIFIED',
                  );
                  const weirdCaseStages = verifiedStages.filter(
                    (item) => item.corridor?.series === 'Weird Cases',
                  );
                  const corridorStages = verifiedStages.filter(
                    (item) =>
                      item.corridor && item.corridor.series !== 'Weird Cases',
                  );
                  const standardStages = verifiedStages.filter(
                    (item) => !item.corridor,
                  );
                  const renderCard = (
                    item: (typeof verifiedStages)[number],
                  ) => (
                    <button
                      type="button"
                      className={`catalog-card ${item.corridor ? 'catalog-card-corridor' : ''}`}
                      key={item.id}
                      onClick={() =>
                        navigate({ mode: 'STAGE', stageId: item.id })
                      }
                    >
                      <span className="catalog-route">
                        <span>{item.departureAirport}</span>
                        <Icon name="plane" />
                        <span
                          className={
                            (item.network && item.network.hubs.length > 1) ||
                            item.corridor
                              ? 'network-hubs'
                              : undefined
                          }
                        >
                          {item.corridor
                            ? item.corridor.stops.join(' · ')
                            : item.network
                              ? item.network.hubs.join(' / ')
                              : content.cases
                                  .find(
                                    (passenger) =>
                                      passenger.id === item.caseIds[0],
                                  )!
                                  .itinerary.at(-1)!.to}
                        </span>
                      </span>
                      <span className="catalog-meta">
                        {item.corridor
                          ? `${item.corridor.series.toUpperCase()} · ${item.departureAirport} desk`
                          : item.network
                            ? `Modeled on ${item.network.modeledOn} · via ${item.network.hubs.join(' / ')}`
                            : item.historical
                              ? `HISTORICAL · ${item.scheduledDeparture.slice(0, 10)}`
                              : 'Source-reviewed'}{' '}
                        · {item.caseIds.length} passengers
                      </span>
                      <span className="card-title">{item.title}</span>
                      <span className="card-description">
                        {item.corridor
                          ? item.corridor.tagline
                          : item.historical
                            ? 'COVID-era reports, laboratory checks, and a clock that matters.'
                            : 'Passports, permits, and asking the right questions.'}
                      </span>
                      <span className="card-cta">
                        Start shift
                        <Icon name="arrow" />
                      </span>
                    </button>
                  );
                  return (
                    <>
                      {weirdCaseStages.length > 0 && (
                        <section
                          className="catalog-section"
                          aria-labelledby="weird-cases-heading"
                        >
                          <div className="catalog-section-heading">
                            <h2 id="weird-cases-heading">Weird Cases series</h2>
                            <p>
                              Asymmetric transit-zone traps, dual-citizenship
                              paper collisions, split borders, and enclaves.
                            </p>
                          </div>
                          <div className="shift-catalog">
                            {weirdCaseStages.map(renderCard)}
                          </div>
                        </section>
                      )}
                      {corridorStages.length > 0 && (
                        <section
                          className="catalog-section"
                          aria-labelledby="corridors-heading"
                        >
                          <div className="catalog-section-heading">
                            <h2 id="corridors-heading">
                              Weird Corridors series
                            </h2>
                            <p>
                              Remote island counters, overseas-territory border
                              traps, split islands, and Antarctica.
                            </p>
                          </div>
                          <div className="shift-catalog">
                            {corridorStages.map(renderCard)}
                          </div>
                        </section>
                      )}
                      <section
                        className="catalog-section"
                        aria-labelledby="standard-shifts-heading"
                      >
                        {(weirdCaseStages.length > 0 ||
                          corridorStages.length > 0) && (
                          <div className="catalog-section-heading">
                            <h2 id="standard-shifts-heading">
                              Hub networks &amp; classic desks
                            </h2>
                            <p>
                              Major airline connections, document curveballs,
                              and historical shifts.
                            </p>
                          </div>
                        )}
                        <div className="shift-catalog">
                          {standardStages.map(renderCard)}
                        </div>
                      </section>
                    </>
                  );
                })()}
                <p className="catalog-note">
                  <Icon name="globe" /> More complex journeys will arrive as new
                  shifts are written and reviewed.
                </p>
              </>
            )}
          </>
        )}
      </main>
    </>
  );
}
