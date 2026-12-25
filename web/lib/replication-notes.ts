// These descriptions follow the catalog implementations, including their proxies.
type Note = { label: string; method: string; question: string; peer?: string }
export const notes: Record<string, Note> = {
  jegadeesh_titman_momentum: {
    label: 'Stock momentum', peer: 'moskowitz_grinblatt_industry_momentum',
    method: 'Subtract losers from winners within small and large stocks, then average the two spreads. The prior-return sort covers months 12 to 2.',
    question: 'How much momentum would remain if every stock were ranked only against its industry peers?',
  },
  moskowitz_grinblatt_industry_momentum: {
    label: 'Industry momentum', peer: 'jegadeesh_titman_momentum',
    method: 'Rank 12 industries over the trailing year, skipping the last month. Hold the top three against the bottom three from the next trading session.',
    question: 'What happens if a month-end signal is delayed by one rebalance?',
  },
  fama_french_hml: {
    label: 'Book-to-market', peer: 'basu_earnings_yield',
    method: 'Buy high book-to-market portfolios and short low ones. Average the daily spreads for small and large firms.',
    question: 'Does replacing book value with earnings change the sign of the average spread?',
  },
  basu_earnings_yield: {
    label: 'Earnings yield', peer: 'fama_french_hml',
    method: 'Subtract the bottom earnings-to-price quintile from the top quintile each month.',
    question: 'Which firms disappear if the sample requires positive earnings?',
  },
  lakonishok_cashflow_yield: {
    label: 'Cash-flow yield', peer: 'basu_earnings_yield',
    method: 'Hold the highest cash-flow-to-price fifth of the sample against the lowest fifth each month.',
    question: 'Do cash flow and earnings identify cheap firms in the same months?',
  },
  litzenberger_ramaswamy_dividend_yield: {
    label: 'Dividend yield', peer: 'lakonishok_cashflow_yield',
    method: 'Compare the highest and lowest dividend-yield quintiles among dividend payers each month.',
    question: 'How might the result change if the low-yield leg included firms paying no dividend?',
  },
  fama_french_smb: {
    label: 'Size', peer: 'fama_french_hml',
    method: 'Average three small-stock portfolios and subtract three large-stock portfolios across book-to-market groups.',
    question: 'Can these six portfolios distinguish a microcap effect from a broader small-firm effect?',
  },
  novy_marx_profitability: {
    label: 'Operating profitability by size', peer: 'fama_french_op_profitability',
    method: 'Average the high-minus-low operating profitability spreads for two size groups daily. This RMW proxy uses a different accounting measure from the cited gross profits-to-assets study.',
    question: 'What would you need to observe to reconstruct gross profits divided by assets directly?',
  },
  fama_french_op_profitability: {
    label: 'Operating profitability quintiles', peer: 'novy_marx_profitability',
    method: 'Subtract the bottom operating-profitability quintile from the top each month. This single sort has no separate small and large portfolios.',
    question: 'Can we attribute the difference to size alone if the portfolio cutoffs also change?',
  },
  cooper_gulen_schill_investment: {
    label: 'Investment', peer: 'novy_marx_profitability',
    method: 'Buy conservative firms and short aggressive investors within two size groups. Average the daily spreads.',
    question: 'In which years did the investment and profitability spreads move apart?',
  },
  sloan_accruals: {
    label: 'Accruals', peer: 'fama_french_op_profitability',
    method: 'Take the monthly return of the lowest accruals quintile less the highest.',
    question: 'Does low reliance on accruals track high operating profitability?',
  },
  pontiff_woodgate_issuance: {
    label: 'Net share issuance', peer: 'cooper_gulen_schill_investment',
    method: 'Subtract the high net issuance quintile from the low net issuance quintile each month.',
    question: 'How often do issuance and investment point in opposite directions?',
  },
  ang_idiosyncratic_volatility: {
    label: 'Residual volatility', peer: 'frazzini_pedersen_bab',
    method: 'Hold the bottom residual-variance quintile against the top quintile each month.',
    question: 'Is a portfolio with little firm-specific risk also one with little market exposure?',
  },
  frazzini_pedersen_bab: {
    label: 'Betting against beta', peer: 'ang_idiosyncratic_volatility',
    method: 'Scale each beta quintile’s excess return by its own lagged market beta. Subtract the scaled high-beta leg from the scaled low-beta leg.',
    question: 'What happens to the required leverage when a leg’s estimated beta approaches zero?',
  },
  jegadeesh_short_term_reversal: {
    label: 'Short-term reversal', peer: 'debondt_thaler_long_term_reversal',
    method: 'Buy recent losers and short winners using a daily sort on roughly one month of trailing returns. Average across the two size groups.',
    question: 'How much of this fast reversal could survive the cost of trading both legs?',
  },
  debondt_thaler_long_term_reversal: {
    label: 'Long-term reversal', peer: 'jegadeesh_short_term_reversal',
    method: 'Buy losers and short winners ranked on months 60 to 13 before formation, with equal weight on each size group.',
    question: 'Does changing the ranking horizon preserve the same pattern of monthly gains?',
  },
  amihud_illiquidity: {
    label: 'Illiquidity',
    method: 'Average absolute daily returns divided by dollar volume for each stock. Next month, buy the highest fifth and short the lowest.',
    question: 'What if execution costs rise with the very illiquidity used to choose the long leg?',
  },
  asness_moskowitz_pedersen_asset_momentum: {
    label: 'Asset-class momentum',
    method: 'Rank ETFs by their trailing 231-session price change at month-end. Hold the top third against the bottom third the next month.',
    question: 'How much does the result depend on which ETFs had enough history to enter the ranking?',
  },
  bali_cakici_whitelaw_max: {
    label: 'MAX effect',
    method: 'Average each stock’s five highest daily returns in a month. Buy the lowest fifth of those averages and short the highest next month.',
    question: 'Would using just the single best day make the spread more sensitive to outliers?',
  },
  gatev_pairs_trading: {
    label: 'Pairs trading',
    method: 'Select the 20 closest pairs by normalized price paths over 252 sessions. Trade convergence over the following 126 sessions.',
    question: 'Would the trade survive if the spread never closed and both positions had to be unwound?',
  },
  george_hwang_52week_high: {
    label: '52-week high',
    method: 'Divide price by its rolling 252-session high. Next month, buy the fifth nearest the high and short the fifth farthest below it.',
    question: 'Could two stocks with the same trailing return be very different distances from their highs?',
  },
  moskowitz_ooi_pedersen_trend: {
    label: 'Trend',
    method: 'Use the sign of each futures series’ own 12-month return and scale by its recent volatility. Average across available instruments.',
    question: 'When all markets rise together, how does this portfolio differ from buying only the relative winners?',
  },
}

