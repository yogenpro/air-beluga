import { useState } from 'react';
import type { TravelDocument } from '../core/types';
import { countryName, DOCUMENT_LABELS } from './labels';
import { Icon, type IconName } from './Icons';
import { DocumentArtwork } from './DocumentArtwork';
import { displayInstant } from './time';
import { documentAttributeLookups, type LookupFilter } from './ruleMatching';

export function documentIcon(type: TravelDocument['type']): IconName {
  switch (type) {
    case 'PASSPORT':
      return 'globe';
    case 'ONWARD_TICKET':
      return 'ticket';
    case 'COVID_TEST':
      return 'lab';
    case 'ELECTRONIC_AUTHORIZATION':
      return 'chip';
    case 'RESIDENCE_PERMIT':
    case 'STUDY_PERMIT':
    case 'PERMANENT_RESIDENT_TRAVEL_DOCUMENT':
      return 'shield';
    default:
      return 'book';
  }
}

export function DocumentView({
  document,
  inspected,
  onInspect,
  passengerName,
  embedded = false,
  onLookup,
  activeLookupId,
}: {
  document: TravelDocument;
  inspected: boolean;
  onInspect: () => void;
  travelDate?: string;
  passengerName?: string;
  flightDeparture?: string;
  presentedPassportNumber?: string;
  embedded?: boolean;
  onLookup?: (filter: LookupFilter) => void;
  activeLookupId?: string;
}) {
  const [expanded, setExpanded] = useState(embedded || inspected);
  const isOpen = embedded || expanded;
  const label = `${DOCUMENT_LABELS[document.type]} (${document.id})`;
  const attributes = document.attributes;
  const test =
    document.type === 'COVID_TEST' ? attributes.covidTest : undefined;
  const format =
    document.type === 'PASSPORT' || document.type === 'TRAVEL_DOCUMENT'
      ? 'booklet'
      : document.type === 'VISA' ||
          document.type === 'PERMANENT_RESIDENT_TRAVEL_DOCUMENT'
        ? 'sticker'
        : document.type === 'RESIDENCE_PERMIT'
          ? 'card'
          : document.type === 'ONWARD_TICKET'
            ? 'ticket'
            : 'letter';

  const lookupChips = onLookup ? documentAttributeLookups(document) : [];

  return (
    <article
      className={`document document-${document.type.toLowerCase()} document-format-${format} ${isOpen ? 'is-open' : ''} ${inspected ? 'is-inspected' : ''} ${embedded ? 'is-embedded' : ''}`}
    >
      {!embedded && (
        <button
          type="button"
          className="document-cover"
          aria-label={`${isOpen ? 'Close' : 'Inspect'} ${label}`}
          aria-expanded={isOpen}
          aria-controls={`document-${document.id}`}
          onClick={() => {
            setExpanded(!expanded);
            if (!expanded) onInspect();
          }}
        >
          <span className="document-cover-icon" aria-hidden="true">
            <Icon name={documentIcon(document.type)} />
          </span>
          <span className="document-cover-main">
            <span className="document-cover-top">
              <strong>{DOCUMENT_LABELS[document.type]}</strong>
              {attributes.documentCode && (
                <span className="doc-pill doc-pill-code">
                  {attributes.documentCode}
                </span>
              )}
              {attributes.passportKind &&
                attributes.passportKind !== 'ORDINARY' && (
                  <span className="doc-pill doc-pill-neutral">
                    {attributes.passportKind}
                  </span>
                )}
              {attributes.biometric === false && (
                <span className="doc-pill doc-pill-neutral">
                  Non-electronic
                </span>
              )}
              {attributes.biometric === true && (
                <span className="doc-pill doc-pill-neutral">e-Passport</span>
              )}
            </span>
            <small className="document-cover-sub">
              {document.issuingCountry} ({countryName(document.issuingCountry)})
              {document.type !== 'COVID_TEST' &&
                ` · Valid until ${document.validUntil}`}
              {test && ` · ${test.method} · ${test.result}`}
            </small>
          </span>
          <span className="document-cover-right">
            {inspected && !isOpen && (
              <span className="doc-checked-tag">Checked</span>
            )}
            <span className="document-toggle-badge">
              {isOpen ? 'Close −' : 'Inspect +'}
            </span>
          </span>
        </button>
      )}
      {isOpen && (
        <section
          id={`document-${document.id}`}
          className="document-inspection"
          aria-label={`Fictional ${DOCUMENT_LABELS[document.type]}`}
        >
          {embedded && lookupChips.length > 0 && (
            <div className="doc-lookup-bar">
              <span className="doc-lookup-label">Check rules for:</span>
              {lookupChips.map((chip) => {
                const active = activeLookupId === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    className={`lookup-chip ${active ? 'is-active' : ''}`}
                    aria-pressed={active}
                    onClick={() => onLookup?.(chip)}
                  >
                    <span>{chip.label}</span>
                    <span className="lookup-arrow" aria-hidden="true">
                      ↗
                    </span>
                  </button>
                );
              })}
            </div>
          )}
          <DocumentArtwork document={document} passengerName={passengerName} />
          <details className="document-inspection-notes">
            <summary>Plain-text document fields</summary>
            <dl className="document-details">
              <div className="doc-field">
                <dt>Holder</dt>
                <dd>{document.holder}</dd>
              </div>
              {attributes.number && (
                <div className="doc-field">
                  <dt>Document number</dt>
                  <dd className="doc-mono">{attributes.number}</dd>
                </div>
              )}
              <div className="doc-field">
                <dt>Issued by</dt>
                <dd>
                  <strong>{document.issuingCountry}</strong>{' '}
                  <span className="muted">
                    ({countryName(document.issuingCountry)})
                  </span>
                </dd>
              </div>
              {document.type !== 'COVID_TEST' && (
                <>
                  <div className="doc-field">
                    <dt>Valid from</dt>
                    <dd className="doc-mono">{document.validFrom}</dd>
                  </div>
                  <div className="doc-field">
                    <dt>Valid until</dt>
                    <dd className="doc-mono">{document.validUntil}</dd>
                  </div>
                </>
              )}
              {test && (
                <>
                  <div className="doc-field doc-field-wide">
                    <dt>Sample collected</dt>
                    <dd className="doc-mono">
                      {test.sampleCollectedAt
                        ? displayInstant(test.sampleCollectedAt)
                        : test.sampleTimeLabel}
                    </dd>
                  </div>
                  <div className="doc-field doc-field-wide">
                    <dt>Report issued</dt>
                    <dd className="doc-mono">
                      {displayInstant(test.reportedAt)}
                    </dd>
                  </div>
                  <div className="doc-field">
                    <dt>Test method</dt>
                    <dd>
                      {test.method} · {test.testType}
                    </dd>
                  </div>
                  <div className="doc-field">
                    <dt>Result</dt>
                    <dd>{test.result}</dd>
                  </div>
                  <div className="doc-field">
                    <dt>Laboratory</dt>
                    <dd>{test.laboratory}</dd>
                  </div>
                  <div className="doc-field">
                    <dt>Collection site</dt>
                    <dd>{test.laboratoryLocation}</dd>
                  </div>
                  <div className="doc-field doc-field-wide">
                    <dt>Laboratory identity</dt>
                    <dd>
                      {test.laboratoryIdentity === 'CONFIRMED'
                        ? 'Confirmed in this fictional report'
                        : 'Unresolved — verify the report'}
                    </dd>
                  </div>
                </>
              )}
              {attributes.category && (
                <div className="doc-field doc-field-wide">
                  <dt>Category</dt>
                  <dd>{attributes.category}</dd>
                </div>
              )}
              {attributes.passportKind && (
                <div className="doc-field">
                  <dt>Passport type</dt>
                  <dd>{attributes.passportKind.toLowerCase()}</dd>
                </div>
              )}
              {attributes.biometric !== undefined && (
                <div className="doc-field">
                  <dt>Electronic passport</dt>
                  <dd>
                    {attributes.biometric
                      ? 'Yes · electronic chip'
                      : 'No · non-electronic'}
                  </dd>
                </div>
              )}
              {attributes.documentCode && (
                <div className="doc-field">
                  <dt>Document form</dt>
                  <dd className="doc-mono">{attributes.documentCode}</dd>
                </div>
              )}
              {attributes.destinationCountry && (
                <div className="doc-field">
                  <dt>Destination country</dt>
                  <dd>
                    <strong>{attributes.destinationCountry}</strong>{' '}
                    <span className="muted">
                      ({countryName(attributes.destinationCountry)})
                    </span>
                  </dd>
                </div>
              )}
              {attributes.entriesRemaining !== undefined && (
                <div className="doc-field">
                  <dt>Entries remaining</dt>
                  <dd>{attributes.entriesRemaining}</dd>
                </div>
              )}
              {attributes.status && (
                <div className="doc-field">
                  <dt>Status</dt>
                  <dd>{attributes.status}</dd>
                </div>
              )}
              {attributes.bookingReference && (
                <div className="doc-field">
                  <dt>Booking reference</dt>
                  <dd className="doc-mono">{attributes.bookingReference}</dd>
                </div>
              )}
              {attributes.linkedPassportNumber && (
                <div className="doc-field doc-field-wide">
                  <dt>Linked passport number</dt>
                  <dd className="doc-mono">
                    {attributes.linkedPassportNumber}
                  </dd>
                </div>
              )}
            </dl>
          </details>
        </section>
      )}
    </article>
  );
}
