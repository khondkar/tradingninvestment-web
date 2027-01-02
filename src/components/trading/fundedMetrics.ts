import raw from './funded-metrics.json'
export type Metric = { value: string; source: string; checkedAt?: string }
// Additional list prices for the named plan use its fee and activation sources.
// Only the prices apply at these sizes. Other rules stay tied to the example.
type TierPrice = { billing:string; entry:number; activation:number }
export type CostTerms = {reset?:string|Record<string,number|boolean>;deferred?:number;activationOnce?:number;renewalUnknown?:boolean}
export type Research = { costTerms?:CostTerms; plan: string; checkedAt: string; legacy?: boolean; metrics: Record<string, Metric>; additionalPrices?:Record<string,TierPrice> }
export const research: Record<string, Research> = raw as Record<string,Research>
export const metricGroups = [
 { title: 'Funding stages & instruments', id: 'stages', fields: [['simStage','Simulated funded account'],['liveStage','Live account'],['instruments','Selected instruments']] },
 { title: 'Plan options & account limits', id: 'options', fields: [['activationOption','Separate $0 activation option'],['capacity','Account or allocation limit'],['copying','Copying between your accounts']] },
 { title: 'Pricing & account sizes', id: 'pricing', fields: [['sizes','Account sizes'],['fee','Evaluation / entry fee'],['activation','Activation fee'],['billing','Billing cycle'],['reset','Reset fee'],['refund','Fee refund'],['data','Market data fees']] },
 { title: 'Evaluation & risk limits', id: 'evaluation', fields: [['evaluation','Evaluation type'],['target','Profit targets'],['drawdown','Drawdown type'],['maxLoss','Maximum loss'],['dailyLoss','Daily loss limit'],['days','Minimum trading days'],['consistency','Consistency rule']] },
 { title: 'Profit share & payouts', id: 'payouts', fields: [['split','Trader profit share'],['payout','Payout frequency / eligibility'],['payoutLimits','Payout limits & buffer']] },
 { title: 'Platforms & trading rules', id: 'rules', fields: [['platforms','Trading platforms'],['contracts','Contract limits'],['leverage','Leverage'],['news','News trading'],['holding','Overnight / weekend'],['restrictions','Other trading restrictions'],['account','Account environment']] },
 { title: 'Company & eligibility', id: 'company', fields: [['established','Established'],['headquarters','Headquarters'],['us','US trader eligibility'],['countries','Country restrictions'],['rating','Independent review rating']] },
] as const
export const allFields = metricGroups.flatMap(g=>[...g.fields])
export const summaryFields = [['sizes','Account sizes'],['fee','Evaluation / entry fee'],['split','Profit share'],['drawdown','Drawdown type'],['evaluation','Evaluation'],['rating','Review rating']] as const
export function getMetric(id: string, key: string) {return research[id]?.metrics[key]}
export function baseSplit(id: string) {return Number(getMetric(id,'split')?.value.match(/^(\d+)%/)?.[1]??NaN)}
export function matchesSize(id: string, size: string) {return !size || (getMetric(id,'sizes')?.value.match(/\$[\d.]+[KM]/g)??[] as string[]).some(s=>s===size)}
export function usdFee(id: string) {return Number(getMetric(id,'fee')?.value.match(/^(?:From |Approx\. )?\$([\d,.]+)/)?.[1]?.replaceAll(',','')??NaN)}
