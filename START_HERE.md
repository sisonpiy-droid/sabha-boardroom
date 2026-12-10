# Sabha: start here

An AI simulation of six builder personas plus a Contrarian built from real founders' and investors' public work that debate one Indian founder decision and return a scored verdict (GO, GO WITH CONDITIONS, RESHAPE, DON'T DO IT or WAIT). The seats are not real people. Not financial, legal or investment advice.

## Pick a path
| Path | Setup | You get |
| --- | --- | --- |
| Web app | Open https://sabha-boardroom.vercel.app | Live boardroom, streaming debate, PDF |
| Local live room | `npm install && npm run dev`, open localhost:3000 | Same, on your machine; add your own key in Engine Settings for live LLM seats |
| Claude chat | `npm run package`, zip `packages/claude-skill/sabha-boardroom`, upload in Settings > Skills | Council as text. Start a message with `Sabha:` |
| ChatGPT | `npm run package`; new Project, paste `packages/chatgpt/instructions.txt`, upload `packages/chatgpt/knowledge/*` | Council as text |

Quick mode = 4 seats, 2 rounds. Add "Run the full council" for up to 9 seats, 3 rounds. Ask one seat: `Sabha: ask the capital seat ...`

## Ask a good question
Include the business, numbers (monthly revenue, margin, cash, burn in ₹), two or three options, and your deadline.
Example: `Sabha: protein snack brand, ₹40 lakh monthly revenue, 45% margin, ₹1.2 crore cash, ₹15 lakh burn. Spend ₹50 lakh on a celebrity deal, creators and performance ads, or hold the cash? Decide in two weeks.`

## Rules of use
Simulation only; never present a seat's words as the real person's. Do not use a seat or a name to advertise or endorse anything. Do not use a seat to advertise or endorse anything. Free, personal use.
