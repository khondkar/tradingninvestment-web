export const portfolioRevision = '2027-01-02'
export const portfolioTopics = symbol => {
  const key=symbol.toLowerCase()
  return [
    {id:key+'-portfolio-impact',name:symbol==='SPY'?'Did adding utilities or communications reduce SPY’s losses?':'Did adding '+symbol+' reduce SPY’s losses?'},
    {id:key+'-stress-2008',name:symbol==='XLC'?'How did telecom stocks fare in the 2008 crisis?':'How much did 2008 change the outlook for '+symbol+'?'}
  ]
}
