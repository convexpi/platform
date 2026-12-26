import { walkthroughs } from './blog-papers'

export const blogUrl = 'https://www.convexpi.ai/blog'
export const feedUrl = blogUrl + '/feed.xml'

export type Article = {
  slug: string
  title: string
  date: string
  issueDate?: string
  category: string
  summary: string
  intro: string
  paper?: {
    title: string
    authors: string
    publication: string
    url: string
    guide: string
    companion?: { href: string; label: string }
  }
  figure?: 'value' | 'attempts' | 'timing' | 'discoveries' | 'reversals' | 'earnings'
  sections: { heading: string; paragraphs: string[] }[]
  links: { href: string; label: string }[]
}

// The first article leads the index. Keep dated findings fixed and add new work at the top.
export const articles: Article[] = [
  ...walkthroughs,
  {
    slug: 'value-without-2020',
    date: '2026-12-24',
    issueDate: '2026-12-03',
    category: 'Replication',
    title: 'Did one bad year sink value?',
    summary: 'In 2020, the gap between cheap and expensive stocks cost the value portfolio 30.5%. Take that year out of the record. How much of the original result comes back?',
    intro: 'Imagine you have 32 years of returns and two colleagues. One remembers value as a reliable source of profit. The other remembers a long stretch of disappointment. Give each colleague a different half of the same spreadsheet and both can make a case.',
    figure: 'value',
    sections: [
      {
        heading: 'Two equal stretches of history',
        paragraphs: [
          'The portfolio buys stocks with high book value relative to their market price and sells stocks with low book value relative to price. We calculate that spread separately among small and large companies, then average the two. A gain means the cheaper stocks beat their expensive peers. Both groups could have fallen.',
          'The replication begins its later sample in 1993 and runs into October 2026. Set aside the publication year and the unfinished final year. Divide the remaining 32 years down the middle. The annualized gross Sharpe ratio falls from 0.434 in 1994–2009 to −0.091 in 2010–2025.',
          'For each period we divide the average daily spread by its daily sample standard deviation and multiply by the square root of 252. A negative ratio here means the average daily spread was negative. The bars show a different quantity, the compounded return for each year.',
        ],
      },
      {
        heading: 'Give the same treatment to a good year',
        paragraphs: [
          'Try omitting 2020 in the chart. Removing those 253 daily observations lifts the second period’s Sharpe to 0.093. That answers one question. A single year can flip the sign. It leaves a second question open. Why does the remaining record still look so much weaker than the first half?',
          'Now put 2020 back and omit 2022, when the spread gained 28.5%. The ratio falls to −0.257. Choosing the most convenient omission after looking at the chart would let us tell either story. A fairer report includes both choices and the original result.',
        ],
      },
      {
        heading: 'What the spread leaves out',
        paragraphs: [
          'These observations come from one historical reconstruction before costs. The two halves cannot tell us whether investors changed how they price book value. Nor can the spread alone tell us whether cheap stocks struggled or expensive stocks surged.',
          'For a follow-up, separate the long and short sides and pick the dates before comparing them. Then repeat the exercise with earnings yield. If both definitions struggle in the same months, what do the stocks on their short sides have in common?',
        ],
      },
    ],
    links: [
      { href: '/replications/fama_french_hml', label: 'Inspect the full value study and download its notebook' },
      { href: '/research/publication?years=10#fama_french_hml', label: 'Compare the ten years on either side of the 1993 paper' },
      { href: '/research/compare?a=fama_french_hml&b=basu_earnings_yield&start=2010&end=2025', label: 'Compare book value and earnings yield over the same 16 years' },
    ],
  },
  {
    slug: 'the-sunday-rebalance',
    date: '2026-12-24',
    issueDate: '2026-11-26',
    category: 'Methods',
    title: 'The month that ended on a Sunday',
    summary: 'Two industry portfolios use the same rankings. On Monday morning, one shorts financial firms and the other shorts chemicals. Follow the dates to find out why.',
    intro: 'April 30, 2000 was a Sunday. The next morning, two versions of an industry momentum strategy held different stocks. Both had the same data. Both bought three winning industries and sold three losing ones. A single choice about the calendar put them a month apart.',
    figure: 'timing',
    sections: [
      {
        heading: 'The missing trading day',
        paragraphs: [
          'Each month, rank twelve industries using the previous eleven months of returns, skipping the month just ending. Label the resulting portfolio with the last calendar day of the month. The April ranking gets a Sunday label even though there is no Sunday row in the daily returns file.',
          'One implementation shifts the portfolio down one monthly row before carrying it onto trading dates. On May 1, its latest available ranking comes from March 31. The other finds the most recent ranking dated strictly before the session. It uses April 30.',
          'Both versions short nondurables and durable goods. The third short changes from financial firms to chemicals. That day the portfolios earn 0.6233% and 1.1033% before costs. A check limited to May 31 would miss the problem entirely. Both earn 0.4067% that day.',
        ],
      },
      {
        heading: 'Write the rule before computing the score',
        paragraphs: [
          'The intended rule here is to trade the new ranking on the next session. That tells us what to hold on May 1 without looking at the returns. Looking at another boundary helps too. On June 1, the monthly shift still uses April while the next-session rule has moved on to May.',
          'Across 6,873 trading days from January 1999 through April 2026, the two methods hold different positions on 5,582 days. Their gross annualized Sharpe ratios are 0.309 and 0.372. Choosing the second method because it earned more would make the historical score part of the design decision.',
          'Try the timing exercise below. Before running it, predict which signal each version should hold on May 30, May 31 and June 1. Keep those three dates as a test the next time you change the code.',
        ],
      },
    ],
    links: [
      { href: '/research/timing', label: 'Trace the two portfolios day by day' },
      { href: '/replications/moskowitz_grinblatt_industry_momentum', label: 'Read the industry momentum replication' },
    ],
  },
  {
    slug: 'five-chances-to-get-lucky',
    date: '2026-12-24',
    issueDate: '2026-11-19',
    category: 'Experiments',
    title: 'Five chances to get lucky',
    summary: 'How much can a score improve when the only skill involved is picking the best of five? A classroom experiment starts with random weights.',
    intro: 'A student tries five strategies, saves the strongest result and brings it to class. Another student brings the first one they tried. Even if the two students used the same starting strategy, their reports can look very different. How much can the act of choosing explain?',
    figure: 'attempts',
    sections: [
      {
        heading: 'Keep the first portfolio fixed',
        paragraphs: [
          'Start with a simulated market of 200 stocks and no deliberately planted signals. Draw a random weight for each stock. Subtract the average weight so the long and short positions balance, then scale the portfolio until the absolute weights add up to one.',
          'Make three copies of that first attempt. In one experiment the next four portfolios use fresh random draws. In another, each starts with the original vector plus a tenth of a fresh draw. In the last, submit four exact copies on paper. All use the same 377 daily holdout returns and the same trading cost rule.',
          'For each experiment, subtract the first Sharpe ratio from the best of the five. Repeat with 200 starting portfolios. The chart reports the average gain in Sharpe units. A score can improve even when the winner still loses money.',
        ],
      },
      {
        heading: 'What the winning row leaves out',
        paragraphs: [
          'With fresh draws, the average increase is 0.934. With small changes it is 0.087. Exact copies add nothing, since they reproduce the same return path. The number of attempts alone tells us very little about how different the choices were.',
          'All 200 sets share a single market history. Repeating the experiment on another market could change the numbers. A single deduction for every set of five would also miss how closely related the portfolios were.',
          'Try reporting the first score alongside the best, then describe what changed between attempts. If the holdout influenced your choice, reserve a fresh period for evaluating the frozen strategy. Before opening it, write down what result would change your mind.',
        ],
      },
    ],
    links: [
      { href: '/research#attempts', label: 'Change the number of attempts and inspect the Python calculation' },
      { href: '/teach', label: 'Run the overfitting exercise in class' },
    ],
  },
]

export function issueLabel(post: Article) {
  const date = post.issueDate ?? post.date
  const label = dateLabel(date)
  return { date, label: post.issueDate ? label + ' issue' : label }
}

function dateLabel(date: string) {
  return new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(date))
}
