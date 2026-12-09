import { useEffect, useRef, useState } from 'react';
import type { ContentBundle, GameSession } from '../core/types';
import { DECISION_LABELS } from './labels';
import { RuleSources } from './Rulebook';
import { Icon } from './Icons';

export function StageSummary({
  session,
  content,
  maximumScore,
  onRestart,
  restartLabel = 'Play again',
  onExit,
  shiftTitle,
}: {
  session: GameSession;
  content: ContentBundle;
  maximumScore: number;
  onRestart: () => void;
  restartLabel?: string;
  onExit?: () => void;
  shiftTitle?: string;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    heading.current?.focus();
  }, []);

  const correct = session.results.filter((result) => result.correct).length;
  const scoring = content.manifest.scoring;
  const isDaily = session.challenge.kind === 'DAILY';

  async function copyDailyShare() {
    if (session.challenge.kind !== 'DAILY') return;
    const grid = session.results
      .map((result) => (result.correct ? '🟩' : '🟥'))
      .join('');
    const lines = [
      `Air Beluga · Daily Shift (${session.challenge.utcDate} UTC)`,
      ...(shiftTitle ? [shiftTitle] : []),
      `${grid} ${correct}/${session.results.length} · ${session.totalScore}/${maximumScore}`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section className="panel shift-report" aria-labelledby="summary-heading">
      <div className="report-heading">
        <div>
          <h2 id="summary-heading" tabIndex={-1} ref={heading}>
            {isDaily ? 'Daily shift complete' : 'Shift complete'}
          </h2>
          <p>
            {correct === session.results.length
              ? 'Every passenger, thoughtfully handled. A good day at the desk.'
              : 'Your counter is closed. Review each decision below.'}
          </p>
        </div>
        <div className="completion-stamp" aria-hidden="true">
          <Icon name="check" />
          <span>
            SHIFT
            <br />
            COMPLETE
          </span>
        </div>
      </div>

      <div className="report-stats">
        <div>
          <span>Correct decisions</span>
          <strong>
            {correct}
            <small> / {session.results.length}</small>
          </strong>
        </div>
        <div>
          <span>Shift score</span>
          <strong>
            {session.totalScore}
            <small> / {maximumScore}</small>
          </strong>
        </div>
        <div>
          <span>Inquiry points</span>
          <strong>
            {session.results.reduce(
              (total, result) => total + result.score.inquiry,
              0,
            )}
            <small>
              {' '}
              / {session.caseIds.length * scoring.appropriateInquiry}
            </small>
          </strong>
        </div>
      </div>

      <p className="report-total">
        {correct} of {session.results.length} correct · {session.totalScore} of{' '}
        {maximumScore} points.
      </p>

      <div className="report-actions actions">
        {onExit && (
          <button type="button" className="button-primary" onClick={onExit}>
            Back to terminal
            <Icon name="arrow" />
          </button>
        )}
        <button type="button" onClick={onRestart}>
          {restartLabel}
        </button>
        {isDaily && (
          <button type="button" onClick={copyDailyShare}>
            <Icon name={copied ? 'check' : 'ticket'} />
            {copied ? 'Result copied' : 'Copy daily result'}
          </button>
        )}
      </div>

      <div className="review-heading">
        <h3>Your passengers</h3>
        <span>Expand any case to inspect its rules and sources.</span>
      </div>
      <ol className="stage-results">
        {session.results.map((result, index) => {
          const item = content.cases.find(
            (entry) => entry.id === result.caseId,
          )!;
          const routeLabel = [
            item.itinerary[0]!.from,
            ...item.itinerary.map((leg) => leg.to),
          ].join(' → ');
          return (
            <li key={result.caseId}>
              <div className="result-row">
                <span
                  className={`result-symbol ${result.correct ? 'correct' : 'incorrect'}`}
                >
                  <Icon name={result.correct ? 'check' : 'close'} />
                  <span className="sr-only">
                    {result.correct ? 'Correct' : 'Incorrect'}
                  </span>
                </span>
                <span className="result-row-body">
                  <span className="result-meta">
                    Passenger {String(index + 1).padStart(2, '0')} ·{' '}
                    {item.passenger.nationality} · {routeLabel}
                  </span>
                  <strong>{item.passenger.displayName}</strong>
                  <span className="result-decision-line">
                    {DECISION_LABELS[result.decision]}
                    {!result.correct &&
                      ` · Expected ${DECISION_LABELS[result.expectedDecision]}`}
                  </span>
                </span>
                <span className="result-points">
                  +{result.score.total}
                  <small>points</small>
                </span>
              </div>
              <details>
                <summary>Review decision</summary>
                <p>{result.rationale}</p>
                {content.ruleSnapshots
                  .find((snapshot) => snapshot.id === result.ruleSnapshotId)!
                  .rules.filter((rule) => result.ruleIds.includes(rule.id))
                  .map((rule) => (
                    <div className="review-rule" key={rule.id}>
                      <strong>{rule.title}</strong>
                      <p>{rule.body}</p>
                      <RuleSources rule={rule} />
                    </div>
                  ))}
              </details>
            </li>
          );
        })}
      </ol>
      <details className="content-details">
        <summary>About this shift’s rules and saved result</summary>
        <p>
          Airline acceptance is separate from admission at the border. Decisions
          are reviewed against the original case dates and frozen rules.
        </p>
        <p>
          Content: {session.contentVersion}
          {session.challenge.kind === 'DAILY' && (
            <>
              {' '}
              · {session.challenge.utcDate} UTC · Algorithm:{' '}
              {session.challenge.dailyAlgorithmVersion}
            </>
          )}
        </p>
      </details>
    </section>
  );
}
