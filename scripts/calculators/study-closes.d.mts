type CloseSeries = {symbol:string, through:string, rows:[string,number][]}
export function studyQuote<T extends CloseSeries>(quote:T):T | (CloseSeries & {closeOnly:true})
export function extendCloses(quote:CloseSeries, through:string, rows:[string,number][]):CloseSeries & {closeOnly:true}
