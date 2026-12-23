import { useId } from "react";
import "./event-axis.css";

const REGIONS = [
  { code: "US", name: "美国", short: "美" },
  { code: "CN", name: "中国", short: "中" },
  // Policy items carry lane "POLICY"; the lane is dropped while it has no entries.
  { code: "POLICY", name: "政策", short: "政" },
];

// Anchor each cluster to its first event. Unlike chaining by previous distance,
// this keeps every group within one marker width even in very dense windows.
function groupEvents(events, x, spacing) {
  const groups = [];
  for (const event of events) {
    const position = x(event.date);
    const previous = groups.at(-1);
    if (previous && position - previous.position < spacing) {
      previous.events.push(event);
    } else {
      groups.push({ events: [event], position });
    }
  }
  return groups;
}

export default function EventAxis({
  events,
  focused,
  onFocus,
  left,
  width,
  markerWidth,
  x,
  ticks,
  compact,
}) {
  const detailId = useId();
  const lanes = REGIONS.map((region) => {
    const entries = events.filter((event) => (event.lane ?? event.region) === region.code);
    return {
      ...region,
      entries,
      groups: groupEvents(entries, x, markerWidth + 4),
    };
  }).filter((region) => region.entries.length);
  const related = lanes
    .flatMap((lane) => lane.groups)
    .find((group) => group.events.some((event) => event.id === focused?.id));
  const selected = related?.events.find((event) => event.id === focused?.id);

  return (
    <section className="aim-capability-axis" aria-label="能力事件横轴">
      <div className="aim-capability-head">
        <h3>{lanes.some((lane) => lane.code === "POLICY") ? "能力与政策事件" : "能力事件"} <span>{events.length} 条</span></h3>
        <p>与上图共用日期。点按标记看详情，带数字的标记可展开多条事件。</p>
      </div>
      {events.length ? (
        <div
          className="aim-capability-track"
          style={{
            width,
            marginLeft: left,
            "--aim-capability-marker-width": `${markerWidth}px`,
          }}
        >
          <div className="aim-capability-dates" aria-hidden="true">
            {ticks.map(({ date, label }) => (
              <span key={date} style={{ left: x(date) }}>{label}</span>
            ))}
          </div>
          {lanes.map((lane) => (
            <div
              className={`aim-capability-lane aim-capability-${lane.code.toLowerCase()}`}
              role="group"
              aria-label={`${lane.name} · ${lane.entries.length} 条`}
              key={lane.code}
            >
              <span className="aim-capability-region" title={lane.name} aria-hidden="true">
                {compact ? lane.short : lane.name}
              </span>
              {lane.entries.map((event) => (
                <span
                  className={`aim-capability-date-dot${event.id === selected?.id ? " is-active" : ""}`}
                  key={event.id}
                  style={{ left: x(event.date) }}
                  aria-hidden="true"
                  data-event-id={event.id}
                />
              ))}
              {lane.groups.map((group) => {
                const first = group.events[0];
                const isSelected = related === group;
                const visible = isSelected ? selected : first;
                const count = group.events.length;
                return (
                  <button
                    className={`aim-capability-marker${isSelected ? " is-active" : ""}`}
                    key={first.id}
                    type="button"
                    aria-label={
                      count === 1
                        ? `${first.date} · ${first.title}`
                        : `${first.date} 至 ${group.events.at(-1).date} · ${count} 条事件：${group.events.map((event) => event.title).join("、")}`
                    }
                    aria-expanded={isSelected}
                    aria-controls={detailId}
                    title={group.events.map((event) => event.title).join(" / ")}
                    style={{ left: group.position }}
                    onClick={() => onFocus(visible)}
                  >
                    <span>{visible.title}</span>
                    {count > 1 && <b>{compact ? count : `+${count - 1}`}</b>}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      ) : (
        <p className="aim-capability-empty">这个日期范围或筛选条件下没有事件。</p>
      )}
      <div id={detailId} className="aim-capability-details" hidden={!selected}>
        {selected && (
          <>
            {related.events.length > 1 && (
              <div className="aim-capability-options" role="group" aria-label="展开的邻近事件">
                {related.events.map((event) => (
                  <button
                    key={event.id}
                    type="button"
                    aria-pressed={event.id === selected.id}
                    onClick={() => onFocus(event)}
                  >
                    <time dateTime={event.date}>{event.date}</time>
                    {event.title}
                  </button>
                ))}
              </div>
            )}
            <article aria-live="polite" className={`aim-capability-card aim-capability-${(selected.lane ?? selected.region).toLowerCase()}`}>
              <p className="aim-capability-meta">
                <time dateTime={selected.date}>{selected.date}</time>
                <span>{selected.company}</span>
                <span>{selected.type}</span>
              </p>
              <h4>{selected.title}</h4>
              <p>{selected.change}</p>
              {selected.evidence && <p className="aim-capability-evidence">证据与边界：{selected.evidence}</p>}
              {selected.source && (
                <a href={selected.source} target="_blank" rel="noreferrer">
                  {selected.sourceTitle || "原始来源"} ↗
                </a>
              )}
            </article>
          </>
        )}
      </div>
    </section>
  );
}
