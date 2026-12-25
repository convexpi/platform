import type { Article } from './blog'

type PaperWalkthrough = Article & {
  category: 'Paper walkthrough'
  paper: NonNullable<Article['paper']>
  figure: 'discoveries' | 'reversals' | 'earnings'
}

export const walkthroughs: PaperWalkthrough[] = [
  {
    slug: 'how-many-signals-are-flukes',
    title: 'How many stock signals are flukes?',
    date: '2026-12-24',
    issueDate: '2026-12-24',
    category: 'Paper walkthrough',
    paper: {
      title: 'Most Claimed Statistical Findings in Cross-Sectional Return Predictability Are Likely True',
      authors: 'Andrew Y. Chen',
      publication: 'Journal of Finance: Insights and Perspectives · 30 October 2026',
      url: 'https://doi.org/10.1002/jfi2.70002',
      guide: 'Start with Table 1, panel A. Then compare the two histograms in Figure 2.',
      companion: { href: 'https://github.com/chenandrewy/mostly-true', label: 'Author’s spreadsheet and R code' },
    },
    summary: 'Test 1,000 trading ideas and 200 pass. How many could be lucky? Andrew Chen shows why the answer depends on how often the whole search succeeds.',
    intro: 'Two research teams send you a list of 200 promising stock signals. One team tested 1,000 ideas. The other tested 4,000. You have the same number of winners on both desks. Which team’s results would surprise you more?',
    figure: 'discoveries',
    sections: [
      {
        heading: 'Count the misses too',
        paragraphs: [
          'Suppose a test flags 5% of signals that have no relationship with subsequent returns. If all 1,000 ideas were useless, you would expect about 50 hits by chance. The first team found 200. Even allowing the full 50 in the numerator gives 50 divided by 200, or 25%.',
          'Chen calls this the Easy Bound. Divide the false positive probability under the null hypothesis by the share of signals that pass. The result gives an upper bound on the probability that a randomly selected passing signal is null. With observed frequencies we estimate that bound. Any one search can produce more or fewer lucky hits.',
          'Now try the second team’s success rate of 5%. Here the same calculation gives 100%. A world in which all the ideas are useless could readily produce that many hits. We have learned much less from this list.',
        ],
      },
      {
        heading: 'Why the histogram matters',
        paragraphs: [
          'The first calculation deliberately gives chance a generous allowance. Chen asks how much of that allowance actually fits the evidence. A null model predicts a whole distribution of test statistics, including a crowd near zero. If the observed data contain too few small statistics, the model cannot plausibly account for every signal.',
          'In Figure 2, Chen scales the null distribution to fit inside the observed histogram. In the equal-weighted, unadjusted return example, the estimated upper bound falls to 8.5%. That calculation needs the unremarkable results in the middle. A file that contains only the winners loses the very evidence that tightens the bound.',
        ],
      },
      {
        heading: 'What a true signal buys you',
        paragraphs: [
          'A tiny relationship can be real. It might disappear after trading costs, reflect exposure to an already familiar factor, or weaken after publication. The paper asks whether a relationship exists in the population under study. Estimating what a new investor could earn requires more evidence.',
          'There is also a leap from a systematic search of accounting ratios to the published literature. The argument needs the published set to have a false discovery rate no higher than the search used as a benchmark. Selective reporting or poorly calibrated tests could change the conclusion.',
          'Open the factor zoo guide below. Try to identify the denominator for the signals on our site. We can count the published studies in the library. Can we count every specification their authors tried? That missing count is why the calculator cannot give a verdict on the ConvexPi catalog.',
        ],
      },
    ],
    links: [
      { href: '/research/false-discoveries', label: 'Reproduce all nine bounds in Table 1 and check the rounding' },
      { href: '/research/factor-zoo', label: 'Explore the factor zoo and the multiple-testing problem' },
      { href: '/blog/five-chances-to-get-lucky', label: 'See how much the winning score can improve by chance' },
    ],
  },
  {
    slug: 'reversals-on-two-clocks',
    title: 'Which price moves reverse first?',
    date: '2026-12-24',
    issueDate: '2026-12-17',
    category: 'Paper walkthrough',
    paper: {
      title: 'Asymmetric Reversals',
      authors: 'Federico Baldi-Lanfranchi, Pierre Collin-Dufresne and Kent Daniel',
      publication: 'Working paper · 22 September 2026 draft',
      url: 'https://www.kentdaniel.net/papers/unpublished/BCD_20260922.pdf',
      guide: 'Read the first-day comparison on page 2 and the construction of the two return components on pages 10–11.',
    },
    summary: 'A sharp drop and an equally sharp rise can leave very different traces. The authors separate common news from stock-specific moves and follow each side through time.',
    intro: 'Imagine two companies whose stocks both fell 4% yesterday. One announced disappointing earnings. The other fell while its industry was quiet and it issued no earnings report. A rule that buys yesterday’s losers treats them alike. What evidence would justify doing that?',
    figure: 'reversals',
    sections: [
      {
        heading: 'Separate the move from the news',
        paragraphs: [
          'The authors study U.S. common stocks from 1972 through 2022. They use industries and more than 150 company characteristics to estimate how much of each stock’s move it shares with other stocks. During earnings announcement windows, they assign the entire excess return to the information component.',
          'What remains outside those windows is the residual. It is a useful place to look for temporary price pressure. A residual can also contain private information, an omitted risk exposure or news the model missed. The model cannot tell us which trader placed an order or why.',
          'The two components behave differently on average. The common and announcement component tends to continue in the same direction. Part of the residual tends to reverse. Even within that second group, the sign of the original move matters.',
        ],
      },
      {
        heading: 'How much of the rebound is already over?',
        paragraphs: [
          'After a negative residual shock, the authors estimate that 29% of the eventual reversal happens on the first day. After a positive shock, the first day accounts for just 4%. Those percentages refer to the portion that ultimately reverses. A 4% stock decline alone gives you no way to calculate tomorrow’s rebound.',
          'Suppose a portfolio manager waits until the end of the month to sort stocks. For an early-month decline, much of the rebound may have passed by the time the manager can buy. For an early-month rise, the slower reversal may still show up in the next month’s short position. A single holding period obscures this difference.',
        ],
      },
      {
        heading: 'A test our current portfolio cannot run',
        paragraphs: [
          'The ConvexPi short-term reversal study uses portfolios formed daily from roughly one month of trailing returns and combines the two sides into a spread. That is a useful starting point. It has already combined the positive and negative shocks, and it lacks the firm-level residuals needed to recover the two paths.',
          'For a closer test, record the signal date for each stock, group residuals by sign and match their absolute sizes. Track the two groups separately after one, five and twenty sessions. Set the first executable price before computing returns. Then charge for the extra turnover. Which side loses more when the opening trade is delayed by a day?',
        ],
      },
    ],
    links: [
      { href: '/research/reversal-timing', label: 'Rebuild the timing weights in Appendix C' },
      { href: '/replications/jegadeesh_short_term_reversal', label: 'Check how the daily reversal portfolio is built' },
      { href: '/research/compare?a=jegadeesh_short_term_reversal&b=debondt_thaler_long_term_reversal&start=1990&end=2025', label: 'Compare short and long reversal horizons over 1990–2025' },
    ],
  },
  {
    slug: 'ai-and-the-earnings-clock',
    title: 'Could you have traded on that earnings call?',
    date: '2026-12-24',
    issueDate: '2026-12-10',
    category: 'Paper walkthrough',
    paper: {
      title: 'Assessing the Benefits of Optimized Agentic AI Systems for Asset Pricing',
      authors: 'Ralph S. J. Koijen and Bradford Levy',
      publication: 'Becker Friedman Institute Working Paper 2026-100 · July 2026',
      url: 'https://bfi.uchicago.edu/wp-content/uploads/2026/07/BFI_WP_2026-100.pdf',
      guide: 'See Section 2.3 for the return measure and Table 7 for the four comparisons below.',
      companion: { href: 'https://www.nber.org/papers/w35431', label: 'NBER Working Paper 35431' },
    },
    summary: 'An AI system reads a transcript and explains more of the day’s price move. To understand what that buys us, put the transcript and the return on the same clock.',
    intro: 'At yesterday’s close a share cost $100. The firm released earnings this morning. By the time the call transcript arrived, the stock was already at $106. A model read the transcript and correctly called the day a big winner. What price could you have paid?',
    figure: 'earnings',
    sections: [
      {
        heading: 'A benchmark with a deadline',
        paragraphs: [
          'Koijen and Levy want to measure how much of the market reaction a model can explain from the announcement. Asking a current model about an old call carries a risk. It may have seen a news article that gave away the outcome. Their benchmark collects model outputs as transcripts become available and limits the response time.',
          'The paper’s first evaluation covers October through December 2025. The authors subtract the broad market return from each stock’s close-to-close return, then rank those differences across companies. A high rank means a stock outperformed many of its peers during the announcement window.',
          'In one experiment the system reviews errors on earlier calls and builds a set of instructions for reading later ones. The authors divide the quarter by announcement date. Table 7 compares the baseline with this learned rulebook on 817 observations from the later group.',
        ],
      },
      {
        heading: 'Hold one thing fixed',
        paragraphs: [
          'With the earnings surprise included on both sides, the share of variation in return ranks explained by the regression rises from 14.1% to 17.1%. Turn off the surprise in the chart. Now the corresponding figures are 10.3% and 13.7%. Both comparisons suggest the instructions help in this sample.',
          'There is a tempting shortcut. Compare the smallest number with the largest and credit the entire 6.8 percentage point gap to the rulebook. That comparison changes two things at once. It also gives one regression the difference between earnings and the analyst consensus as a separate input.',
          'These are estimates from part of a single quarter. Table 7 reports uncertainty around each fit. To judge the precision of the improvement itself, we would want a paired comparison on the same announcements and repeated evaluations in later quarters.',
        ],
      },
      {
        heading: 'Move the starting price',
        paragraphs: [
          'Return to the opening example and suppose the stock closes at $105. A reader who saw the transcript at $106 could explain a 5% close-to-close gain and still lose about 0.94% buying then and selling at the close. This example uses invented prices and ignores the market return.',
          'For a trading experiment, record the transcript arrival time, the model response time and the first price available after the response. Freeze the instructions before the next batch of calls. Score the original explanation and the later trade separately. Which one would change if the model took ten extra minutes?',
        ],
      },
    ],
    links: [
      { href: '/research/earnings-clock', label: 'Check all four regressions in Table 7 and move the entry price' },
      { href: '/research/timing', label: 'Trace what happens when the trade date changes' },
      { href: '/research/earnings-revisions', label: 'Explore how prices drift after earnings announcements' },
    ],
  },
]
