// From web with Node 22.18+ and Playwright Chromium installed, run
// node scripts/session-cards.mjs after updating the studies or their saved results.
import assert from 'node:assert/strict'
import { chromium } from '@playwright/test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { QRCodeSVG } from 'qrcode.react'
import { notes } from '../lib/replication-notes.ts'
import { scoreYears } from '../lib/replication-sensitivity.ts'
import archive from '../public/research/study-results.json' with { type: 'json' }
import papers from '../lib/replication-papers.json' with { type: 'json' }
import catalog from '../public/research/replications.json' with { type: 'json' }

const ids = Object.keys(papers)
const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const css=`
@page{size:letter;margin:0}*{box-sizing:border-box}body{margin:0;color:#102339;font-family:Arial,sans-serif;font-size:10.5pt;line-height:1.35}
section{height:5.5in;width:8.5in;padding:0.31in 0.43in 0.26in;position:relative}
section:nth-child(odd){border-bottom:1px dashed #899597}section:nth-child(even){break-after:page}
header,footer{display:flex;align-items:center;justify-content:space-between;gap:10px}
header{padding-bottom:9px;border-bottom:2px solid #0e625c;text-transform:uppercase;font-size:9pt;letter-spacing:1.5px;font-weight:700}
header span{color:#0e625c;font-size:8pt}
h1{font:21pt/1.1 Georgia,serif;letter-spacing:-.4px;margin:16px 0 6px}
article{display:grid;grid-template-columns:1fr 158px;gap:22px}
aside{margin-top:10px;text-align:center;font-size:9pt;font-weight:600;color:#0e625c}
svg{display:block;margin:auto}
p{margin:8px 0 8px}
.caption{font-size:9pt;color:#435568}
strong{font-size:9pt;letter-spacing:.6px;color:#0e625c;margin-right:5px;text-transform:uppercase}
.line{height:1.65em;border-bottom:1px solid #9eabb1}
.choices{display:flex;gap:22px;font-weight:500}
.choices span:before{content:"";display:inline-block;border:1px solid #42566e;width:11px;height:11px;vertical-align:-1px;margin-right:6px}
footer{position:absolute;bottom:.25in;left:.43in;right:.43in;border-top:1px solid #af8747;padding-top:8px;font-size:8.5pt}
a{color:#095b55;text-decoration:none}
`
function card(id, index) {
  assert.match(id, /^[a-z0-9_]+$/)
  const s = archive.studies[id]
  const first = s.years[0].year
  const last = s.years.at(-1).year
  const url = 'https://www.convexpi.ai/challenge?study=' + id
  const qr = renderToStaticMarkup(createElement(QRCodeSVG, { value: url, level: 'M', size: 155, marginSize: 4 }))
  const unit = catalog.find(row => row.name === id).frequency
  const { count, score } = scoreYears(s.years, unit === 'daily' ? 252 : 12)
  assert.equal(score.toFixed(3), s.sharpe.toFixed(3), id)
  return `<section><header>ConvexPi &nbsp; / &nbsp; Open-source finance <span>15-minute challenge &nbsp; · &nbsp; ${String(index+1).padStart(2,'0')} / ${ids.length}</span></header>
 <article><div><h1>${escape(papers[id].question)}</h1>
 <div class="caption">${escape(notes[id].label)} &nbsp; · &nbsp; ${escape(papers[id].authors)} &nbsp; · &nbsp; ${s.first} to ${s.last}</div>
 <p>The gross Sharpe ratio compares average return with how much returns vary, before costs. It was <b>${s.sharpe.toFixed(3)}</b> across ${count.toLocaleString('en-US')} ${unit} returns.</p>
 <p><strong>01 &nbsp; Predict</strong> Which omission will change the ratio more in either direction? Pick one before scanning.</p>
 <div class="choices"><span>Omit ${first}</span><span>Omit ${last}</span><span>Unsure</span></div>
 </div><aside><a href="${url}">${qr}Scan to test your guess</a><br><span class="caption">No account needed</span></aside></article>
 <p><strong>02 &nbsp; Compare</strong> Scan and choose. Write down both changes, including the signs.</p>
 <div>Omit ${first} &nbsp; ____________ &nbsp;&nbsp;&nbsp;&nbsp; Omit ${last} &nbsp; ____________ &nbsp;&nbsp;&nbsp;&nbsp; Which surprised you? &nbsp; __________________</div>
 <p style="margin-bottom:0"><strong>03 &nbsp; Discuss</strong> ${escape(notes[id].question)}</p><div class="line"></div><div class="line"></div>
 <p style="margin-top:12px;margin-bottom:1px"><strong>04 &nbsp; Verify</strong> Trade cards. Can a partner reproduce one number? Record any difference below.</p>
 <div class="line"></div>
 <footer><a href="${url}">convexpi.ai/challenge?study=${id}</a><a href="${url}#discussion"><b>Public study discussion →</b></a></footer></section>`
}

const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  await page.setContent('<title>ConvexPi research session cards</title><style>' + css + '</style>' +
    ids.map((id, i) => card(id, i).repeat(2)).join(''))
  const gaps = await page.locator('section').evaluateAll(rows => rows.map(section =>
    section.querySelector('footer').getBoundingClientRect().top -
    section.querySelector('.line:last-of-type').getBoundingClientRect().bottom))
  assert(gaps.every(gap => gap > 12), 'Card text needs more space above the footer')
  await page.pdf({
    path: 'public/research/session-cards.pdf', preferCSSPageSize: true, printBackground: true, tagged: true,
  })
} finally {
  await browser.close()
}
