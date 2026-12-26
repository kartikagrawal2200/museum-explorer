export default function JourneyTimeline({ journey }) {
  if (!Array.isArray(journey) || journey.length === 0) {
    return (
      <p className="muted-note">
        Journey and provenance timeline: Not recorded in the museum source.
      </p>
    );
  }

  return (
    <ol className="timeline">
      {journey.map((step, index) => (
        <li key={`${step.date}-${index}`} className="timeline-item">
          <span className="timeline-dot" aria-hidden="true" />
          <div className="timeline-content">
            <span className="timeline-date">{step.date || 'Not recorded'}</span>
            <p className="timeline-event">{step.event || 'Not recorded'}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
