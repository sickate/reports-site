import { useEffect, useRef, useState } from 'react';
import { labs, formatShare, kindLabels, ownershipTitle, readingNote } from './ownership-data.js';
import './ownership.css';

function Share({ row, label = true }) {
  const upperBound = row.qualifier === 'less than';
  const lowerBound = row.qualifier === 'more than';
  return (
    <>
      {label && <span>{formatShare(row)}</span>}
      {row.value !== null && (
        <div className={'ownership-track ownership-' + row.kind} aria-hidden="true">
          <div className={upperBound || lowerBound ? 'ownership-range' : undefined} style={{
            width: (lowerBound ? 100 - row.value : row.value) + '%',
            marginLeft: lowerBound ? row.value + '%' : undefined,
          }} />
        </div>
      )}
    </>
  );
}

function OwnershipChart({ group }) {
  const quantified = group.rows.filter(row => row.value !== null);
  const missingCount = group.rows.length - quantified.length;
  return <figure className="ownership-chart">
    <figcaption>
      <strong>{group.title}</strong>
      <time dateTime={group.asOf}>As of {group.asOf}</time>
    </figcaption>
    {quantified.length > 0 ? <>
      <div className="ownership-chart-axis" aria-hidden="true">
        <span>0%</span><span>25%</span><span>50%</span><span>75%</span><span>100%</span>
      </div>
      <ul className="ownership-chart-bars" aria-label="Disclosed proportions">
        {quantified.map(row => <li key={row.holder}>
          <div className="ownership-chart-bar-label">
            <span>{row.holder}<small>{kindLabels[row.kind]}</small></span>
            <strong>{formatShare(row)}</strong>
          </div>
          <Share row={row} label={false} />
        </li>)}
      </ul>
      {missingCount > 0 && <p className="ownership-chart-note">Other disclosure rows do not report a percentage. See the evidence below.</p>}
    </> : <p className="ownership-chart-note">This disclosure does not report a percentage. See the evidence below.</p>}
  </figure>;
}

function OwnershipTable({ group, sources }) {
  const cited = sources.filter(source => group.rows.some(row => row.sourceIds.includes(source.id)));
  return (
    <section className="ownership-snapshot">
      <header>
        <h4>{group.title}</h4>
        <time dateTime={group.asOf}>As of {group.asOf}</time>
      </header>
      <p className="ownership-basis">{group.basis}</p>
      <table role="table" aria-label={group.title + ' · ' + group.asOf}>
        <thead role="rowgroup">
          <tr role="row">
            <th scope="col" role="columnheader">Holder or entity</th>
            <th scope="col" role="columnheader">Reported share</th>
            <th scope="col" role="columnheader">Evidence</th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          {group.rows.map(row => (
            <tr role="row" key={row.holder}>
              <th role="rowheader" scope="row">{row.holder}<small>{kindLabels[row.kind]}</small></th>
              <td role="cell" className="ownership-share"><Share row={row} /></td>
              <td role="cell" className="ownership-evidence">
                {row.note}{' '}
                {row.sourceIds.map(id => {
                  const number = cited.findIndex(source => source.id === id) + 1;
                  const source = cited[number - 1];
                  return <a key={id} href={source.url} aria-label={source.title + ', ' + source.date}>[{number}]</a>;
                })}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <ol className="ownership-sources" aria-label={'Sources for ' + group.title}>
        {cited.map(source => (
          <li key={source.id}><a href={source.url}>{source.title}</a> · <time dateTime={source.date}>{source.date}</time></li>
        ))}
      </ol>
    </section>
  );
}

function initialDisclosure(lab) {
  return (lab.groups.find(group => group.rows.some(row => row.value !== null)) ?? lab.groups[0]).title;
}

export default function Ownership() {
  const [labId, setLabId] = useState(labs[0].id);
  const [snapshot, setSnapshot] = useState(initialDisclosure(labs[0]));
  const lab = labs.find(item => item.id === labId);
  const groups = lab.groups.filter(group => !snapshot || snapshot === group.title);
  const section = useRef(null);
  useEffect(() => {
    if (window.location.hash === '#model-lab-ownership') section.current?.scrollIntoView();
  }, []);
  return (
    <section id="model-lab-ownership" ref={section} className="ownership-panel" aria-labelledby="ownership-heading">
      <p className="ownership-kicker">Model Lab Network · Ownership charts</p>
      <h2 id="ownership-heading">{ownershipTitle}</h2>
      <div className="ownership-filter">
        <label htmlFor="ownership-company">Company</label>
        <select id="ownership-company" value={labId} onChange={event => {
          const next = labs.find(item => item.id === event.target.value);
          setLabId(next.id);
          setSnapshot(initialDisclosure(next));
        }}>
          {labs.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
        <label htmlFor="ownership-disclosure">Disclosure</label>
        <select id="ownership-disclosure" value={snapshot} onChange={event => setSnapshot(event.target.value)}>
          <option value="">All disclosures</option>
          {lab.groups.map(group => <option key={group.title} value={group.title}>{group.title} · {group.asOf}</option>)}
        </select>
      </div>
      <div className="ownership-charts">
        <h3>{lab.name}</h3>
        {groups.map(group => <OwnershipChart key={group.title} group={group} />)}
      </div>
      <p className="ownership-intro">{lab.summary}</p>
      <p className="ownership-intro">{readingNote}</p>
      {groups.map(group => <OwnershipTable key={group.title} group={group} sources={lab.sources} />)}
    </section>
  );
}
