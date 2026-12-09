import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Action } from '../core/actions';
import { getPassengerView } from '../core/engine';
import type { ContentBundle, GameSession } from '../core/types';
import { DocumentView, documentIcon } from './DocumentView';
import {
  airportCity,
  countryName,
  DECISION_GUIDES,
  DECISION_LABELS,
  DOCUMENT_LABELS,
  isNarratorClue,
  SHORT_DOCUMENT_LABELS,
} from './labels';
import { Icon, PassengerPortrait } from './Icons';
import { displayInstant } from './time';
import {
  historicalTestingLookup,
  legLookup,
  nationalityLookup,
  residenceLookup,
  separateTicketLookup,
  type LookupFilter,
} from './ruleMatching';

export function PassengerDesk({
  session,
  content,
  dispatch,
  onLookup,
  activeLookupId,
  showOnboardingHint,
  selectedDocId,
  onSelectDoc,
  resultSlot,
}: {
  session: GameSession;
  content: ContentBundle;
  dispatch: (action: Action) => void;
  onLookup: (filter: LookupFilter) => void;
  activeLookupId?: string;
  showOnboardingHint: boolean;
  selectedDocId: string;
  onSelectDoc: (docId: string) => void;
  resultSlot?: ReactNode;
}) {
  const view = getPassengerView(session, content);
  const active = session.status === 'IN_PROGRESS';
  const heading = useRef<HTMLHeadingElement>(null);
  const trayRef = useRef<HTMLDivElement>(null);

  const [knownDocIds, setKnownDocIds] = useState<string[]>(() =>
    view.documents.map((doc) => doc.id),
  );
  const [recentDocIds, setRecentDocIds] = useState<string[]>([]);
  const [revealedByQuestion, setRevealedByQuestion] = useState<
    Record<string, string[]>
  >({});
  const lastAskedRef = useRef<string | null>(null);

  useEffect(() => {
    if (active) heading.current?.focus();
  }, [view.id, active]);

  // Ensure the active face-up document is valid and tracked as inspected on view.
  const activeDoc =
    view.documents.find((doc) => doc.id === selectedDocId) ?? view.documents[0];

  useEffect(() => {
    if (!active || !activeDoc) return;
    if (!session.inspectedDocumentIds.includes(activeDoc.id)) {
      dispatch({ type: 'INSPECT_DOCUMENT', documentId: activeDoc.id });
    }
  }, [active, activeDoc, session.inspectedDocumentIds, dispatch]);

  // Detect newly revealed documents after asking a question, auto-select them,
  // and link them cleanly inside the question response card.
  useEffect(() => {
    const currentIds = view.documents.map((doc) => doc.id);
    const added = currentIds.filter((id) => !knownDocIds.includes(id));
    if (added.length > 0) {
      setKnownDocIds(currentIds);
      setRecentDocIds((prev) => [...new Set([...prev, ...added])]);
      const newest = added[0]!;
      onSelectDoc(newest);
      if (lastAskedRef.current) {
        const qId = lastAskedRef.current;
        setRevealedByQuestion((prev) => ({ ...prev, [qId]: added }));
        lastAskedRef.current = null;
      }
    }
  }, [view.documents, knownDocIds, onSelectDoc]);

  const unviewedDocs = view.documents.filter(
    (doc) => !session.inspectedDocumentIds.includes(doc.id),
  );
  const natFilter = nationalityLookup(view.passenger.nationality);
  const resFilter = view.passenger.residence
    ? residenceLookup(view.passenger.residence)
    : null;
  const histFilter = view.historical
    ? historicalTestingLookup(view.rulesDate)
    : null;

  function focusDocument(docId: string) {
    onSelectDoc(docId);
    setRecentDocIds((prev) => prev.filter((id) => id !== docId));
    if (active && !session.inspectedDocumentIds.includes(docId)) {
      dispatch({ type: 'INSPECT_DOCUMENT', documentId: docId });
    }
    trayRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  return (
    <section
      aria-labelledby="passenger-heading"
      className="panel passenger-panel"
    >
      <header className="passenger-welcome">
        <PassengerPortrait name={view.passenger.displayName} />
        <div className="passenger-title-block">
          <h2 id="passenger-heading" tabIndex={-1} ref={heading}>
            <span className="sr-only">
              Passenger {session.passengerIndex + 1} of {session.caseIds.length}
              :{' '}
            </span>
            {view.passenger.displayName}
          </h2>
          <p className="passenger-counter-meta">
            Passenger {session.passengerIndex + 1} of {session.caseIds.length}
            {view.historical && ` · Rules date ${view.rulesDate}`}
          </p>
        </div>
      </header>

      <div className="booking-slip">
        <dl className="passenger-facts">
          <div className="fact-card">
            <dt>Nationality</dt>
            <dd>
              <button
                type="button"
                className={`fact-lookup-btn ${activeLookupId === natFilter.id ? 'is-active' : ''}`}
                aria-pressed={activeLookupId === natFilter.id}
                aria-label={`Look up travel rules for ${natFilter.label}`}
                onClick={() => onLookup(natFilter)}
              >
                <strong>{view.passenger.nationality}</strong>{' '}
                <span className="fact-sub">
                  {countryName(view.passenger.nationality)}
                </span>
                <span className="lookup-arrow" aria-hidden="true">
                  ↗
                </span>
              </button>
            </dd>
          </div>
          <div className="fact-card">
            <dt>Travel date</dt>
            <dd className="doc-mono">{view.travelDate}</dd>
          </div>
          {view.historical && histFilter && (
            <div className="fact-card fact-card-warn">
              <dt>Historical rules date</dt>
              <dd>
                <button
                  type="button"
                  className={`fact-lookup-btn doc-mono ${activeLookupId === histFilter.id ? 'is-active' : ''}`}
                  aria-pressed={activeLookupId === histFilter.id}
                  aria-label={`Look up historical rules for ${view.rulesDate}`}
                  onClick={() => onLookup(histFilter)}
                >
                  <span>{view.rulesDate}</span>
                  <span className="lookup-arrow" aria-hidden="true">
                    ↗
                  </span>
                </button>
              </dd>
            </div>
          )}
          {view.passenger.residence && resFilter && (
            <div className="fact-card fact-card-accent">
              <dt>Residence status</dt>
              <dd>
                <button
                  type="button"
                  className={`fact-lookup-btn ${activeLookupId === resFilter.id ? 'is-active' : ''}`}
                  aria-pressed={activeLookupId === resFilter.id}
                  aria-label={`Look up travel rules for ${resFilter.label}`}
                  onClick={() => onLookup(resFilter)}
                >
                  <span>
                    {view.passenger.residence.country} ·{' '}
                    {view.passenger.residence.status === 'STUDENT'
                      ? 'Student'
                      : 'Permanent resident'}
                  </span>
                  <span className="lookup-arrow" aria-hidden="true">
                    ↗
                  </span>
                </button>
              </dd>
            </div>
          )}
        </dl>

        <ol className="itinerary">
          {view.itinerary.map((leg, index) => {
            const isGround = leg.transportMode === 'GROUND';
            const isLandside = leg.transit === 'LANDSIDE';
            const isAirside = leg.transit === 'AIRSIDE';
            const legFilter = legLookup(leg, index);
            const sepFilter = leg.separateTicket
              ? separateTicketLookup(leg, index)
              : null;
            return (
              <li
                key={index}
                className={`itinerary-leg ${isGround || isLandside ? 'leg-entry-required' : ''}`}
              >
                <div className="leg-endpoint">
                  <span className="route-airport">{leg.from}</span>
                  <span className="route-city">{airportCity(leg.from)}</span>
                </div>
                <div className="route-line">
                  <span className="route-icon-wrap" aria-hidden="true">
                    <Icon name={isGround ? 'arrow' : 'plane'} />
                  </span>
                  <div className="route-badges">
                    <button
                      type="button"
                      className={`leg-badge-btn ${
                        isGround
                          ? 'badge-danger'
                          : isLandside
                            ? 'badge-warn'
                            : isAirside
                              ? 'badge-teal'
                              : 'badge-ok'
                      } ${activeLookupId === legFilter.id ? 'is-active' : ''}`}
                      aria-pressed={activeLookupId === legFilter.id}
                      onClick={() => onLookup(legFilter)}
                    >
                      <span>
                        {isGround
                          ? `Ground transfer · Enters ${countryName(leg.destinationCountry)}`
                          : isLandside
                            ? 'Landside connection · Clears immigration'
                            : isAirside
                              ? 'Airside transit · No border entry'
                              : `Destination · ${countryName(leg.destinationCountry)}`}
                      </span>
                      <span className="lookup-arrow" aria-hidden="true">
                        ↗
                      </span>
                    </button>
                    {leg.separateTicket && sepFilter && (
                      <button
                        type="button"
                        className={`leg-badge-btn badge-warn ${activeLookupId === sepFilter.id ? 'is-active' : ''}`}
                        aria-pressed={activeLookupId === sepFilter.id}
                        onClick={() => onLookup(sepFilter)}
                      >
                        <span>Separate ticket</span>
                        <span className="lookup-arrow" aria-hidden="true">
                          ↗
                        </span>
                      </button>
                    )}
                  </div>
                </div>
                <div className="leg-endpoint leg-endpoint-to">
                  <span className="route-airport">{leg.to}</span>
                  <span className="route-city">{airportCity(leg.to)}</span>
                </div>
                {leg.scheduledDeparture && (
                  <div className="leg-meta-row">
                    <span className="leg-clock">
                      Scheduled departure:{' '}
                      {displayInstant(leg.scheduledDeparture)}
                    </span>
                  </div>
                )}
              </li>
            );
          })}
        </ol>

        {showOnboardingHint && (
          <p className="desk-inline-tip">
            Tip: select any tagged fact or route badge with ↗ to jump straight
            to its matching rules in the Travel reference.
          </p>
        )}
      </div>

      <div className="counter-brief">
        {view.clues.map((clue) => {
          const narrator = isNarratorClue(clue);
          return (
            <div
              key={clue}
              className={`passenger-speech ${narrator ? 'is-narrator' : ''}`}
            >
              <span className="speech-label">
                <Icon name={narrator ? 'info' : 'chat'} />
                {narrator ? 'Counter note' : 'At the counter'}
              </span>
              <p>{narrator ? clue : `“${clue}”`}</p>
            </div>
          );
        })}
      </div>

      {view.assumptions.length > 0 && (
        <details className="case-facts">
          <summary>
            Case scope &amp; stipulations ({view.assumptions.length})
          </summary>
          {view.assumptions.map((fact) => (
            <p key={fact}>{fact}</p>
          ))}
        </details>
      )}

      <div className="document-tray" ref={trayRef}>
        <div className="section-header-row">
          <h3>
            Documents on counter{' '}
            <span className="count-badge">{view.documents.length}</span>
          </h3>
          {view.documents.length > 1 && (
            <span className="section-hint">
              Select a tab to switch documents (keys 1–{view.documents.length})
            </span>
          )}
        </div>

        {view.documents.length > 0 && (
          <>
            <div
              className="document-tabs"
              role="tablist"
              aria-label="Presented documents"
            >
              {view.documents.map((doc) => {
                const isSelected = activeDoc?.id === doc.id;
                const isInspected = session.inspectedDocumentIds.includes(
                  doc.id,
                );
                const isNew = recentDocIds.includes(doc.id);
                return (
                  <button
                    key={doc.id}
                    type="button"
                    role="tab"
                    id={`doc-tab-${doc.id}`}
                    aria-selected={isSelected}
                    aria-controls={`document-${doc.id}`}
                    aria-label={`${DOCUMENT_LABELS[doc.type]} (${doc.id})`}
                    className={`doc-tab ${isSelected ? 'is-selected' : ''} ${isInspected ? 'is-inspected' : ''} ${isNew ? 'is-new' : ''}`}
                    onClick={() => focusDocument(doc.id)}
                  >
                    <Icon name={documentIcon(doc.type)} />
                    <span className="doc-tab-text">
                      <strong>{SHORT_DOCUMENT_LABELS[doc.type]}</strong>
                      <small>{doc.issuingCountry}</small>
                    </span>
                    {isNew ? (
                      <span className="doc-tab-new">New</span>
                    ) : isInspected ? (
                      <span
                        className="doc-tab-checked"
                        aria-label="Viewed"
                        title="Viewed"
                      >
                        ✓
                      </span>
                    ) : (
                      <span
                        className="doc-tab-unread"
                        aria-label="Not viewed yet"
                        title="Not viewed yet"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {activeDoc && (
              <div
                role="tabpanel"
                aria-labelledby={`doc-tab-${activeDoc.id}`}
                className="document-stage"
              >
                <DocumentView
                  key={activeDoc.id}
                  document={activeDoc}
                  inspected={session.inspectedDocumentIds.includes(
                    activeDoc.id,
                  )}
                  passengerName={view.passenger.displayName}
                  embedded
                  onLookup={onLookup}
                  activeLookupId={activeLookupId}
                  onInspect={() => {
                    if (active)
                      dispatch({
                        type: 'INSPECT_DOCUMENT',
                        documentId: activeDoc.id,
                      });
                  }}
                />
              </div>
            )}
          </>
        )}

        {view.documents.length === 0 && (
          <p className="muted">No documents have been presented.</p>
        )}
      </div>

      {view.questions.length > 0 && (
        <div className="questions-panel">
          <div className="section-header-row">
            <div>
              <h3>Ask or verify</h3>
              <p className="section-hint">
                Relevant checks are free; unnecessary ones cost 2 efficiency
                points.
              </p>
            </div>
            <span className="inquiry-counter">
              {session.askedQuestionIds.length} / {view.questions.length} used
            </span>
          </div>
          <div className="question-options">
            {view.questions.map((question) => {
              const asked = session.askedQuestionIds.includes(question.id);
              const isSystemCheck = question.kind === 'DOCUMENT_CHECK';
              return (
                <button
                  key={question.id}
                  type="button"
                  className={`question-btn ${asked ? 'is-asked' : ''} ${isSystemCheck ? 'is-system-check' : ''}`}
                  aria-label={
                    asked ? `${question.label} · Asked` : question.label
                  }
                  disabled={!active || asked}
                  onClick={() => {
                    lastAskedRef.current = question.id;
                    dispatch({
                      type: 'ASK_QUESTION',
                      questionId: question.id,
                    });
                  }}
                >
                  <Icon
                    name={asked ? 'check' : isSystemCheck ? 'chip' : 'chat'}
                  />
                  <span className="question-kind-tag">
                    {isSystemCheck ? 'System check' : 'Ask passenger'}
                  </span>
                  <span className="question-label-text">
                    {question.label}
                    {asked ? ' · Asked' : ''}
                  </span>
                </button>
              );
            })}
          </div>
          <div
            aria-live="polite"
            aria-label="Responses and check results"
            className="responses-container"
          >
            {view.responses.map((response) => {
              const q = view.questions.find(
                (item) => item.id === response.questionId,
              );
              const revealedIds = revealedByQuestion[response.questionId] ?? [];
              const revealedDocs = view.documents.filter((doc) =>
                revealedIds.includes(doc.id),
              );
              return (
                <div key={response.questionId} className="response-card">
                  {q && (
                    <span className="response-origin">
                      <Icon
                        name={q.kind === 'DOCUMENT_CHECK' ? 'chip' : 'chat'}
                      />
                      {q.label}
                    </span>
                  )}
                  <p className="response">{response.response}</p>
                  {revealedDocs.length > 0 && (
                    <div className="response-revealed-row">
                      {revealedDocs.map((doc) => (
                        <button
                          key={doc.id}
                          type="button"
                          className="revealed-doc-jump"
                          onClick={() => focusDocument(doc.id)}
                        >
                          <Icon name={documentIcon(doc.type)} />
                          <span>
                            Handed over: {DOCUMENT_LABELS[doc.type]} — View on
                            counter ↑
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {resultSlot}

      <fieldset className="decision-panel" disabled={!active}>
        <legend>Your call</legend>
        {active && unviewedDocs.length > 0 && (
          <div className="unviewed-doc-nudge" role="status">
            <span>
              {unviewedDocs.length}{' '}
              {unviewedDocs.length === 1 ? 'document' : 'documents'} on the
              counter not viewed yet:
            </span>
            <button
              type="button"
              className="text-button"
              onClick={() => focusDocument(unviewedDocs[0]!.id)}
            >
              View {DOCUMENT_LABELS[unviewedDocs[0]!.type]}
            </button>
          </div>
        )}
        <div className="decision-actions">
          {(['CHECK_IN', 'DENY', 'ESCALATE'] as const).map((decision) => (
            <button
              type="button"
              key={decision}
              aria-label={DECISION_LABELS[decision]}
              className={`decision-${decision.toLowerCase()}`}
              onClick={() => dispatch({ type: 'SUBMIT_DECISION', decision })}
            >
              <Icon
                name={
                  decision === 'CHECK_IN'
                    ? 'check'
                    : decision === 'DENY'
                      ? 'close'
                      : 'arrow'
                }
              />
              <span>{DECISION_LABELS[decision]}</span>
            </button>
          ))}
        </div>
        <div className="decision-guides">
          {(['CHECK_IN', 'DENY', 'ESCALATE'] as const).map((decision) => (
            <span key={decision} className="decision-guide-item">
              {DECISION_GUIDES[decision]}
            </span>
          ))}
        </div>
      </fieldset>
    </section>
  );
}
