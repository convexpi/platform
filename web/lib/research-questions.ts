import type { StudyId } from './studies'

type Inquiry = {
  question: string
  test: string
  caution: string
  signals: string[]
  studies: StudyId[]
}

export const QUESTIONS: Record<string, Inquiry> = {
  momentum: {
    question: 'Is the return coming from stocks or their industries?',
    test: 'Compare stock and industry momentum over the same dates. Then rank stocks within each industry. Decide in advance how much of the spread would need to remain to support a stock-specific explanation.',
    caution: 'The two examples use different publication years. Matching their calendars is the first step. Sector exposure and trading frequency can both change the result.',
    signals: ['momentum', 'indmom', 'residualmomentum'], studies: ['momentum', 'industry'],
  },
  value: {
    question: 'Does the result depend on how you define cheap?',
    test: 'Hold the universe and rebalance date fixed. Rank firms separately on book, earnings and sales relative to price. Compare how often the same firms land in the cheapest group.',
    caution: 'Decide how to treat negative earnings before forming portfolios. Dropping those firms changes both the signal and the sample.',
    signals: ['value', 'ep', 'sp'], studies: ['value'],
  },
  quality: {
    question: 'Which definition of profitability survives a change of denominator?',
    test: 'Compare gross profits scaled by assets with operating profitability scaled by book equity. Use only financial statements available at formation. Repeat within industries.',
    caution: 'A change in industry composition can look like a quality effect. Compare the two legs and the firms excluded by each accounting definition.',
    signals: ['gp', 'profitability', 'accruals'], studies: [],
  },
  'low-volatility': {
    question: 'Does lower risk help after matching market exposure?',
    test: 'Build separate sorts on realized volatility, residual volatility and beta. Compare the unscaled results first, then match market exposure using only past beta estimates.',
    caution: 'Include financing costs and cap leverage in the matched portfolios. A low-beta stock can still have large firm-specific swings.',
    signals: ['realizedvol', 'idiovol3f', 'betafp'], studies: [],
  },
  size: {
    question: 'How much of the size spread comes from hard-to-trade names?',
    test: 'Reconstruct the small-minus-big portfolio, then design a stock-level repeat that excludes the least liquid names. Keep the original breakpoints for a second comparison.',
    caution: 'Excluding firms and recomputing breakpoints changes two things at once. The bundled portfolios support the first reconstruction only.',
    signals: ['size', 'illiquidity', 'zerotrade1m'], studies: ['size'],
  },
  carry: {
    question: 'What changes when payouts include repurchases?',
    test: 'For an equity example, compare dividends with broader payout measures. Separate income from price changes, then investigate periods when the directions disagree.',
    caution: 'Equity payouts are a related income example. They cannot establish whether a currency or futures carry strategy works.',
    signals: ['divyieldst', 'payoutyield', 'netpayoutyield'], studies: [],
  },
  'earnings-revisions': {
    question: 'How much drift remains after the first tradable close?',
    test: 'Separate announcement surprises from changes in analyst estimates. Move entry from the first eligible close to one and five sessions later. Keep the sale date fixed.',
    caution: 'Distinguish after-hours releases and historical forecast vintages. Later revisions to the consensus cannot enter the original signal.',
    signals: ['earningssurprise', 'analystrevision', 'rev6'], studies: [],
  },
  liquidity: {
    question: 'Does the spread survive the cost of entering the position?',
    test: 'Sort on illiquidity, then compare equal and volume-weighted portfolios. Recalculate with a delay, a spread charge and a participation limit. Report the fraction of orders that can be filled.',
    caution: 'A day with no trade has no observed execution price. A backtest that fills at the previous close can overstate achievable returns.',
    signals: ['illiquidity', 'bidaskspread', 'zerotrade1m'], studies: [],
  },
  'factor-zoo': {
    question: 'How often would the best-looking result appear by chance?',
    test: 'Write down the candidate signals and a selection rule. Pick a winner on the early sample and evaluate it once on a common later window. Compare the winner with the median candidate.',
    caution: 'The three examples below illustrate a selection problem. Their historical samples differ and cannot serve as a common holdout. Count every variant tried.',
    signals: ['momentum', 'value', 'size'], studies: ['momentum', 'value', 'size'],
  },
}
