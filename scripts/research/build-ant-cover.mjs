import sharp from 'sharp'
import fs from 'node:fs'

const {rows}=JSON.parse(fs.readFileSync('src/data/article-prices/ANT.json','utf8'))
const period=rows.filter(([d])=>d<='2026-12-18')
if(period.length!==21||period.at(-1)[0]!=='2026-12-18')throw Error('Incomplete first month')
const y=v=>472-(v-80)*3.2
const path=period.map(([,v],i)=>[70+i*53,y(v)].join(',')).join(' ')
const svg=`<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
<defs><linearGradient id="area" x2="0" y2="1"><stop stop-color="#25d2b1" stop-opacity=".33"/><stop offset="1" stop-color="#25d2b1" stop-opacity="0"/></linearGradient></defs>
<rect width="1200" height="630" fill="#0b223b"/>
<g font-family="Segoe UI, Arial, sans-serif" fill="#fff">
<g font-weight="700">
<text x="65" y="67" font-size="28" fill="#78e2cd">TNI   |   RESEARCH</text>
<text x="1135" y="67" text-anchor="end" font-size="25" fill="#c5dbed">NASDAQ   /   ANT</text>
<text x="62" y="157" font-size="72">Anthropic stock</text>
<text x="1135" y="155" font-size="34" text-anchor="end" fill="#80ead3">$155.07</text>
</g>
${[90,110,130,150].map(v=>'<line x1="70" x2="1130" y1="'+y(v)+'" y2="'+y(v)+'" stroke="#27435e"/>').join('')}
<polygon points="70,490 ${path} 1130,490" fill="url(#area)"/>
<polyline points="${path}" fill="none" stroke="#51debf" stroke-width="7" stroke-linejoin="round"/>
<circle cx="1130" cy="${y(period.at(-1)[1])}" r="10" fill="#6af2d6"/>
<circle cx="70" cy="${y(period[0][1])}" r="9" fill="#6af2d6"/>
<text x="68" y="375" font-size="27" font-weight="600">$97.17</text>
<g font-size="25" fill="#bfd2e3">
<text x="68" y="519">Nov 19, 2026</text>
<text x="1132" y="519" text-anchor="end">Dec 18, 2026</text>
</g>
<path d="M68 544H1132" stroke="#3c5971"/>
<text x="68" y="594" font-size="29" font-weight="600">IPO  $83.00</text>
<text x="594" y="594" text-anchor="middle" font-size="29" font-weight="600">First trade  $111.50</text>
<text x="1132" y="594" text-anchor="end" font-size="29" font-weight="600">First close  $97.17</text>
</g></svg>`
await sharp(Buffer.from(svg)).png({palette:true,quality:95}).toFile('public/images/social/research/ant-stock-tni-og.png')
