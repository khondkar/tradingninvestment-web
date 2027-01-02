// Each example names the terms that support it. The renderer resolves them to dated firm links.
export type GuideCopy = {
  question:string
  answer:string
  method:string
  example:string
  columns:[string,string,string]
  comparison:[string,string,string][]
  takeaway:string
  sources:string[]
  fields:string[]
  faq:[string,string][]
  instruments?:{question:string;answer:string;example:string}
  next:string[]
}

export const content:Record<string,GuideCopy>={
  tier:{
    question:'How much does a $50K evaluation actually cost?',
    answer:'Topstep’s $49 Standard evaluation costs $198 if you pass in the first month and activate one account. Its $95 monthly option costs $95 in the same scenario. Tradeify Select costs $174 and Apex Intraday Standard costs $348 before discounts. Each example starts with $2,000 of loss room on a $50,000 account.',
    method:'Only evaluation plans with an explicit $50K quote are included. A missing quote is excluded even if the size is available. Compare the named path before using any coupon. Separate no-activation options can have a different purchase price.',
    example:'From purchase to one activation',
    columns:['$50K evaluation','Entry + activation','First-pass cost'],
    comparison:[['Topstep No Activation Fee','$95 + $0','$95'],['Tradeify Select','$174 + $0','$174'],['Topstep Standard','$49 + $149','$198'],['Apex Intraday Standard','$269 + $79','$348']],
    takeaway:'Assumes one attempt, a pass in the first month and no paid resets, optional data or taxes. Tradeify uses the 40% consistency option. At four monthly payments, Topstep Standard costs $345 and the no-activation option costs $380.',
    sources:['tradeify:fee','tradeify:activation','tradeify:maxLoss','topstep:fee','topstep:activation','topstep:maxLoss','apex-trader-funding:fee','apex-trader-funding:activation','apex-trader-funding:maxLoss','tradeify:contracts','topstep:contracts'],
    fields:['fee','activation','drawdown'],
    faq:[
      ['When is Topstep Standard cheaper than the no-activation option on a $50K evaluation?','With one activation, three monthly payments cost $296 on Standard and $285 on the no-activation option. At four payments the totals are $345 and $380. Each extra monthly payment widens the Standard advantage by $46. A reset or discount can change the result.'],
      ['What is the difference between $50K of buying power and $2,000 of loss room?','On these examples a $500 loss uses 25% of the starting loss allowance. It is only 1% of the headline balance. The loss limit determines how close you are to a breach.'],
      ['How many mini or micro contracts can I use?','In these $50K evaluations, Topstep lists five minis or 50 micros. Tradeify Select lists four minis or 40 micros. Limits are ceilings, and funded scaling rules may differ.'],
      ['Does every $50K plan cost $200 to $500?','No. Some entry quotes fall below $200. Check how many renewals you expect to pay, whether activation is included and how long the evaluation stays valid.']
    ],next:['eod','once','versus']
  },
  eod:{
    question:'Can an unrealized gain raise my loss floor?',
    answer:'An end-of-day trail recalculates from the closing balance. An intraday trail can move with an open gain. On either plan the active floor can still be enforced while a trade is open.',
    method:'These plans explicitly mention an end-of-day loss calculation. Check the stage on each row. Some switch to intraday trailing after the evaluation. Fixed drawdowns and unconfirmed methods are excluded.',
    example:'Apex $50K · change the high and close',
    columns:['Loss floor','EOD','Intraday'],
    comparison:[['Start','$48,000','$48,000'],['High $51,000','$48,000','$49,000'],['Close $50,200','$48,200 next session','$49,000']],
    takeaway:'The example starts at $50,000 with a $2,000 trail. Equity rises to the high and then falls to the close. The EOD floor moves for the next session. This illustration stays below the lock level and excludes fees and earlier gains.',
    sources:['apex-eod:drawdown','apex-eod:maxLoss','apex-eod:dailyLoss','apex-trader-funding:drawdown','apex-trader-funding:maxLoss','my-funded-futures:drawdown'],
    fields:['drawdown','maxLoss','dailyLoss'],
    faq:[
      ['What happens if I close at breakeven after an open profit on Apex $50K?','Suppose a new evaluation rises to $51,500 and finishes at $50,000 after costs. The intraday floor moves to $49,500, leaving $500. The end-of-day floor stays at $48,000, leaving $2,000 to that threshold. The separate $1,000 daily loss limit on Apex EOD can stop trading sooner.'],
      ['Can I wait for a losing position to recover before the close?','The current threshold still applies intraday. On Apex EOD, touching the existing drawdown threshold can end the evaluation. The next recalculation does not undo a breach.'],
      ['Is a daily loss limit the same as an EOD trail?','Apex $50K EOD has a separate $1,000 daily loss limit and a $2,000 maximum drawdown. Track both. A trading pause and an account failure have different consequences.'],
      ['Does the same trail apply after passing?','Check both agreements. The Rapid example uses end-of-day evaluation drawdown and an intraday trail on its simulated funded account.']
    ],next:['tier','futures','versus']
  },
  once:{
    question:'Does a one-time payment cover activation too?',
    answer:'Sometimes. Tradeify Select lists one evaluation payment and $0 activation. Apex Intraday Standard charges once for the evaluation, then charges again to activate. Topstep’s no-activation path still bills monthly until passing or cancellation.',
    method:'Includes explicit one-time entry charges only. Use the $0 activation filter for plans where the quoted path also lists no activation charge. Missing or alternate-path prices do not qualify for that filter.',
    example:'Two fees to check before checkout',
    columns:['$50K path','Entry billing','Activation'],
    comparison:[['Tradeify Select','$174 once','$0'],['Apex Intraday Standard','$269 once','$79'],['Topstep alternative','$95 monthly','$0']],
    takeaway:'The monthly alternative is shown for context. Of these examples, only Tradeify Select combines a single entry payment and no activation fee on the quoted path.',
    sources:['tradeify:fee','tradeify:activation','tradeify:reset','apex-trader-funding:fee','apex-trader-funding:activation','topstep:activationOption'],
    fields:['fee','activation','reset'],
    faq:[
      ['Does a one-time purchase last forever?','Check the evaluation expiry date. Losing eligibility or running out of time may mean buying an extension or another evaluation.'],
      ['How much does a reset change the total?','The $50K Tradeify Select 40% example costs $174 upfront. One listed $119 reset takes the total to $293 before any other costs.'],
      ['Why does the $0 filter exclude an alternate purchase path?','Some firms offer two checkout prices. Pairing the lower entry price from one option with the free activation from another would understate the cost.']
    ],next:['tier','zero','cost']
  },
  fast:{
    question:'Does on demand mean I can withdraw today?',
    answer:'Only if the account already meets the rules. Check the first eligible date, the conditions for a repeat request and how long the transfer takes. These are three separate clocks.',
    method:'Includes explicitly documented daily, weekly, seven-day or on-demand request options. A faster first request or paid add-on is identified in the plan terms. Processing promises alone do not qualify.',
    example:'When can the first request open?',
    columns:['Plan','Request window','Condition to check'],
    comparison:[['Stellar Instant','On demand','5% at day-end'],['Rapid $50K','After 24 hours','Buffer and minimum'],['Trading Pit Prime','Every 7 days','5 qualifying days']],
    takeaway:'Five $150 qualifying days add up to $750. That meets the example day count at The Trading Pit. Timing, loss limits and remaining withdrawal conditions still apply.',
    sources:['fundednext-instant:payout','my-funded-futures:payout','my-funded-futures:payoutLimits','the-trading-pit:payout','tradeify:payoutLimits'],
    fields:['payout','payoutLimits','split'],
    faq:[
      ['How does a growth threshold change the timing?','On Stellar Instant, $100 growth on a $2,000 account is 5%. On a $10,000 account the same gain is 1%. The smaller account may reach the on-demand threshold while the larger one remains on a 14-day cycle.'],
      ['Which clock starts when I pass?','Check the trigger in the agreement. For Rapid, the first 24-hour window starts with the first simulated funded trade. Buying or passing the evaluation does not start it.'],
      ['Is a fast payout guarantee a daily withdrawal right?','No. A promise to process an approved payment within a day does not let traders submit a request every day. Payment rails and identity checks can also affect settlement.']
    ],next:['daily','instant','payouts']
  },
  futures:{
    instruments:{
      question:'Can I trade Nasdaq-100 futures with NQ or MNQ?',
      answer:'Topstep lists both contracts, as does Apex on Tradovate. CME specifies $20 per index point for NQ and $2 for MNQ. A quarter-point tick is $5 or $0.50 respectively.',
      example:'A 20-point adverse move on one contract costs $400 for NQ or $40 for MNQ before commissions and slippage. Against $2,000 of remaining loss room, that uses 20% or 2%. Contract caps, trading hours and funded scaling still apply.'
    },
    question:'Which $50K futures account gives me more room to trade?',
    answer:'Topstep and Apex Intraday both start with a $2,000 loss allowance on their $50K evaluations. The difference is when a profitable trade raises the loss floor. That matters if you often give back open gains.',
    method:'Includes all futures plans. Start with the stage and loss method, then check the initial fee, renewal schedule and payout requirements. A listing does not establish U.S. eligibility.',
    example:'A $1,000 open gain that disappears',
    columns:['Evaluation','Initial floor','After the round trip'],
    comparison:[['Topstep $50K','$48,000','$48,000'],['Apex Intraday $50K','$48,000','$49,000']],
    takeaway:'Suppose equity rises from $50,000 to $51,000, then returns to $50,000 on the same day. The intraday trail leaves $1,000 of room. The end-of-day trail still leaves $2,000. This example assumes a new account with no fees or earlier gains.',
    sources:['topstep:drawdown','topstep:maxLoss','apex-trader-funding:drawdown','apex-trader-funding:maxLoss'],
    fields:['drawdown','maxLoss','fee'],
    faq:[
      ['How do I qualify for a funded futures account?','Check the profit target, loss floor and minimum trading days for your evaluation. A futures prop firm can also apply a consistency rule. At Topstep, passing the Trading Combine leads to a simulated Express account after activation. Payout eligibility has separate conditions, and live trading is a later decision.'],
      ['Can I breach an end-of-day limit during the session?','Yes. End of day describes when the floor moves. A firm can still monitor equity against that floor throughout the session. Check whether an open loss counts and what happens on contact.'],
      ['What should a U.S. resident check?','Open the access rules in the firm guide. A simulated evaluation, a payout account and a live brokerage account can have different residency and identity requirements.'],
      ['Should I compare plans by the $50K label?','Start with the loss allowance. A $2,000 limit on a $50,000 evaluation is 4% of the label. A $500 loss uses a quarter of that initial allowance, before any trailing adjustment.']
    ],next:['tier','eod','versus']
  },
  forex:{
    instruments:{
      question:'Can I trade gold (XAU/USD) or EUR/USD?',
      answer:'FundedNext lists both on its CFD symbol page. Check the specific platform and account restrictions. Gold and EUR/USD have different contract units, so comparing pip counts alone can misstate risk.',
      example:'Using FundedNext’s one-lot examples, a $1 move in XAU/USD and a 0.0010 move in EUR/USD each represent $100 before spreads, commission and slippage. Confirm the contract size in your platform. Spreads can change around news and rollover.'
    },
    question:'Which two-step forex challenge has the lower first target?',
    answer:'In these examples, FundedNext Stellar 2-Step asks for 8% in phase one and FTMO 2-Step asks for 10%. Both ask for 5% in the second phase. Check the daily loss calculation and trading restrictions before picking a target.',
    method:'Includes programs classified as forex or CFD. Compare loss limits in the same currency and phase. Country restrictions can exclude a model even when the firm accepts residents for other products.',
    example:'Profit targets per $1,000 of starting balance',
    columns:['Challenge','Phase one','Phase two'],
    comparison:[['FundedNext Stellar 2-Step','$80','$50'],['FTMO 2-Step','$100','$50'],['Blue Guardian 2 Step Standard','$80','$40']],
    takeaway:'These are scaled examples. Each phase starts from its own balance. On a $6,000 Stellar account the targets are $480 and $300. Passing the evaluation does not make those profits withdrawable.',
    sources:['fundednext:target','ftmo:target','blue-guardian:target','fundednext:payout'],
    fields:['target','dailyLoss','maxLoss'],
    faq:[
      ['How do daily and overall drawdown differ?','A daily limit controls a single trading day. An overall limit can end the account even after several smaller losing days. Check the reset time, floating losses and commissions.'],
      ['Is a lower profit target always easier?','A lower target can come with a smaller loss allowance. Divide the target by maximum loss to compare scale, then review minimum days, news rules and overnight exposure separately.'],
      ['Can I trade the same plan from every country?','Check the firm’s current country list for that specific forex or CFD product. Access to a separate futures program does not settle this question.']
    ],next:['instant','consistency','cost']
  },
  instant:{
    question:'Can I skip the challenge and request a payout right away?',
    answer:'Instant funding skips an evaluation. Withdrawals still depend on profit, risk limits and the plan’s payout clock. Stellar Instant and Instant GOAT illustrate two different ways a request can be delayed.',
    method:'Only plans explicitly identified as instant or no evaluation are included. A one-step evaluation still requires a pass. An instant account can be simulated.',
    example:'What does a $100 gain unlock?',
    columns:['Stellar Instant example','Growth','Request timing'],
    comparison:[['$2,000 starting balance','5%','On demand*'],['$10,000 starting balance','1%','14-day cycle*']],
    takeaway:'*At the qualifying end-of-day check, $100 is 5% of $2,000 but only 1% of $10,000. These examples show the growth test only. The reward split and other eligibility terms still apply.',
    sources:['fundednext-instant:payout','fundednext-instant:maxLoss','goat-instant:consistency','goat-instant:payout'],
    fields:['maxLoss','consistency','payout'],
    faq:[
      ['What can block an Instant GOAT reward?','A $150 best day on $600 total profit is 25%. To bring that day down to 15%, total profit needs to reach $1,000, assuming no larger day. The profitable-day and timing requirements also apply.'],
      ['Does Stellar Instant have a loss limit?','The maximum loss allowance is 6% of the opening balance. On a $2,000 example that is $120. The trailing floor can rise with the balance.'],
      ['Is the displayed account balance cash I own?','The balance sets trading parameters. Withdrawals are governed by the reward agreement, including any simulated trading conditions. Check whether the fee is refundable.']
    ],next:['daily','consistency','payouts']
  },
  payouts:{
    question:'Which firms have the most recorded payouts?',
    answer:'The ranking measures cumulative dollar transfers tracked by Payout Junction. Open a brand to see the evidence and a linked account guide. A source-only listing opens its original record.',
    method:'Each listing appears once. A brand may have separate business lines. The plan list includes only programs linked to a record. Bank and card payments fall outside the blockchain snapshot.',
    example:'What a transfer can tell you',
    columns:['Data','Shows','Cannot establish'],
    comparison:[['Total dollars','Tracked volume','Trader profitability'],['Transfer count','Payment events','Unique traders'],['No match','Coverage gap','Zero payments']],
    takeaway:'A wallet can send repeated payments to the same person or pay other expenses. Check the firm’s actual payout conditions before comparing plans.',
    sources:[],fields:['payout','payoutLimits','split'],
    faq:[
      ['Why does a large firm sometimes have no listing?','The provider tracks identifiable blockchain transactions. Other payment channels or unidentified wallets can leave a firm outside its coverage.'],
      ['Can I add totals across a firm’s plans?','No. Multiple plans may link to the same brand total. Count a listing once by its source ID, even when it appears beside several plans.'],
      ['Can I estimate my probability of getting paid?','The source lacks a complete count of buyers and successful traders by plan. Dividing transfers by trader reviews or sales estimates would be misleading.']
    ],next:['daily','copying','versus']
  },
  zero:{
    question:'Does paying $0 at activation save money?',
    answer:'It depends on the number of payments before you pass. Topstep’s $50K no-activation option costs less through three monthly payments. At payment four, the Standard path costs $35 less, including one activation.',
    method:'The scanner includes plans with an explicit $0 activation fee and firms offering a separate $0 purchase option. Each row identifies the applicable path. Unknown fees are excluded.',
    example:'Topstep $50K cost through one activation',
    columns:['Payments','Standard','No activation'],
    comparison:[['1','$198','$95'],['3','$296','$285'],['4','$345','$380']],
    takeaway:'Standard costs $49 per monthly payment plus $149 on activation. The other path costs $95 per payment. These totals assume one successful activation and exclude resets, taxes and optional data.',
    sources:['topstep:fee','topstep:activation','topstep:activationOption','apex-trader-funding:activationOption','my-funded-futures:activation'],
    fields:['activationOption','fee','reset'],
    faq:[
      ['Does a $0 activation fee mean there is no entry fee?','No. My Funded Futures Rapid lists no activation charge, but the evaluation still has a purchase price. Compare the same size and fee period.'],
      ['Can I change to a no-activation option after passing?','Topstep and Apex describe separate purchase paths. Confirm the option at checkout. The standard evaluation can carry its own activation charge and deadline.'],
      ['What if I never pass?','Exclude activation from that scenario. Four monthly payments on Topstep Standard total $196 before activation. Four on the other path total $380. Check renewal and cancellation terms.']
    ],next:['cost','versus','futures']
  },
  copying:{
    question:'Can I copy one trade to multiple funded accounts?',
    answer:'Some firms allow you to copy between your own accounts, with limits on account size, program, platform or stage. Permission to hold several accounts does not by itself authorize trade copying.',
    method:'Each result has a documented copying policy. Read the restrictions beside the plan. The list covers personal accounts and does not grant permission for external signals or managed accounts.',
    example:'Two accounts, one order',
    columns:['Top One Futures','Account pair','Same-size test'],
    comparison:[['Elite ACCESS + Elite ACCESS','$50K + $50K','Passes'],['Elite ACCESS + Elite ACCESS','$50K + $150K','Fails']],
    takeaway:'Top One Futures requires the same program and size. Matching the size alone does not qualify accounts from two different programs. Check ownership and trading restrictions separately.',
    sources:['top-one-futures:copying','apex-trader-funding:copying','topstep:copying','fundednext-instant:copying'],
    fields:['copying','capacity','platforms'],
    faq:[
      ['Does the TopstepX copier work in a Live Funded Account?','The documented copier covers Trading Combine, Express and Challenge accounts. Live Funded accounts are excluded. Recheck permissions when the account changes stage.'],
      ['Can someone else supply my lead trades at Apex?','The cited terms cover manual lead orders that you enter and mirror to accounts you own and control. They exclude following another trader or automated signals.'],
      ['Can I copy between different FundedNext products?','The Stellar Instant policy covered here permits copying between Stellar Instant accounts of the same owner. Do not apply it to a different product without checking that product’s rules.']
    ],next:['futures','instant','versus']
  },
  daily:{
    question:'Can I withdraw every day after passing?',
    answer:'A daily window lets an eligible trader request a payment. My Funded Futures Rapid requires a buffer and a minimum request. Tradeify Select offers a separate Daily choice. The payment reaching a bank is another step.',
    method:'Only named plans with an explicit daily request option are listed. On-demand access and 24-hour processing promises alone do not qualify. Check the funded stage and the version you purchased.',
    example:'The $50K Rapid payout checklist',
    columns:['Test','Required','Measured from'],
    comparison:[['First window','24 hours','First sim trade'],['Profit buffer','$2,100','Realized gains'],['Minimum request','$500','Per request']],
    takeaway:'A trader with $1,800 in realized profit is $300 short of the buffer alone. Reaching the buffer does not by itself establish an amount available for withdrawal. Check the eligible balance before submitting a request.',
    sources:['my-funded-futures:payout','my-funded-futures:payoutLimits','tradeify:payoutLimits','tradeify-fx:payout'],
    fields:['payout','payoutLimits','split'],
    faq:[
      ['Does the Tradeify Daily option let me withdraw every dollar?','No. The $50K Select Daily account has a $2,100 buffer. At $2,500 of profit, a $500 request would leave $2,000 and cut into that buffer. Other caps can restrict the amount further.'],
      ['What is different about Tradeify FX?','Classic offers daily requests up to 3% or a full request on a two-week schedule. The futures Select schedule belongs to a different product.'],
      ['Why is a firm advertising fast payouts missing?','A firm can approve requests within hours while opening its request window only twice a month. This list uses the request frequency.']
    ],next:['payouts','consistency','instant']
  },
  cost:{
    question:'What is the lowest entry price in this scanner?',
    answer:'The lowest listed USD starting price in this comparison is $19. Maven and The5ers apply it to different account sizes. FundedHive lists an access fee with another charge later. Compare the total cost of reaching the same stage.',
    method:'Sorted by the first published USD list or starting quote for each example. The size filter requires a quote for that specific size. An advertised discount, euro price, unknown fee or personal deposit cannot win the USD comparison.',
    example:'What the same $19 buys',
    columns:['Program','Initial price','What it covers'],
    comparison:[['Maven 2-Step','$19','$2K evaluation'],['The5ers High Stakes','$19','$2.5K evaluation'],['FundedHive','$19','Access only']],
    takeaway:'FundedHive lists a subsequent funded fee from $49. Paying both would cost at least $68 before extras. Check what must be paid again if an attempt fails.',
    sources:['maven-trading:fee','the5ers:fee','fundedhive:fee','topstep:reset','topstep:activation','topstep:fee'],
    fields:['fee','activation','reset'],
    faq:[
      ['How much would one extra attempt cost?','At Topstep a $50K Standard monthly payment and one paid reset at $49 each, followed by a $149 activation, cost $247. That assumes no additional renewal and no tax or data fees.'],
      ['How do I compare a monthly price to a one-time price?','Multiply the monthly cost by the expected number of billing cycles. Then add resets, data and activation on each path. A one-time evaluation can expire, making a repurchase necessary.'],
      ['Why does a size filter remove some inexpensive plans?','A starting price for an unspecified size is insufficient. If a plan lists $50K as available but quotes only $10K, we omit it from the $50K price results.']
    ],next:['zero','versus','forex']
  },
  consistency:{
    question:'Where can one strong day avoid delaying a payout?',
    answer:'Look at the stage. Rapid applies a best-day rule during evaluation and removes it for simulated funding. Maven 2-Step lists no consistency score. A minimum trading-day requirement, buffer or daily cap may still apply.',
    method:'Each example has an explicit exemption at a named stage or on the listed plan. The table preserves those limits. A missing policy, or a rule the firm simply does not mention, is excluded.',
    example:'A $900 best day on $1,500 of profit',
    columns:['Rapid stage','Best day','Effect'],
    comparison:[['Evaluation','60%','Above 50%'],['Sim funded','60%','No best-day test']],
    takeaway:'With a $900 best day, $1,800 total profit brings its share down to 50%. That calculation clears only the percentage test if 50% is allowed. The evaluation profit target is separate.',
    sources:['my-funded-futures:consistency','my-funded-futures:payoutLimits','maven-trading:consistency','fxify:consistency','blue-guardian:consistency'],
    fields:['consistency','days','payout'],
    faq:[
      ['Is exceeding a consistency limit always an account failure?','No. A firm can raise the amount needed to pass or delay a withdrawal. A loss-limit breach can have a different outcome. Check the consequence for that stage.'],
      ['Can a firm still cap daily profits?','Yes. FXIFY 2-Phase Pro lists no consistency requirement in evaluation and separately describes a daily profit cap. A fixed cap and a share of total profit are different tests.'],
      ['What if my plan requires profitable days?','Blue Guardian 2 Step Standard still requires three profitable days per funded cycle. Even without a best-day percentage test, one winning session does not satisfy that requirement.']
    ],next:['daily','instant','futures']
  },
  versus:{
    question:'What changes if I choose Topstep instead of Apex?',
    answer:'On the $50K examples, both evaluations have a $3,000 profit target and $2,000 loss allowance. Topstep Standard renews monthly. Apex Intraday charges once per evaluation, and open gains can tighten its loss floor during the session.',
    method:'The main comparison uses one attempt on the named Standard purchase paths, with no discount, reset, tax or optional data. Apex EOD appears separately because its payout rule differs. Check the current offer before paying.',
    example:'Cost to activate after a first-pass evaluation',
    columns:['$50K Standard','Topstep','Apex Intraday'],
    comparison:[['Entry','$49 monthly','$269 once'],['Activation','$149','$79'],['One payment + activation','$198','$348']],
    takeaway:'With one billing period and one activation, Topstep costs $150 less at these prices. A renewal changes that difference. Neither figure estimates how likely you are to pass.',
    sources:['topstep:fee','topstep:activation','apex-trader-funding:fee','apex-trader-funding:activation','topstep:payout','apex-trader-funding:payout','apex-eod:payout','topstep:drawdown','apex-trader-funding:drawdown'],
    fields:['drawdown','payout','payoutLimits'],
    faq:[
      ['How many winning days do I need for a payout?','For the $50K examples, Topstep Express Standard requires five separate days of at least $150 net. Apex Intraday requires five days of at least $200 each, and Apex EOD requires $250 per qualifying day. Balance and other conditions still apply.'],
      ['Which loss floor moves during the day?','Apex Intraday follows new equity highs, including unrealized gains. Topstep’s end-of-day trail updates from closing balances. An existing floor can still be breached intraday.'],
      ['Do these figures include no-activation offers?','No. Those are separate purchase choices. Select a path before buying, and compare the upfront price plus the amount due after passing.']
    ],next:['zero','futures','copying']
  },
}
