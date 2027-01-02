// Extra user queries, distinct from the provider's display name. These do not
// assert that a similarly named company or platform is affiliated with the firm.
export const lookupNames:Record<string,string[]>={
  'topstep':['Top Step','Topstep X'],
  'apex-trader-funding':['Apex Funding','Apex Trading'],
  'lucid-trading':['Lucid prop firm'],
  fundednext:['Funded Next'], the5ers:['The 5ers','5ers'],
  '10four':['10FOUR prop firm'],atfunded:['AT Funded'],'ck-propfirm':['CK Prop Firm'],
  clickfunded:['Click Funded'],coinprop:['Coin Prop'],everfunded:['Ever Funded'],
  'funded-with-forex':['Funded With Forex prop firm'],level2markets:['Level 2 Markets'],
  proplynq:['Prop Lynq'],'qats-prop':['QATS prop firm'],'rzr-funded':['RZR Funding'],
  swissfirmup:['Swiss Firm Up'],
}
const normalize=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]+/g,'')
const searchIds=new Map(Object.entries(lookupNames).flatMap(([id,terms])=>terms.map(s=>[normalize(s),id] as const)))
export const findFirmName=(value:string)=>searchIds.get(normalize(value))
