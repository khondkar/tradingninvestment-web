import { groups, useFlyout, ToolMenu, TradeShortcuts } from './Flyout';
import { Mark, StudyBar } from './StudyBar';
import { Children, useEffect, useLayoutEffect, useRef, useState, useId, useCallback } from 'react';
const desktop = ['holdings', 'returns', 'strategy-lab', 'trading-lab', 'compare', 'risk'];
const phone = ['returns', 'compare', 'risk', 'strategy-lab', 'trading-lab'];
const directory = ['returns', 'holdings', 'compare', 'risk', 'strategy-lab', 'trading-lab', 'drawdown', 'recovery', 'video', 'fundamentals'];
const captions = {
    holdings: 'Holdings', returns: 'Returns', 'strategy-lab': 'Strategy Lab', 'trading-lab': 'Trading Lab',
    compare: 'Compare', risk: 'Risk', video: 'Dividends', fundamentals: 'Fundamentals', drawdown: 'Drawdown', recovery: 'Recovery'
};
const group = (tab) => tab.endsWith('-return') ? 'returns' : tab === 'calculator' ? 'risk' : tab;
const defaultHints = {
    holdings: 'Companies · Portfolio weights',
    returns: 'Calculator · Price · Total · Real',
    'strategy-lab': 'Backtest · Optimizer · Monte Carlo',
    'trading-lab': 'Trade plan · Crossovers · Cup with handle',
    compare: 'SPY · DIA · IWM · Custom',
    risk: 'Risk metrics · Risk calculator',
    video: 'Payouts · Distribution history',
    fundamentals: 'Fees · Holdings · P/E',
    drawdown: 'Declines from previous peaks',
    recovery: 'Recovery dates · Time to break even'
};
function ordinary(event) {
    return !event.altKey && !event.metaKey && !event.shiftKey && !event.ctrlKey && event.button === 0;
}
export default function SectorMenu({ fund, active, children, label, navProps, crashYear }) {
    const prefix = '#'+fund.key+'-';
    const hints = { ...defaultHints, compare: (['XLC','XLU'].includes(fund.symbol)?[...fund.peers,'SPY','Custom']:['SPY',...fund.peers,'Custom']).join(' · '), fundamentals: 'Forward P/E · P/B · EPS growth' };
    const root = useRef(null);
    const button = useRef(null);
    const [compact, setCompact] = useState(() => window.innerWidth <= 760);
    const [mode, setMode] = useState('closed');
    const open = mode !== 'closed';
    const [hovered, hover] = useState('');
    const [focused, focus] = useState('');
    const leaving = useRef(0);
    const list = useRef(null);
    const clear = useCallback(() => {
        window.clearTimeout(leaving.current);
    }, []);
    const close = useCallback(() => {
        clear();
        setMode('closed');
        hover('');
        focus('');
    }, [clear]);
    const fly = useFlyout(compact, root, close);
    const flyId = useId();
    const pin = () => {
        fly.hide();
        clear();
        hover('');
        focus('');
        setMode('pinned');
    };
    const leaveSoon = (overAnotherTab = false) => {
        clear();
        if (mode === 'hover' || (overAnotherTab && open)) {
            leaving.current = window.setTimeout(() => setMode('closed'), overAnotherTab ? 120 : 220);
        }
    };
    const shown = hovered || focused || group(active);
    const description = compact && shown === 'trading-lab' ? 'Trade plan · Crossovers · Cup & handle' : hints[shown];
    const menuId = useId();
    const items = new Map();
    for (const child of Children.toArray(children)) {
        const key = child.props.href.replace(prefix, '');
        items.set(group(key), child.props);
    }
    const xlu=fund.symbol==='XLU'
    const visible = xlu ? compact?['holdings','returns','compare']:['holdings','returns','compare','fundamentals','risk']
        : fund.symbol==='XLC'
        ? ['holdings','compare','returns','risk','strategy-lab','trading-lab'].slice(0,compact?5:6)
        : compact ? phone : desktop;
    const insideMore = !visible.includes(group(active));
    useLayoutEffect(() => {
        const media = matchMedia('(max-width:760px)');
        const update = () => { setCompact(media.matches); close(); };
        media.addEventListener('change', update);
        return () => { clear(); media.removeEventListener('change', update); };
    }, [clear, close]);
    useEffect(() => {
        const outside = (e) => { if (!root.current?.contains(e.target))
            close(); };
        const escape = (e) => {
            if (e.key === 'Escape' && !e.defaultPrevented)
                close();
        };
        document.addEventListener('pointerdown', outside, true);
        document.addEventListener('focusin', outside);
        document.addEventListener('keydown', escape);
        window.addEventListener('blur', close);
        window.addEventListener('hashchange', close);
        return () => {
            document.removeEventListener('pointerdown', outside, true);
            document.removeEventListener('focusin', outside);
            document.removeEventListener('keydown', escape);
            window.removeEventListener('blur', close);
            window.removeEventListener('hashchange', close);
        };
    }, [close]);
    useLayoutEffect(() => {
        if (!open)
            return;
        const menu = list.current;
        const trigger = button.current;
        const host = root.current;
        // Stay below the bar. Only reveal extra space if the trigger sits at the viewport edge.
        const room = () => Math.floor(window.innerHeight - trigger.getBoundingClientRect().bottom - 14);
        const place = () => { menu.style.maxHeight = Math.max(70, room()) + 'px'; };
        const needed = Math.min(menu.scrollHeight + 8, innerHeight - host.offsetHeight - 30);
        if (room() < needed && compact)
            host.scrollIntoView({ block: 'start', behavior: 'instant' });
        else if (room() < needed)
            window.scrollBy({ top: needed - room(), behavior: 'instant' });
        host.dataset.expanded = 'true';
        menu.scrollTop = 0;
        place();
        window.addEventListener('resize', place);
        window.addEventListener('scroll', place, { passive: true });
        return () => {
            delete host.dataset.expanded;
            window.removeEventListener('resize', place);
            window.removeEventListener('scroll', place);
        };
    }, [open]);
    function dismiss() {
        if (root.current?.contains(document.activeElement))
            button.current?.focus({ preventScroll: true });
        close();
    }
    function keyboard(e) {
        if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey)
            return;
        if (e.key === 'Escape' && open) {
            e.preventDefault();
            dismiss();
            return;
        }
        const target = e.target;
        if (target === button.current && e.key === 'ArrowDown') {
            e.preventDefault();
            pin();
            requestAnimationFrame(() => root.current?.querySelector('.qn-choices a')?.focus());
            return;
        }
        if (e.key === ' ' && target.tagName === 'A') {
            e.preventDefault();
            target.click();
            return;
        }
        const row = target.closest('.qn-strip,.qn-choices');
        if (!row)
            return;
        const entries = Array.from(row.querySelectorAll('a,button'));
        const i = entries.indexOf(target);
        const steps = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: entries.length - 1 };
        if (row.classList.contains('qn-choices') || compact) {
            const box = target.closest('a,button').getBoundingClientRect();
            for (const dir of [1, -1]) {
                const near = entries.map((el, index) => ({ index, r: el.getBoundingClientRect() }))
                    .filter(({ r }) => dir * (r.y - box.y) > 3)
                    .sort((a, b) => dir * (a.r.y - b.r.y) || Math.abs(a.r.x - box.x) - Math.abs(b.r.x - box.x))[0];
                steps[dir === 1 ? 'ArrowDown' : 'ArrowUp'] = near?.index ?? i;
            }
        }
        if (!Object.hasOwn(steps, e.key) || i < 0)
            return;
        e.preventDefault();
        entries[(steps[e.key] + entries.length) % entries.length].focus();
    }
    function link(id, secondary = false) {
        const item = items.get(id);
        if (!item)
            return null;
        const selected = group(active) === id;
        return <a href={item.href} key={id} data-section={id} aria-expanded={!secondary && !compact && groups[id] ? fly.tool === id : undefined} aria-controls={!secondary && fly.tool === id ? flyId : undefined} aria-describedby={menuId + '-' + id} aria-current={selected ? 'location' : undefined} onPointerEnter={secondary ? undefined : event => {
                if (event.pointerType === 'touch' || event.buttons)
                    return;
                fly.enter(event, id);
                leaveSoon(true);
                hover(id);
            }} onPointerLeave={secondary ? undefined : () => { hover(''); fly.away(); }} onFocus={secondary ? undefined : event => {
                if (event.currentTarget.matches(':focus-visible'))
                    focus(id);
            }} onBlur={secondary ? undefined : () => focus('')} onClick={event => {
                if (!ordinary(event))
                    return;
                fly.hide();
                if (secondary)
                    dismiss();
                else
                    close();
                item.onClick(event);
                const board = root.current?.closest('.tq-board');
                if (xlu && board)requestAnimationFrame(()=>board.scrollIntoView({block:'start',behavior:'instant'}));
                else if (selected && board && board.getBoundingClientRect().top < -12)
                    board.scrollIntoView({ block: 'start', behavior: 'instant' });
            }}>
      {secondary ? <><span className="qn-item-name">{xlu&&id==='returns'?'Growth':captions[id]}</span>
        <span id={menuId + '-' + id} className="qn-item-hint">{compact ? { holdings: "Weights by company", returns: "Price · Total · Real", compare: "Funds & stocks", risk: "Metrics & calculator", "strategy-lab": "Backtest · Simulate", "trading-lab": "Signals & trade plans", drawdown: "Losses from peaks", recovery: "Time to break even", video: "Payment history", fundamentals: "Fees & valuation" }[id] : hints[id]}</span>
        <span className="qn-tick" aria-hidden="true">{selected ? '✓' : '›'}</span>
      </> : <><Mark name={id}/><span>{xlu&&id==='returns'?'Growth':captions[id]}</span>{groups[id] && !compact && <svg className="tn-hint" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M2 4.5 6 8l4-3.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>}</>}
    </a>;
    }
    function jump(event) {
        if (!ordinary(event))
            return;
        const hash = event.currentTarget.hash;
        dismiss();
        if (hash === prefix + 'custom-backtest')
            window.dispatchEvent(new Event('show-backtest'));
        if (hash === window.location.hash) {
            event.preventDefault();
            const destination = document.getElementById(hash.slice(1));
            const board = root.current?.closest('.tq-board');
            const section = destination?.closest('[data-tqqq-panel]') ? board : destination;
            if (!section || destination?.closest('[data-tqqq-panel][hidden]')) {
                window.dispatchEvent(new HashChangeEvent('hashchange'));
            }
            else
                requestAnimationFrame(() => section.scrollIntoView({ block: 'start', behavior: 'instant' }));
        }
    }
    return <><nav className="x-tabs qn-tools nm-tools" aria-label={label} ref={root} {...navProps} onKeyDown={e => { fly.keyboard(e); if (!e.defaultPrevented)
        keyboard(e); }} onPointerLeave={event => { navProps.onPointerLeave?.(event); if (event.pointerType !== 'touch')
        leaveSoon(); }}>
    <div className="qn-strip">
            {xlu&&<a href="#xlu-overview" className="xu-home" aria-label="Back to the XLU study" onClick={jump}><svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 17V3M3 10l7-7 7 7"/></svg><span>XLU</span></a>}
      {visible.map(key => link(key))}
      {xlu&&!compact&&<><a href="#xlu-annual-table" onClick={jump}>By year</a><a href="#xlu-recovery-study" onClick={jump}>Recovery</a></>}
      <button ref={button} type="button" className={'qn-more' + (insideMore ? ' qn-in-more' : '')} aria-controls={menuId} aria-expanded={open} aria-label={xlu?(compact?'More':'All tools'):insideMore ? 'All tabs, current section ' + captions[group(active)] : 'All tabs'} onPointerEnter={event => {
            if (event.pointerType === 'touch' || event.buttons)
                return;
            fly.hide();
            clear();
            hover('');
            if (!open)
                setMode('hover');
        }} onClick={event => { event.currentTarget.focus({ preventScroll: true }); if (mode === 'pinned')
        close();
    else
        pin(); }}>
        <Mark name="all"/><span>{xlu?(compact?'More':'All tools'):'All tabs'}</span><svg className="nm-chevron" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="m3 6 5 5 5-5"/></svg>
      </button>
    </div>
    <ToolMenu prefix={prefix} menu={fly} id={flyId} caption={captions[fly.tool]}/><div className="qn-choices" id={menuId} ref={list} hidden={!open} onPointerEnter={clear} onFocus={() => { if (mode === 'hover')
        pin(); }}>
      <div className="qn-grid qn-directory">{directory.map(id => link(id, true))}</div>
      <div className="qn-extra">Quick links</div>
      <div className="qn-grid qn-sub">
        {xlu&&<><a href="#xlu-annual-table" onClick={jump}>Returns by year</a><a href="#xlu-income" onClick={jump}>Cash dividends</a></>}
        <a href={items.get('returns')?.href} onClick={jump}>Investment calculator</a>
        <a href={prefix + 'recovery-study'} onClick={jump}>{crashYear} crash study</a>
        <a href={prefix + 'custom-backtest'} onClick={jump}>Portfolio backtest</a>
        <a href={prefix + 'monte-carlo'} onClick={jump}>Monte Carlo</a>
        <a href={prefix + 'chart-data'} onClick={jump}>Chart data</a>
        <a href="#related-research" onClick={jump}>Related research</a>
      </div>
    </div>
 </nav>
 {xlu&&<StudyBar prefix={prefix} anchorsOnly/>}
 {xlu?<div className="xu-workhead" hidden={active==='holdings'}><a href="#xlu-overview">← Back to study</a>{group(active)==='returns'?<a className="xu-annual" href="#xlu-annual-table">Returns by year ↓</a>:<span>{captions[group(active)]}</span>}</div>:compact && group(active) === 'trading-lab' ? <TradeShortcuts prefix={prefix}/> : compact && group(active) === 'strategy-lab' ? null : <StudyBar slug={fund.slug} prefix={prefix} active={active} compact={compact} shown={shown} caption={captions[shown]} hint={description}/>}</>;
}
