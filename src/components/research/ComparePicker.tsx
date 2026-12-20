import {maxExtras} from '../../research/compareTickers'
import {money} from '../../research/leveraged-etf/tqqqStrategies'
import type {useCompareTickers} from './useCompareTickers'
import styles from './ComparePicker.css?raw'

type Comparison=ReturnType<typeof useCompareTickers>

export function ComparePicker({picker}:{picker:Comparison['picker']}) {
  const {host,peers,options,loading,error,notice,add,remove,ready,retry}=picker
  const full=peers.length>=maxExtras
  return <div className="cp-picker" ref={host}>
    <style>{styles}</style>
    <div className="cp-actions">
      <select aria-label="Add stock or ETF" value="" disabled={full||!!loading||!ready}
        onChange={e=>void add(e.currentTarget.value)}>
        <option value="" disabled>{full?'5 tickers added':loading?'Adding '+loading+'…':'+ Add stock or ETF'}</option>
        {options.map(t=><option key={t} value={t}>{t==='USD'?'USD · Ultra Semiconductors':t}</option>)}
      </select>
      <span>{peers.length} of {maxExtras} added</span>
      {peers.length>0&&<button type="button" className="cp-reset" onClick={()=>remove()}>Reset</button>}
    </div>
    {peers.length>0&&<div className="cp-chips">
      {peers.map(p=><button key={p.ticker} type="button" style={{color:p.color}}
        aria-label={'Remove '+p.ticker} onClick={()=>remove(p.ticker)}>{p.ticker} <span aria-hidden="true">×</span></button>)}
    </div>}
    {notice&&<div role="status">{notice}</div>}
    {error&&<div role="alert">{error} {!ready&&<button type="button" onClick={retry}>Retry</button>}</div>}
  </div>
}

const percent=(n:number)=>(n>0?'+':'')+n.toFixed(2)+'%'
export function CompareStats({stats}:{stats:Comparison['stats']}) {
  return <div className="cp-stats">
    <table aria-label="Results for the selected period">
      <thead><tr><th>Ticker</th><th>Total return</th><th>Value of $10,000</th><th>Max drawdown</th><th>Low to recovery</th></tr></thead>
      <tbody>{stats.map(s=><tr key={s.ticker}>
        <th scope="row" style={{color:s.color}}>{s.ticker}</th>
        <td data-label="Total return">{percent(s.total)}</td>
        <td data-label="Value of $10,000">{money(s.ending)}</td>
        <td data-label="Max drawdown">{percent(s.drawdown)}</td>
        <td data-label="Low to recovery">{s.lowToRecovery===null?'Still below':s.lowToRecovery.toLocaleString('en-US')+' days'}</td>
      </tr>)}</tbody>
    </table>
  </div>
}
