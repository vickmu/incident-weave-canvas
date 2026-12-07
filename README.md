# Incident Weave Canvas

I want to build a triaging dashboard.

The dashboard will be a collaboration canvas that we can drop Jira tickets, Checkout Tokens, Pager Duty Alerts, Correlation IDs (traces).

Each one of them should have its own capabilities and demonstrations.

The user will be able to select certain components and reference them in the chat. The chat should be capable of taking voice or text and outputting voice and text.

Collaboration Canvas

Components

Jira ticket

Checkout Token

Correlation

Graphs

Pager Duty alert

Code visualization and generation

Multiple agents

Comparisons

FPTI data

Corr Info

Voice Capabilities

Text to speech

Speech to text

## Locked
- Data: use realistic demo data for every source (Jira, checkout tokens, PagerDuty, correlation IDs/traces, FPTI, graphs) in this first version; the user chose "Realistic demo data" over live Jira + PagerDuty or all real APIs, so real APIs can be swapped in later.
- Screen structure (desktop, drawn as a grey wireframe, structure only, not a look): the attached "Triage canvas" wireframe. Top bar with incident title (e.g. "INC-4821 Checkout failures EU"), collaborator avatars and Share. Left rail palette of draggable components: Jira ticket, Checkout token, Correlation ID, PagerDuty alert, Graph, FPTI data, Code, Comparison. Center infinite canvas with cards and connector lines between related cards. Selecting cards shows a floating "N selected · Reference in chat" pill. Right chat panel with agent chips (Triage, Trace, Code), messages that carry @reference chips for selected cards, agent replies that can include code blocks and an audio playback control, and a composer with mic button and text input "Ask about selected items…".

## Open
- The visual look (no look picked yet), architecture, each card type's specific capabilities and demos, how multiple agents divide work, how comparisons work, collaboration behaviour, empty/loading states, and accessibility.

Build a real working app, not a clickable prototype; the screen file shows layout and content (as a wireframe, structure only) and is never code to copy.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/86260393-da2c-4fbf-8a01-de88fdab1820).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
