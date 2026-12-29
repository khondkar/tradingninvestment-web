// Annual operating expense ratios as published by the issuers, in percent.
export const checked='2026-12-29'
export const fees={
 SPY:{percent:0.0945,name:'State Street · S&P 500',source:'https://www.ssga.com/us/en/intermediary/etfs/state-street-spdr-sp-500-etf-trust-spy'},
 VOO:{percent:0.03,name:'Vanguard · S&P 500',source:'https://advisors.vanguard.com/investments/products/voo/vanguard-sp-500-etf'},
 IVV:{percent:0.03,name:'iShares · S&P 500',source:'https://www.ishares.com/us/products/239726/ishares-core-sp-500-etf'},
 SPYM:{percent:0.02,name:'State Street · S&P 500',source:'https://www.ssga.com/us/en/intermediary/etfs/state-street-spdr-portfolio-sp-500-etf-spym'},
 VGT:{percent:0.09,name:'Vanguard · Information technology',source:'https://advisors.vanguard.com/investments/products/vgt/vanguard-information-technology-etf'},
 XLK:{percent:0.08,name:'State Street · Technology',source:'https://www.ssga.com/us/en/intermediary/etfs/state-street-technology-select-sector-spdr-etf-xlk'},
 QQQ:{percent:0.18,name:'Invesco · Nasdaq-100',source:'https://www.invesco.com/us/en/financial-products/etfs/invesco-qqq-trust-series-1.html'},
 DIA:{percent:0.16,name:'State Street · Dow Jones',source:'https://www.ssga.com/us/en/intermediary/etfs/state-street-spdr-dow-jones-industrial-average-etf-trust-dia'},
 IWM:{percent:0.19,name:'iShares · Russell 2000',source:'https://www.ishares.com/us/products/239710/ishares-russell-2000-etf'},
 VTI:{percent:0.03,name:'Vanguard · Total U.S. market',source:'https://advisors.vanguard.com/investments/products/vti/vanguard-total-stock-market-etf'},
 RSP:{percent:0.2,name:'Invesco · S&P 500 equal weight',source:'https://www.invesco.com/us/en/financial-products/etfs/invesco-sp-500-equal-weight-etf.html'}
}
export function estimate(ticker,amount,years=1){
 if(!Object.hasOwn(fees,ticker))return null
 const ratio=fees[ticker].percent
 const annual=amount*ratio/100
 const saving=amount*(fees.SPY.percent-ratio)/100
 return {...fees[ticker],ticker,annual,saving,total:annual*years,difference:-saving*years}
}
export function breakEvenMonths(saving,cost){
 if(saving<=0||cost<0||!Number.isFinite(cost))return null
 return Math.ceil(cost*12/saving-1e-9)
}