export const stock = 'jegadeesh_titman_momentum'
export const industry = 'moskowitz_grinblatt_industry_momentum'
export const lessons = [
  { name: 'Momentum', guide: 'momentum', a: stock, b: industry,
    title: 'Do stocks and industries move together?',
    prompt: 'Compare the full window with the years since 2020. Does the correlation change? A shared return pattern alone cannot tell you how individual stocks performed within industries.' },
  { name: 'Value', guide: 'value', a: 'fama_french_hml', b: 'basu_earnings_yield',
    title: 'Can two value signals agree and still earn different returns?',
    prompt: 'Start in 2020. Check the sign of each Sharpe alongside the correlation. The signals use different accounting data, cutoffs and size controls.' },
  { name: 'Profitability', guide: 'quality', a: 'novy_marx_profitability', b: 'fama_french_op_profitability',
    title: 'What changes when we sort by size first?',
    prompt: 'Both portfolios use operating profitability. Compare their worst months. Size groups, cutoffs and the frequency of the spread calculation all change together.' },
  { name: 'Risk', guide: 'low-volatility', a: 'ang_idiosyncratic_volatility', b: 'frazzini_pedersen_bab',
    title: 'Do two ways of buying lower risk agree?',
    prompt: 'Look for a month when the portfolios moved in opposite directions. One ranks residual variance. The other rescales market exposure, which may require borrowing.' },
  { name: 'Reversal', guide: null, a: 'jegadeesh_short_term_reversal', b: 'debondt_thaler_long_term_reversal',
    title: 'Does reversal look the same at two horizons?',
    prompt: 'Compare prior-month losers with those ranked over years. Count months with opposite signs, then explain why one label can describe two very different trades.' },
]

export function compareLink(a: string, b = notes[a]?.peer) {
  return `/research/compare?a=${a}&b=${b}`
}
