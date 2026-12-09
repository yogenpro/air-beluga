import { useEffect, useMemo, useState, type RefObject } from 'react';
import type {
  PassengerCase,
  RuleSnapshot,
  TravelDocument,
} from '../core/types';
import { countryName } from './labels';
import { Icon } from './Icons';
import {
  buildRuleMatches,
  matchesLookupFilter,
  type LookupFilter,
  type Rule,
} from './ruleMatching';

export function RuleSources({ rule }: { rule: Rule }) {
  return rule.sources.length ? (
    <ul className="rule-sources-list">
      {rule.sources.map((source) => (
        <li key={source.url}>
          <a href={source.url} target="_blank" rel="noreferrer">
            {source.publisher}
          </a>
          {' · Verified '}
          {source.verifiedDate}
          {source.effectiveFrom && ` · Effective from ${source.effectiveFrom}`}
          {source.effectiveUntil && ` through ${source.effectiveUntil}`}
        </li>
      ))}
    </ul>
  ) : (
    <p className="muted">Invented training rule; no verified source.</p>
  );
}

export function Rulebook({
  snapshot,
  itinerary,
  passenger,
  travelDate,
  documents,
  openedRuleIds,
  activeLookup,
  onClearLookup,
  onOpenRule,
  onBack,
  searchInputRef,
}: {
  snapshot: RuleSnapshot;
  itinerary: PassengerCase['itinerary'];
  passenger: PassengerCase['passenger'];
  travelDate: string;
  documents: TravelDocument[];
  openedRuleIds: readonly string[];
  activeLookup: LookupFilter | null;
  onClearLookup: () => void;
  onOpenRule: (ruleId: string) => void;
  onBack: () => void;
  searchInputRef?: RefObject<HTMLInputElement | null>;
}) {
  const [query, setQuery] = useState('');
  const [country, setCountry] = useState('');
  const [openIds, setOpenIds] = useState<Set<string>>(() => new Set());
  const [showOtherRules, setShowOtherRules] = useState(false);

  const countries = useMemo(
    () => [...new Set(itinerary.map((leg) => leg.destinationCountry))],
    [itinerary],
  );

  const scoped = useMemo(
    () =>
      snapshot.rules.filter(
        (rule) =>
          rule.scope.departureAirports.includes(itinerary[0]!.from) &&
          (!rule.jurisdictionCountry ||
            countries.includes(rule.jurisdictionCountry)) &&
          rule.scope.destinationCountries.includes(
            itinerary.at(-1)!.destinationCountry,
          ) &&
          itinerary
            .slice(0, -1)
            .every((leg) =>
              rule.scope.transitCountries.includes(leg.destinationCountry),
            ),
      ),
    [snapshot.rules, itinerary, countries],
  );

  const matchTags = useMemo(
    () =>
      buildRuleMatches(
        {
          passenger,
          itinerary,
          documents,
          historical: Boolean(snapshot.historical),
          hasTestingRequirement: Boolean(snapshot.testingRequirement),
        },
        scoped,
      ),
    [
      passenger,
      itinerary,
      documents,
      snapshot.historical,
      snapshot.testingRequirement,
      scoped,
    ],
  );

  const lookupMatched = useMemo(() => {
    if (!activeLookup) return scoped;
    const exact = scoped.filter((rule) =>
      matchesLookupFilter(rule, activeLookup),
    );
    if (exact.length > 0) return exact;
    if (activeLookup.country) {
      return scoped.filter((rule) =>
        (rule.jurisdictionCountry
          ? [rule.jurisdictionCountry]
          : [...rule.scope.destinationCountries, ...rule.scope.transitCountries]
        ).includes(activeLookup.country!),
      );
    }
    return scoped;
  }, [scoped, activeLookup]);

  const rules = useMemo(
    () =>
      lookupMatched.filter(
        (rule) =>
          (!country ||
            (rule.jurisdictionCountry
              ? [rule.jurisdictionCountry]
              : [
                  ...rule.scope.destinationCountries,
                  ...rule.scope.transitCountries,
                ]
            ).includes(country)) &&
          `${rule.id} ${rule.title} ${rule.body}`
            .toLowerCase()
            .includes(query.trim().toLowerCase()),
      ),
    [lookupMatched, country, query],
  );

  // Auto-expand matched rules when the player clicks a clickable fact chip.
  useEffect(() => {
    if (!activeLookup) return;
    setCountry('');
    setQuery('');
    const matchedIds = lookupMatched.map((rule) => rule.id);
    setOpenIds(new Set(matchedIds));
    for (const id of matchedIds) onOpenRule(id);
  }, [activeLookup, lookupMatched, onOpenRule]);

  const hasActiveFilter = Boolean(
    activeLookup || country || query.trim().length > 0,
  );
  const relevantRules = useMemo(
    () => rules.filter((rule) => (matchTags.get(rule.id)?.length ?? 0) > 0),
    [rules, matchTags],
  );
  const otherRules = useMemo(
    () => rules.filter((rule) => (matchTags.get(rule.id)?.length ?? 0) === 0),
    [rules, matchTags],
  );
  const splitRelevant =
    !hasActiveFilter && relevantRules.length > 0 && otherRules.length > 0;

  const visibleRules = splitRelevant
    ? showOtherRules
      ? [...relevantRules, ...otherRules]
      : relevantRules
    : rules;

  const allVisibleExpanded =
    visibleRules.length > 0 &&
    visibleRules.every((rule) => openIds.has(rule.id));

  function toggleRule(ruleId: string) {
    setOpenIds((current) => {
      const next = new Set(current);
      if (next.has(ruleId)) {
        next.delete(ruleId);
      } else {
        next.add(ruleId);
        onOpenRule(ruleId);
      }
      return next;
    });
  }

  function toggleAll() {
    if (allVisibleExpanded) {
      setOpenIds(new Set());
      return;
    }
    const ids = rules.map((rule) => rule.id);
    if (splitRelevant) setShowOtherRules(true);
    setOpenIds(new Set(ids));
    for (const id of ids) onOpenRule(id);
  }

  const routeSummary = [
    itinerary[0]!.from,
    ...itinerary.map((leg) => leg.to),
  ].join(' → ');

  function renderRuleCard(rule: Rule, highlighted = false) {
    const isOpen = openIds.has(rule.id);
    const isRead = openedRuleIds.includes(rule.id);
    const tags = matchTags.get(rule.id) ?? [];
    const badge =
      rule.jurisdictionCountry ?? rule.scope.destinationCountries.join('/');
    return (
      <article
        key={rule.id}
        className={`rule-item ${isOpen ? 'is-open' : ''} ${highlighted ? 'is-highlighted' : ''} ${isRead ? 'is-read' : ''}`}
      >
        <button
          type="button"
          className="rule-summary-btn"
          aria-expanded={isOpen}
          aria-controls={`rule-panel-${rule.id}`}
          onClick={() => toggleRule(rule.id)}
        >
          <span className="rule-summary-main">
            <span className="rule-title-text">{rule.title}</span>
            {tags.length > 0 && (
              <span className="rule-match-tags">
                {tags.slice(0, 3).map((tag) => (
                  <span key={tag} className="rule-match-tag">
                    {tag}
                  </span>
                ))}
              </span>
            )}
          </span>
          <span className="rule-summary-meta">
            {isRead && !isOpen && (
              <span className="rule-read-dot" title="Opened">
                Read
              </span>
            )}
            <span className="rule-scope-badge">{badge}</span>
            <span className="rule-chevron" aria-hidden="true">
              {isOpen ? '−' : '+'}
            </span>
          </span>
        </button>
        {isOpen && (
          <div id={`rule-panel-${rule.id}`} className="rule-content">
            <p className="rule-body">{rule.body}</p>
            <p className="muted rule-scope-line">
              From {rule.scope.departureAirports.join(', ')} · Destination{' '}
              {rule.scope.destinationCountries.join(', ')}
              {rule.scope.transitCountries.length > 0 &&
                ` · Transit ${rule.scope.transitCountries.join(', ')}`}
            </p>
            <RuleSources rule={rule} />
          </div>
        )}
      </article>
    );
  }

  return (
    <aside className="panel rulebook" aria-labelledby="rulebook-heading">
      <div className="mobile-passenger-ribbon">
        <span>
          <strong>{passenger.displayName}</strong> · {passenger.nationality}
          {passenger.residence &&
            ` · ${passenger.residence.country} ${passenger.residence.status === 'STUDENT' ? 'Student' : 'PR'}`}{' '}
          · {routeSummary} · {travelDate}
        </span>
        <button type="button" className="ribbon-back-btn" onClick={onBack}>
          Counter
        </button>
      </div>

      <div className="rulebook-header">
        <div className="reference-title">
          <Icon name="book" />
          <h2 id="rulebook-heading" tabIndex={-1}>
            Travel reference
          </h2>
        </div>
        <span className="rulebook-date">
          {snapshot.historical
            ? `Historical rules · As of ${snapshot.asOfDate}`
            : snapshot.verificationStatus === 'ILLUSTRATIVE_ONLY'
              ? `Illustrative rules · As of ${snapshot.asOfDate}`
              : `As of ${snapshot.asOfDate}`}
        </span>
      </div>

      {snapshot.historical && (
        <p className="rulebook-historical-banner">
          Apply the rules for this shift’s date ({snapshot.asOfDate}), not
          today’s requirements. Sources reviewed {snapshot.reviewedDate}.
        </p>
      )}

      {snapshot.testingRequirement && (
        <div className="testing-req-card">
          <strong className="testing-req-heading">
            Route testing checklist
          </strong>
          <div className="testing-req-pills">
            <span className="doc-pill doc-pill-code">
              Max {snapshot.testingRequirement.maxAgeHours}h before departure
            </span>
            <span className="doc-pill doc-pill-ok">
              {snapshot.testingRequirement.acceptedTestTypes.join(' / ')} only
            </span>
            <span className="doc-pill doc-pill-neutral">
              {snapshot.testingRequirement.requiredLaboratory} (
              {snapshot.testingRequirement.requiredLaboratoryLocation})
            </span>
          </div>
        </div>
      )}

      {activeLookup && (
        <div className="active-lookup-banner" role="status">
          <span>
            Rules for <strong>{activeLookup.label}</strong>
          </span>
          <button
            type="button"
            className="lookup-clear-btn"
            onClick={() => {
              onClearLookup();
              setOpenIds(new Set());
            }}
          >
            Show all ({scoped.length}) ×
          </button>
        </div>
      )}

      <div className="rulebook-search-row">
        <label htmlFor="rule-search" className="sr-only">
          Search rules
        </label>
        <div className="search-input-wrap">
          <Icon name="search" />
          <input
            ref={searchInputRef}
            placeholder="Search rules (press /)"
            id="rule-search"
            type="search"
            value={query}
            onChange={(event) => {
              if (activeLookup) onClearLookup();
              setQuery(event.target.value);
            }}
          />
        </div>
      </div>

      {countries.length > 1 && (
        <div
          className="jurisdiction-pills"
          role="group"
          aria-label="Jurisdiction"
        >
          <button
            type="button"
            className={`pill-btn ${country === '' ? 'is-active' : ''}`}
            aria-pressed={country === ''}
            onClick={() => {
              if (activeLookup) onClearLookup();
              setCountry('');
            }}
          >
            All ({scoped.length})
          </button>
          {countries.map((code) => (
            <button
              key={code}
              type="button"
              className={`pill-btn ${country === code ? 'is-active' : ''}`}
              aria-pressed={country === code}
              onClick={() => {
                if (activeLookup) onClearLookup();
                setCountry(country === code ? '' : code);
              }}
            >
              {code} · {countryName(code)}
            </button>
          ))}
        </div>
      )}

      <div className="rulebook-toolbar">
        <p role="status" className="reference-count">
          {rules.length} matching {rules.length === 1 ? 'rule' : 'rules'}
        </p>
        {rules.length > 0 && (
          <button
            type="button"
            className="text-button expand-all-btn"
            onClick={toggleAll}
          >
            {allVisibleExpanded ? 'Collapse all' : 'Expand all'}
          </button>
        )}
      </div>

      {rules.length === 0 && (
        <p className="rulebook-empty">
          No rules match. Clear your search or jurisdiction filter to see all{' '}
          {scoped.length} shift rules.
        </p>
      )}

      {splitRelevant ? (
        <div className="rules-groups">
          <div className="rules-group">
            <h3 className="rules-group-heading">
              Relevant to this passenger &amp; route ({relevantRules.length})
            </h3>
            <div className="rules-list">
              {relevantRules.map((rule) => renderRuleCard(rule, false))}
            </div>
          </div>
          <div className="rules-group rules-group-other">
            <button
              type="button"
              className="other-rules-toggle"
              aria-expanded={showOtherRules}
              onClick={() => setShowOtherRules((value) => !value)}
            >
              <span>Other rules for this desk ({otherRules.length})</span>
              <span aria-hidden="true">{showOtherRules ? '−' : '+'}</span>
            </button>
            {showOtherRules && (
              <div className="rules-list">
                {otherRules.map((rule) => renderRuleCard(rule, false))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="rules-list">
          {rules.map((rule) => renderRuleCard(rule, Boolean(activeLookup)))}
        </div>
      )}
    </aside>
  );
}
