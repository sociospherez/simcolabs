import { useId, useRef, useState } from 'react';
import { searchSuggestions } from './directorySearch.js';
import { EvidenceIcon } from './EvidenceLabel';

export default function DirectorySearch({ value, index, onChange, onChoose, directoryCount, resultCount, onClearOtherFilters }) {
  const id = useId();
  const input = useRef(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const options = searchSuggestions(index, value);
  const expanded = open && options.length > 0;
  const choose = option => { onChoose(option); setOpen(false); setActive(-1); };
  const browse = () => { onChange(''); setActive(-1); setOpen(true); input.current?.focus(); };
  const noDirectoryMatch = value.trim() && directoryCount === 0;
  const hiddenByFilters = value.trim() && directoryCount > 0 && resultCount === 0;

  return <div className="sg-search-control" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) { setOpen(false); setActive(-1); } }}>
    <label htmlFor={id}>Search</label>
    <div className="sg-search-input-wrap">
      <input ref={input} id={id} role="combobox" type="text" aria-label="Search" aria-autocomplete="list" aria-haspopup="listbox"
        aria-expanded={expanded} aria-controls={expanded ? `${id}-options` : undefined}
        aria-activedescendant={expanded && active >= 0 ? `${id}-option-${active}` : undefined}
        aria-describedby={`${id}-hint${noDirectoryMatch || hiddenByFilters ? ` ${id}-feedback` : ''}`}
        placeholder="School, postcode or covered area" value={value} autoComplete="off" spellCheck="false"
        onFocus={() => setOpen(true)} onChange={event => { onChange(event.target.value); setOpen(true); setActive(-1); }}
        onKeyDown={event => {
          if (event.key === 'Escape') { setOpen(false); setActive(-1); return; }
          if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && options.length) {
            event.preventDefault(); setOpen(true);
            const next = event.key === 'ArrowDown' ? (active + 1) % options.length : (active <= 0 ? options.length - 1 : active - 1);
            setActive(next);
            requestAnimationFrame(() => document.getElementById(`${id}-option-${next}`)?.scrollIntoView({ block: 'nearest' }));
          }
          if (event.key === 'Enter' && expanded && active >= 0) { event.preventDefault(); choose(options[active]); }
        }} />
      {value && <button className="sg-search-clear" aria-label="Clear search" onClick={browse}>×</button>}
      {expanded && <ul id={`${id}-options`} role="listbox" aria-label="Local search suggestions" className="sg-search-options">
        {options.map((option, i) => <li id={`${id}-option-${i}`} key={option.key} role="option" aria-selected={i === active}
          className={i === active ? 'is-active' : ''} onPointerDown={event => event.preventDefault()} onClick={() => choose(option)}>
          <span className="sg-suggestion-kind">{option.kind === 'school' ? 'School' : option.kind === 'postcode' ? 'Postcode' : 'Area'}</span>
          <span><strong>{option.label}</strong><small>{option.detail}</small></span>
        </li>)}
      </ul>}
    </div>
    <p id={`${id}-hint`} className="sg-search-hint">Suggestions cover this South Hampshire directory only. You can also search by URN or SEND area.</p>
    {(noDirectoryMatch || hiddenByFilters) && <div id={`${id}-feedback`} className="sg-search-feedback" role="status">
      <EvidenceIcon />
      <div>{noDirectoryMatch ? <>
        <strong>No match in this local directory.</strong>
        <p>Try a school name, postcode or one of the seven covered areas. This search does not cover the whole UK.</p>
        <button onClick={browse}>Browse covered areas</button>
      </> : <>
        <strong>{directoryCount} {directoryCount === 1 ? 'setting matches' : 'settings match'} in the directory, but your other filters hide {directoryCount === 1 ? 'it' : 'them'}.</strong>
        <button onClick={onClearOtherFilters}>Clear other filters</button>
      </>}</div>
    </div>}
  </div>;
}
