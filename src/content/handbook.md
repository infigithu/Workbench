# The Complete Micro-Tool Website Handbook

## The practical end-to-end guide to discovering, building, launching, growing, and monetising single-purpose web utilities

**Purpose:** A practical reference for building small websites that
solve one clearly defined problem. It combines opportunity research,
keyword strategy, architecture, development, technical SEO, launch
operations, traffic growth, monetisation, and portfolio management.

**Important principle:** This handbook distinguishes between documented
platform requirements, generally accepted best practices, and creator
heuristics. Search volumes, traffic targets, word counts, ranking
timelines, domain thresholds, and revenue estimates are not guarantees.
Treat them as hypotheses to test against your own data.

------------------------------------------------------------------------

# How to use this handbook

A micro-tool website is a focused web utility that helps a visitor
complete a specific task: calculate, convert, format, compare, generate,
validate, measure, or transform something. A good tool makes the task
easier than the alternatives and gives the visitor a useful result
quickly.

The business model is not simply "publish a tool and collect ad
revenue." A sustainable project requires several connected parts:

1.  A real problem and a sufficiently identifiable audience.
2.  Search demand or another repeatable way to reach users.
3.  A tool that works reliably and is easier to use than competing
    options.
4.  A technically sound, crawlable website.
5.  Useful supporting information that helps visitors understand and use
    the tool.
6.  A realistic distribution and monetisation strategy.
7.  Ongoing maintenance and measurement.

Work through the modules in sequence for a new project. For an existing
website, use the master checklist near the end to identify gaps.

## Evidence labels used throughout

-   **Platform requirement:** A requirement or policy imposed by a
    service such as Google AdSense or Cloudflare. Always check the
    current official documentation before implementation.
-   **Best practice:** A generally useful recommendation for quality,
    accessibility, maintainability, or discoverability.
-   **Heuristic:** A starting point or rule of thumb. It is not a
    universal threshold or guarantee.
-   **Example:** An illustrative scenario. Replace the values and
    assumptions with evidence from your own project.

------------------------------------------------------------------------

# Module 1 --- Opportunity discovery and idea validation

## 1.1 Understand the micro-tool model

A micro-tool website focuses on one task or a tightly related group of
tasks. Examples include:

-   A percentage, date, or unit calculator.
-   An image dimension or file-size utility.
-   A text formatter, counter, or converter.
-   A simple financial or mathematical calculator.
-   A browser-based validator or generator.
-   A niche utility for a profession, hobby, or recurring workflow.

The strongest opportunities are not necessarily the most technically
impressive. They are often small, frequent frustrations that existing
products solve poorly.

A micro-tool can earn revenue through display advertising, affiliate
recommendations, sponsorships, paid features, API access, or a
combination. However, revenue depends on the quality and size of the
audience, user intent, geography, advertiser demand, and the product's
ability to retain or convert users. Do not assume that traffic
automatically becomes meaningful income.

## 1.2 Look for problems, not just keywords

Start with tasks people already need to complete. Useful sources of
problem ideas include:

-   Questions and repeated complaints in forums and communities.
-   Comments on competing tools and tutorial videos.
-   Reviews of software and browser extensions.
-   Search suggestions and related searches.
-   Repetitive tasks in your own work or studies.
-   Spreadsheet workflows people repeatedly recreate.
-   Manual calculations, conversions, and formatting steps.
-   Professional or hobby communities with specialised terminology.

Record the problem in plain language:

-   Who experiences it?
-   What are they trying to do?
-   How often might they need to do it?
-   What do they currently use?
-   What is slow, confusing, expensive, inaccurate, or missing?
-   What would a successful result look like?

Avoid starting with "I want to build an AI tool" or "I want to make a
calculator." Start with the user task, then decide what kind of tool
would solve it.

## 1.3 Distinguish action intent from information intent

A search query can indicate different needs.

**Action-oriented intent:** The visitor wants to do something now.

Examples: - "resize image to 500px" - "percentage calculator" - "convert
text to lowercase" - "online ruler"

These queries can be promising for tools because the visitor expects an
interactive result.

**Information-oriented intent:** The visitor wants to learn something.

Examples: - "how does compound interest work" - "what is a vector
image" - "why is my image blurry"

An informational page may still support a tool, but the page must
satisfy the actual question. A calculator alone may not be enough.

**Mixed intent:** The visitor wants an explanation and a way to act.
These can be strong opportunities if the page provides both.

Do not classify intent from the wording alone. Search the query and
inspect the actual results. Google may show calculators, videos,
definitions, shopping results, AI Overviews, or other features that
reveal what users are being served.

## 1.4 Audit existing competitors

Search the main query and several variations. Review the pages that
currently appear.

Assess each competitor across these dimensions:

  -----------------------------------------------------------------------
  Dimension                           Questions to investigate
  ----------------------------------- -----------------------------------
  Functionality                       Does the tool solve the task
                                      completely?

  Accuracy                            Are calculations or conversions
                                      correct?

  Usability                           Can a first-time visitor understand
                                      it quickly?

  Mobile experience                   Does it work on a small screen?

  Speed                               Does the page load and respond
                                      promptly?

  Privacy                             Does it explain whether files or
                                      inputs leave the browser?

  Accessibility                       Can it be used with a keyboard and
                                      assistive technology?

  Content                             Are instructions, examples, and
                                      limitations clear?

  Reliability                         Does it have errors, broken
                                      controls, or intrusive ads?

  Differentiation                     Is there a meaningful improvement
                                      you can deliver?
  -----------------------------------------------------------------------

Look for a specific weakness, not a vague statement such as "the design
is old." A better opportunity statement is:

> Existing tools require several steps to complete a common task. I can
> provide the same result in one clear workflow, with mobile-friendly
> controls and an explanation of how the result is calculated.

A competitor flaw is useful only if it matters to users and you can
genuinely fix it.

## 1.5 Validate demand with multiple signals

Use a combination of sources rather than relying on one keyword tool:

-   Google Search autocomplete.
-   People Also Ask and related searches.
-   Google Trends.
-   Keyword tools such as Ahrefs, Semrush, Keyword Planner, or other
    available services.
-   Search results and the pages ranking for the query.
-   Community discussions and repeated questions.
-   Your own Search Console data after launch.

Record the following for each candidate query:

-   Query and close variations.
-   Likely search intent.
-   Estimated search volume, if available.
-   Keyword difficulty or competition estimate, if available.
-   Current result types and dominant competitors.
-   Whether a tool is expected or whether an article is expected.
-   Geographic and language variations.
-   Your proposed advantage.

### Interpreting keyword metrics correctly

Keyword metrics are estimates, not ground truth.

-   A query with fewer than 100 estimated searches per month is not
    automatically worthless. Third-party tools may undercount very
    specific or fragmented searches.
-   A 100--1,000 monthly search range can be a useful research filter,
    but it is not a universal threshold.
-   A keyword difficulty score of zero does not mean a query is easy. A
    navigational brand query can have low reported difficulty and still
    be unrealistic to win.
-   Search autocomplete is not a strict search-volume ranking.
    Suggestions can be affected by location, freshness, trends, and
    predicted query completion.
-   Long-tail queries are not guaranteed to rank quickly. They are
    useful when they represent a distinct need and your page satisfies
    that need.
-   A small query can still be valuable if it has strong action intent,
    low competition, commercial relevance, or a meaningful audience
    beyond the exact phrase.

Do not make a business decision from a single volume number.

## 1.6 Understand SERP features and AI-generated answers

Before building, inspect what Google displays for the target query:

-   AI Overviews.
-   Featured snippets.
-   Calculator or conversion widgets.
-   Image or video results.
-   Shopping results.
-   Local results.
-   People Also Ask.
-   Related searches.

An AI Overview is not an automatic reason to abandon an idea. Ask
whether the visitor still needs to upload a file, enter values, compare
options, generate an output, or interact with a specialised interface.
If the task requires action, a useful tool may still satisfy a need that
a summary cannot.

If the result page already answers the query completely and there is no
meaningful task left for your site, the opportunity may be weaker.

## 1.7 Evaluate the opportunity

Score each idea consistently. A simple 1--5 scale can help compare
candidates, but the total is a prioritisation aid rather than a
prediction.

  -----------------------------------------------------------------------
  Factor                  1                       5
  ----------------------- ----------------------- -----------------------
  Problem clarity         Vague need              Clear, recurring task

  Action intent           Mostly passive reading  Visitor wants an
                                                  immediate result

  Competitive gap         Strong existing         Clear, meaningful
                          solutions               weakness

  Build feasibility       Complex or costly       Small, testable
                                                  implementation

  Differentiation         No credible improvement Specific user benefit

  Monetisation fit        Little commercial       Plausible audience or
                          relevance               revenue path

  Maintenance burden      High ongoing complexity Stable, manageable
                                                  requirements
  -----------------------------------------------------------------------

Write a one-sentence opportunity statement before coding:

> For \[audience\], this tool helps them \[complete task\] by \[specific
> advantage\], unlike \[current alternative or limitation\].

If you cannot describe the user, task, and advantage clearly, continue
researching.

## 1.8 Research worksheet

For each candidate, capture:

``` text
Tool idea:
Target audience:
Problem being solved:
Primary query:
Secondary queries:
Search intent:
Current SERP features:
Main competitors:
Competitor weaknesses:
Proposed improvement:
Required inputs:
Expected output:
Privacy or security concerns:
Technical complexity:
Maintenance risks:
Possible monetisation:
Evidence supporting demand:
Reasons to reject the idea:
Decision: Build / Research more / Reject
```

### Module 1 decision gate

Proceed only when you can identify a real user task, a plausible way to
reach the audience, and a specific reason your tool should exist.

------------------------------------------------------------------------

# Module 2 --- Keyword strategy and site architecture

## 2.1 Build a keyword map

Group keywords by the task and intent they represent.

-   **Primary keyword:** The clearest query describing the main tool.
-   **Secondary keywords:** Close variants and related ways of
    describing the same task.
-   **Long-tail keywords:** More specific queries that may reveal a
    distinct use case.
-   **Question keywords:** Queries about how the tool works, how to
    interpret results, or how to solve a related problem.
-   **Alternative-language keywords:** Natural expressions used by
    people in other languages or regions.

A keyword list is not a page plan. Several phrases may belong on one
page if they express the same intent. Conversely, two phrases that look
similar may require separate pages if users expect different tools or
outputs.

## 2.2 Research keywords

Useful discovery methods include:

1.  Enter the seed query into Google and inspect autocomplete.
2.  Review People Also Ask, related searches, and relevant SERP
    features.
3.  Check keyword estimates in one or more research tools.
4.  Compare the actual pages ranking for each variation.
5.  Review Google Trends for seasonality and regional interest.
6.  Look for wording used by real users in communities and product
    reviews.
7.  Repeat the process in target countries and languages where
    appropriate.

Third-party traffic and keyword tools provide estimates. Treat them as
directional signals, especially for small queries and new websites.

## 2.3 Cluster by search intent

Create a cluster when multiple queries can be satisfied by one useful
page.

For example, "percentage calculator," "calculate percentage," and
"percentage finder" may express the same task. A single well-designed
page may satisfy all three.

A separate page is justified when the task, inputs, output, or user
expectation is materially different. Do not create dozens of nearly
identical pages that only swap a keyword. That can produce thin,
repetitive content and confusing navigation.

## 2.4 Map keywords to URLs

Create a simple page map before development:

  -----------------------------------------------------------------------
  Page                    Purpose                 Target intent
  ----------------------- ----------------------- -----------------------
  Homepage                Explain the project or  Brand and broad
                          tool collection         discovery

  Main tool page          Complete the core task  Primary action query

  Distinct tool pages     Handle genuinely        Separate action queries
                          different tasks         

  Guide or help page      Explain a process or    Informational queries
                          concept                 

  About                   Explain who operates    Trust and context
                          the site and its        
                          purpose                 

  Contact                 Provide a way to reach  Support
                          the operator            

  Privacy policy          Explain data handling   Legal transparency
                          and privacy practices   

  Terms                   Set relevant use        Legal transparency
                          conditions              
  -----------------------------------------------------------------------

Not every micro-tool needs every page type. A single-purpose site can be
small. Add pages because they help users, meet a legal or platform
obligation, or serve a genuinely distinct search intent---not merely to
increase URL count.

## 2.5 Design the page hierarchy

Keep navigation understandable. A visitor should be able to identify the
tool, understand the main action, and find supporting information
without hunting.

Example:

``` text
/
├── tool/
│   ├── primary-tool/
│   └── genuinely-distinct-tool/
├── guides/
│   └── how-to-use-the-tool/
├── about/
├── contact/
├── privacy-policy/
└── terms/
```

Use short, descriptive URLs. Prefer readable slugs that match the page's
subject. For international pages, translate slugs naturally rather than
mechanically translating every word.

## 2.6 Above the fold and below the fold

**Above the fold** refers to the content visible before the visitor
scrolls. For a micro-tool, prioritise:

-   A clear title describing the task.
-   The primary input or upload control.
-   The main action.
-   A short instruction if needed.
-   A visible result area or a clear indication of where the result will
    appear.

**Below the fold** can include:

-   How to use the tool.
-   Examples.
-   Explanation of the calculation or conversion.
-   Supported formats and limitations.
-   Privacy and processing information.
-   Troubleshooting.
-   Related tools or guides.

Do not bury the tool beneath a long article. Supporting text should
improve understanding without obstructing the primary task.

There is no universal Google-required word count or fixed ratio of tool
to text. Write enough to explain the task accurately and help visitors
use the tool.

## 2.7 International site architecture

Common approaches include:

-   **Subfolders:** `example.com/es/` or `example.com/de/`
-   **Country-code domains:** A separate country-specific domain.
-   **Subdomains:** `es.example.com`

Subfolders are often operationally simpler for a small project because
the site can share one domain and deployment setup. Separate
country-code domains may make sense for a substantial local operation,
but they introduce additional management and authority-building work. No
structure automatically guarantees better rankings.

For multilingual pages:

-   Translate the interface and supporting content naturally.
-   Use native search terminology, not only literal translations.
-   Keep each language page useful and accurate.
-   Implement `hreflang` correctly when you have equivalent language or
    regional alternatives.
-   Include reciprocal alternate references and a self-reference where
    appropriate.
-   Use valid language/region codes.
-   Make canonical URLs point to the correct preferred version.
-   Do not create low-quality machine-translated pages simply to
    multiply URLs.

------------------------------------------------------------------------

# Module 3 --- Domain registration, hosting, and technology stack

## 3.1 Validate before spending heavily

Build a small working prototype before investing in branding, premium
hosting, or multiple domains.

A practical sequence:

1.  Validate the problem and search intent.
2.  Build a local prototype.
3.  Test the tool with real inputs and users.
4.  Choose a domain when the idea is credible.
5.  Deploy to a production environment.
6.  Add analytics and search measurement where appropriate.

A free preview deployment can help with testing, but check how preview
URLs are exposed to search engines and make sure they are not treated as
production pages.

## 3.2 Choose and register a domain

Choose a domain that is:

-   Easy to spell and remember.
-   Relevant without being awkwardly keyword-stuffed.
-   Broad enough to accommodate sensible future improvements.
-   Free of trademark conflicts.
-   Available at a renewal price you can afford.

Compare both the first-year promotion and the renewal price. A very low
introductory price may be followed by a much higher renewal cost. Check
transfer fees, privacy protection, DNS management, and the registrar's
support.

WHOIS privacy can reduce public exposure of eligible registrant details,
but availability and exceptions vary by registrar, registry, and domain
type.

### Domain renewal management

Do not automatically turn off auto-renewal for every domain. For a
valuable production domain, auto-renewal can prevent accidental loss.
For experimental domains, reminders may be sufficient if you
deliberately decide not to renew.

Maintain a domain register:

``` text
Domain:
Registrar:
Registration date:
Renewal date:
Renewal price:
Auto-renew status:
Payment method status:
DNS provider:
Production project:
Decision: Keep / Review / Retire
```

Review the portfolio before renewal dates. Never let a valuable domain
expire because a reminder was missed.

## 3.3 Hosting options: Cloudflare Pages and Workers

Cloudflare offers several ways to deploy web projects. The right choice
depends on the app's rendering and server-side requirements.

**Cloudflare Pages** is commonly used for static sites and also supports
server-side functionality through Pages Functions. It is not accurate to
describe Pages as static-only.

**Cloudflare Workers** is a serverless runtime for request-handling
logic, APIs, and applications that need edge execution. A site may use a
static frontend with a Worker or Pages Function for selected dynamic
operations.

Important considerations:

-   Free-plan quotas, CPU limits, request limits, and fair-use terms can
    change.
-   Pages and Workers limits are not interchangeable.
-   Do not assume bandwidth or requests are unlimited.
-   Check current Cloudflare plan documentation before estimating costs.
-   Choose the simplest architecture that satisfies the tool's
    requirements.

A browser-only calculator may not need a server at all. A tool that
stores accounts, processes private uploads, or calls protected APIs may
need server-side components.

## 3.4 Choose a practical framework

### Astro

Astro is a strong option for content-led websites and utility pages that
can deliver most of their interface as static HTML. It supports
component frameworks and server-side features where needed.

Potential advantages:

-   Fast static output by default.
-   Low client-side JavaScript when interactive components are isolated.
-   Content-focused routing and layouts.
-   Integrations for sitemap generation and deployment.

Astro does not guarantee excellent Core Web Vitals. Poor images, large
scripts, layout shifts, slow third-party services, and inefficient
interactions can still make an Astro site slow.

### React and Next.js

React and Next.js are valid options, particularly when the tool requires
a rich application interface or an existing React ecosystem. They are
not inherently bad for SEO. Google can render JavaScript, but relying on
client-side rendering can add complexity and delay content availability.
Choose based on the product, team familiarity, and rendering
requirements.

### Vanilla HTML, CSS, and JavaScript

For a small tool, plain web technologies may be the simplest and
lightest option. Avoid introducing a framework unless it solves a real
maintenance or development problem.

## 3.5 CSS and UI tooling

Tailwind CSS can speed up interface development, but use the version and
installation method supported by your project. Tailwind v4 has different
setup conventions from older versions. Follow the current official
documentation rather than copying an old configuration file from a
tutorial.

A good UI system should define:

-   Typography and type scale.
-   Spacing scale.
-   Colour tokens.
-   Surface and border styles.
-   Focus and hover states.
-   Responsive breakpoints.
-   Form and button behaviour.
-   Error, loading, empty, and success states.

Keep the design consistent and restrained. The interface should make the
task obvious, not compete with it.

## 3.6 Local development environment

A common workflow uses:

-   A currently supported Node.js LTS release.
-   npm or another package manager supported by the project.
-   Git for version control.
-   A code editor.
-   A browser with developer tools.
-   An AI coding assistant, if useful.

Framework requirements change. Before starting a project, check the
current official documentation for the framework's supported Node.js
versions. Do not rely on old version numbers copied from an earlier
tutorial.

Typical project commands may look like:

``` bash
# Install dependencies
npm install

# Start the local development server
npm run dev

# Run the production build
npm run build

# Preview the production build locally, if the project defines this script
npm run preview
```

These are common scripts, not universal commands. Inspect `package.json`
to confirm which scripts actually exist.

## 3.7 Git and deployment workflow

Use version control from the beginning:

``` bash
git init
git add .
git commit -m "Initial project"
```

Connect the repository to your hosting provider and configure the
correct build command and output directory.

For an Astro static project, a typical build command is:

``` bash
npm run build
```

The output directory is commonly `dist`, unless the project has changed
it.

Do not assume `npm run deploy` exists. It is not a default Astro
command. Use the deployment command documented for your provider, define
a script deliberately, or connect the Git repository for automatic
deployments.

## 3.8 AI coding agents and external tools

AI coding assistants can accelerate scaffolding, debugging, and
repetitive work. They do not replace testing or technical review.

When using an agent:

-   State the exact task and constraints.
-   Ask it to inspect the existing project before changing files.
-   Require it to preserve working functionality.
-   Ask for a concise list of files changed.
-   Run the build and tests after modifications.
-   Review security-sensitive code manually.
-   Do not paste secrets, API keys, or private user data into prompts.

If you connect an MCP server or another external tool, follow that
tool's current setup instructions. A command such as `mcp add` is not
sufficient by itself unless the executable, transport, arguments, and
environment are correctly configured.

### Module 3 decision gate

Choose a stack that meets the tool's real requirements with the least
unnecessary complexity. Record hosting limits, renewal costs, and
deployment steps before launch.

------------------------------------------------------------------------

# Module 4 --- Development workflows and interactive tool construction

## 4.1 Define the tool before building the interface

Write a short functional specification.

``` text
Tool name:
User:
Problem:
Inputs:
Validation rules:
Main action:
Output:
Edge cases:
Error states:
Privacy requirements:
Mobile behaviour:
Accessibility requirements:
Performance requirements:
```

Define what happens for empty input, invalid input, unusually large
values, unsupported formats, network failure, and repeated actions.

A calculator should be tested with known examples. A file tool should be
tested with different sizes, formats, and malformed files. A generator
should be tested with empty, long, and unusual text.

## 4.2 Use a structured development prompt

A useful prompt for a coding agent should describe the product and
constraints rather than merely asking for a beautiful website.

Example:

``` text
Build a production-quality, responsive web tool.

Purpose:
[Describe the exact task the tool solves.]

Users:
[Describe the intended audience.]

Core workflow:
1. [First user action]
2. [Second user action]
3. [Expected result]

Functional requirements:
- [Required behaviour]
- [Validation and edge cases]
- [Copy, download, reset, or export behaviour]

Design requirements:
- Clear hierarchy and minimal visual clutter.
- Make the primary action obvious.
- Responsive layout for mobile, tablet, and desktop.
- Accessible labels, keyboard operation, and visible focus states.
- Clear loading, error, empty, and success states.

Technical requirements:
- Use the existing project stack.
- Avoid unnecessary dependencies.
- Keep the tool functional without a server when feasible.
- Do not send user data to third parties unless explicitly required.
- Handle errors gracefully.
- Do not add fake controls or placeholder functionality.

Before finishing:
- Run the production build.
- Test the main workflow and edge cases.
- Check mobile layout and keyboard access.
- Report files changed, commands run, and any remaining limitations.
```

Give the agent one clear task at a time. Large prompts can be useful for
a complete initial build, but iterative changes should be scoped so that
regressions are easier to identify.

## 4.3 Separate visual polish from functional correctness

A visually convincing tool can still be broken. Test the actual logic
independently of the interface.

For a calculator:

-   Compare outputs against manually verified examples.
-   Test rounding and decimal precision.
-   Test zero, negative, and boundary values where relevant.
-   Explain units and assumptions.
-   Avoid silently accepting invalid inputs.

For a file utility:

-   Test supported and unsupported formats.
-   Test large files and corrupted files.
-   Show progress for long operations.
-   Make file handling and privacy clear.
-   Revoke temporary object URLs when they are no longer needed.
-   Avoid uploading files to a server unless the workflow requires it
    and the user is informed.

For a generator or formatter:

-   Test Unicode and non-English text.
-   Test whitespace and line breaks.
-   Test long inputs.
-   Preserve content when users copy or download.
-   Make reset and undo behaviour understandable.

## 4.4 Calibration tools and physical measurements

Some browser tools estimate physical dimensions or screen measurements.
Be careful with claims of automatic screen calibration.

Browser APIs cannot reliably determine a monitor's true physical pixel
density in every situation. Device pixel ratio, browser zoom,
operating-system scaling, display settings, and external monitors can
affect estimates.

For a physical ruler tool, provide a manual calibration method. For
example:

1.  Ask the visitor to place a known-size card or object against the
    screen.
2.  Let them adjust a calibration slider until the displayed reference
    matches the physical object.
3.  Store the calibration only if the visitor chooses to.
4.  Explain that calibration may need to be repeated after changing
    display or zoom settings.

An automatic estimate can be offered as a starting point, but label it
as an estimate rather than a guaranteed physical measurement.

## 4.5 Mobile-first testing

Do not assume every utility gets the same share of mobile traffic. Check
the likely audience and later confirm actual device data in analytics or
Search Console where available.

Test at realistic viewport sizes:

-   Small phone.
-   Large phone.
-   Tablet.
-   Laptop.
-   Wide desktop.

Check:

-   No unintended horizontal scrolling.
-   Inputs and buttons are easy to operate.
-   The keyboard does not hide important controls.
-   Results remain readable.
-   Upload and download actions work.
-   Dialogs and menus fit on screen.
-   Focus order is logical.
-   Touch targets are comfortably sized.

A 44--48 CSS pixel target is a useful usability recommendation for many
touch controls. WCAG 2.2 includes a 24-by-24 CSS pixel minimum
target-size criterion with exceptions; do not misrepresent 48 pixels as
the universal legal minimum.

## 4.6 Accessibility and interaction states

At minimum:

-   Use semantic HTML.
-   Associate form labels with controls.
-   Provide keyboard access.
-   Show visible focus indicators.
-   Use sufficient colour contrast.
-   Do not communicate errors by colour alone.
-   Give buttons meaningful accessible names.
-   Announce important dynamic results to assistive technology where
    appropriate.
-   Respect reduced-motion preferences.
-   Avoid trapping keyboard focus in dialogs.
-   Make error messages specific and actionable.

Test the interface without a mouse. A tool that cannot be operated by
keyboard excludes users and is harder to use in many real situations.

## 4.7 Branding and visual assets

Create a simple identity that supports recognition without distracting
from the task.

Possible assets:

-   Wordmark or compact logo.
-   Favicon.
-   Social sharing image.
-   Consistent typography and colour palette.
-   Small set of reusable interface icons.

Use SVG where appropriate for scalable interface graphics. SVG does not
automatically invert in dark mode. Use `currentColor`, explicit theme
classes, or carefully selected filters when you need theme-aware
artwork.

Branding helps users recognise the site, but a logo or polished visual
identity does not guarantee search rankings or AdSense approval. The
actual tool, content, policies, and user experience matter.

## 4.8 Create useful system pages

A small site should still handle common navigation states.

-   **404 page:** Explain that the page was not found and provide a
    route back to the tool or homepage.
-   **About:** State the site's purpose and who operates it, where
    appropriate.
-   **Contact:** Provide a working contact method.
-   **Privacy policy:** Explain actual data collection, cookies,
    analytics, advertising, and third-party services.
-   **Terms:** Include relevant limitations and use conditions where
    appropriate.

Do not copy a generic privacy policy that claims the site collects data
it does not collect---or omits data it actually processes.

### Module 4 decision gate

Do not launch because the homepage looks finished. Launch only after the
tool's main workflow, edge cases, mobile behaviour, accessibility
basics, and error states have been tested.

------------------------------------------------------------------------

# Module 5 --- On-page SEO and content engineering

## 5.1 Write content that helps the visitor

Supporting content should answer practical questions:

-   What does the tool do?
-   Who is it for?
-   How do I use it?
-   What inputs are accepted?
-   How is the result calculated or generated?
-   What assumptions or limitations apply?
-   Is the processing performed locally or on a server?
-   What should I do if the result looks wrong?

Do not add filler simply to reach a word count. There is no universal
Google minimum of 600, 1,000, or 1,200 words. A simple tool may need
only concise instructions; a complex tool may need a detailed
explanation.

## 5.2 Research before writing

Review:

-   The questions people ask about the task.
-   The language used by competing pages.
-   Common mistakes and misunderstandings.
-   Relevant technical documentation.
-   The tool's own limitations and edge cases.

Do not copy competitor content. Use research to identify what users
need, then explain it in your own accurate and useful way.

## 5.3 Use a clear heading structure

A sensible structure may look like:

``` text
H1: Main tool name
  H2: How to use the tool
  H2: How the result is calculated
  H2: Examples
  H2: Frequently asked questions
```

Using one clear H1 is a common best practice, but do not present it as
an absolute Google ranking rule. Use headings to organise the content
semantically. Avoid choosing heading levels only to make text look
larger or smaller.

Include keywords naturally where they describe the page. Do not force
the same phrase into every heading.

## 5.4 Write title tags and meta descriptions

Each important page should have a unique, descriptive title and a useful
meta description.

A title can combine the task and a meaningful differentiator:

``` html
<title>Percentage Calculator — Calculate Percentages Online</title>
```

A meta description should explain the benefit and relevant capabilities:

``` html
<meta
  name="description"
  content="Calculate percentages, percentage changes, and differences with clear steps and instant results."
/>
```

Character counts are rough editorial guides, not fixed Google limits.
Search snippets are often truncated based on pixel width, and Google may
generate a different title link or snippet from page content. Write
naturally and accurately rather than trying to hit an exact character
count.

## 5.5 Open Graph and social previews

Add Open Graph metadata for useful link previews:

``` html
<meta property="og:title" content="Percentage Calculator" />
<meta
  property="og:description"
  content="Calculate percentages and percentage changes with clear results."
/>
<meta property="og:type" content="website" />
<meta property="og:url" content="https://example.com/percentage-calculator/" />
<meta property="og:image" content="https://example.com/og-image.png" />
```

Use an image that remains legible at the preview size. Confirm the URL
is absolute and points to a publicly accessible asset.

## 5.6 Structured data and FAQ content

Structured data helps search engines understand supported information
types. It does not guarantee a rich result or a ranking boost.

Google has restricted FAQ rich results primarily to well-known,
authoritative government and health websites. Most ordinary micro-tool
sites should not expect FAQ accordion results.

If you add structured data:

-   Use a schema type that genuinely describes the page.
-   Ensure the marked-up information is visible to visitors where
    required.
-   Keep values accurate and current.
-   Validate supported Google rich-result types with Google's Rich
    Results Test.
-   Use the Schema.org Validator for broader schema syntax checks.
-   Do not add FAQ schema solely to try to appear in AI Overviews.

Do not invent reviews, ratings, prices, or other structured data.

## 5.7 Internal linking

Link to related pages when the link helps the visitor continue a task or
understand a related topic.

Good internal links:

-   Connect a guide to the tool it explains.
-   Connect genuinely related tools.
-   Help visitors move between steps in a workflow.
-   Use descriptive anchor text.

There is no mandatory 30--45 day waiting period before adding internal
links. Relevant links can be included naturally when a page launches.
Avoid sitewide link rings or irrelevant cross-linking merely to
manipulate rankings.

## 5.8 Image and asset optimisation

-   Use appropriate image dimensions.
-   Compress raster images.
-   Prefer modern formats such as WebP or AVIF where suitable.
-   Use SVG for suitable vector artwork.
-   Provide meaningful alternative text for informative images.
-   Use empty alt text for purely decorative images.
-   Reserve image dimensions to reduce layout shifts.
-   Lazy-load below-the-fold images when appropriate.
-   Do not lazy-load the main above-the-fold image if doing so delays
    the likely Largest Contentful Paint element.

## 5.9 Canonical URLs

A canonical link indicates the preferred URL for a page:

``` html
<link rel="canonical" href="https://example.com/percentage-calculator/" />
```

Use the actual production URL. Configure the site's canonical origin
correctly and ensure canonical URLs are consistent with internal links
and sitemap entries.

Do not canonicalise distinct pages to one URL merely because they share
a layout. Canonical tags are not a substitute for a coherent site
architecture.

------------------------------------------------------------------------

# Module 6 --- Technical SEO, domain routing, and edge configuration

## 6.1 Connect a custom domain

A typical deployment sequence is:

1.  Add the domain to the hosting project.
2.  Follow the provider's current custom-domain instructions.
3.  Configure the required nameservers or DNS records.
4.  Confirm that the domain is active and resolves correctly.
5.  Wait for certificate provisioning.
6.  Test both the apex and `www` hostnames.
7.  Select one preferred hostname and redirect the other.

Cloudflare's dashboard and automatic DNS setup can change. Follow the
current instructions for the specific Pages or Workers project instead
of assuming that every deployment requires identical records.

## 6.2 Choose one canonical hostname

Choose either:

-   `https://example.com`, or
-   `https://www.example.com`

Redirect the alternate hostname to the preferred one. The redirect
should preserve the requested path and query string.

For example:

``` text
http://www.example.com/tool?value=10
        ↓
https://example.com/tool?value=10
```

Cloudflare Redirect Rules can be used for this. Dashboard fields and
expression syntax may change, so verify the current rule configuration
and test it with:

-   Homepage.
-   Nested path.
-   Query string.
-   HTTP request.
-   HTTPS request.
-   Both hostnames.

Do not assume a redirect that only points to the homepage is sufficient.
Do not hardcode a dummy DNS record or expression without confirming that
it matches the current Cloudflare setup.

## 6.3 SSL and HTTPS

Use HTTPS for the production site.

If Cloudflare is proxying traffic to an origin server, choose an SSL/TLS
mode appropriate to the origin certificate. Full (strict) requires a
valid certificate at the origin. Cloudflare Pages-managed deployments
have their own certificate provisioning flow.

Useful settings may include:

-   Always Use HTTPS.
-   Correct certificate coverage for the hostname.
-   Appropriate redirect behaviour.
-   HSTS only after confirming HTTPS works consistently across the
    domain and subdomains.

Automatic HTTPS Rewrites are optional and should be used only when they
solve a specific mixed-content issue. They are not a substitute for
fixing hardcoded insecure URLs in the site.

## 6.4 Prevent preview and staging URLs from being indexed

Preview deployments are for testing, not for competing with the
production website.

Cloudflare Pages preview deployments commonly include an
`X-Robots-Tag: noindex` response header by default, but verify the
actual response for each relevant hostname. Do not assume that every
`pages.dev`, production project hostname, branch deployment, or
`workers.dev` URL behaves identically.

A response header can be used to tell crawlers not to index a staging
host:

``` text
X-Robots-Tag: noindex
```

Important:

-   Apply noindex to staging or preview hosts without accidentally
    applying it to production.
-   Test the actual response headers.
-   A `robots.txt` disallow rule alone is not a reliable way to remove a
    URL from the index because crawlers may need to fetch the page to
    see a noindex directive.
-   Do not rely on a global `_headers` rule unless you have confirmed
    its scope and deployment behaviour.
-   Check version and preview URLs separately where your platform
    exposes them.

## 6.5 Sitemap configuration

For an Astro project, the sitemap integration can generate a sitemap
during the build. Configure the production site origin in the Astro
configuration and follow the current integration documentation.

Example configuration pattern:

``` js
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

export default defineConfig({
  site: "https://example.com",
  integrations: [sitemap()],
});
```

The generated sitemap filename can depend on the integration and
configuration. Verify the actual build output rather than assuming a
path.

A basic `robots.txt` can identify the sitemap:

``` text
User-agent: *
Allow: /

Sitemap: https://example.com/sitemap-index.xml
```

Use the real generated sitemap URL. Do not block CSS, JavaScript, or
resources that search engines need to render important page content.

Only include canonical, indexable URLs that you want search engines to
discover. Exclude staging URLs, redirects, error pages, and
non-canonical duplicates.

## 6.6 Email routing

Cloudflare Email Routing can receive mail at a custom domain and forward
it to an existing inbox. It is not a general outbound SMTP service.

For example:

``` text
hello@example.com → your existing inbox
```

Follow the current dashboard instructions for the required DNS records.
Do not assume Email Routing automatically provides outgoing email or
that a generic SPF record is sufficient for every mail configuration.

If the site needs to send transactional email, use an appropriate
email-sending provider and configure its SPF, DKIM, and DMARC
requirements separately.

## 6.7 Verify technical basics

Before launch, confirm:

-   Production URLs resolve over HTTPS.
-   One hostname is canonical.
-   Redirects preserve paths and query strings.
-   No accidental production noindex header exists.
-   Preview URLs are not intended to be indexed.
-   Sitemap contains the correct URLs.
-   `robots.txt` points to the correct sitemap.
-   Canonical tags match production URLs.
-   Internal links do not point to preview domains.
-   404 responses behave correctly.
-   Important pages render without requiring unavailable third-party
    scripts.

------------------------------------------------------------------------

# Module 7 --- Launch, Search Console, and indexing operations

## 7.1 Pre-launch verification

Run a final pass through the site:

### Functionality

-   Main tool works with normal inputs.
-   Invalid and boundary inputs are handled.
-   Copy, download, reset, and export actions work.
-   No visible control is fake or unfinished.

### Design and accessibility

-   Mobile layout is usable.
-   No unintended horizontal scrolling.
-   Text and controls are readable.
-   Keyboard navigation works.
-   Focus states are visible.
-   Errors are understandable.

### Technical

-   HTTPS works.
-   Canonical URLs are correct.
-   Production is indexable.
-   Preview and staging URLs are appropriately restricted.
-   Sitemap and robots file are correct.
-   404 page works.
-   No broken internal links.
-   Build completes successfully.

### Trust and privacy

-   Contact details work.
-   Privacy policy describes actual behaviour.
-   Advertising and analytics disclosures are accurate.
-   File processing and data storage are explained.
-   Terms and disclaimers are appropriate for the tool.

## 7.2 Set up Google Search Console

Google Search Console helps monitor how Google discovers and displays
the website.

A typical setup:

1.  Open Google Search Console.
2.  Add a Domain property or URL-prefix property.
3.  Complete the verification method shown.
4.  For Domain verification, add the TXT record provided by Google to
    DNS.
5.  Wait for DNS propagation and verify.
6.  Submit the actual sitemap URL.
7.  Use URL Inspection for important production URLs.

The TXT record name/host field may be represented differently by
different DNS dashboards. Follow the exact instructions shown by Google
and your DNS provider.

## 7.3 Set up Bing Webmaster Tools

Bing Webmaster Tools provides indexing and search-performance
information for Bing. It may offer site import or verification options
that simplify setup.

Bing is one source used by some other search services, but do not assume
it alone powers every search engine or every result. Treat each
platform's indexing and traffic as its own system.

## 7.4 Use URL Inspection appropriately

URL Inspection can help you check:

-   Whether Google knows about a URL.
-   The indexed URL's reported status.
-   The last crawl information where available.
-   Whether a live test can fetch and render the page.
-   Whether indexing is available to request.

Request indexing for important new or updated pages when appropriate.
Repeatedly requesting indexing does not force Google to index a page or
guarantee a faster result.

URL Inspection is not a replacement for a full accessibility audit or a
guarantee that all structured data is eligible for rich results. Use the
appropriate testing tools for those tasks.

## 7.5 Understand indexing delays and exclusions

Indexing is not immediate or guaranteed. Timing varies with site
discovery, crawl access, content quality, internal links,
canonicalisation, and Google's systems.

Common Search Console statuses include:

-   **Discovered --- currently not indexed:** Google knows the URL but
    has not necessarily crawled it yet.
-   **Crawled --- currently not indexed:** Google crawled the URL but
    did not include it in the index at that time.
-   **Duplicate:** Google has identified another URL as a duplicate or
    canonical candidate.
-   **Blocked by robots.txt:** Crawling is blocked by the site's robots
    rules.
-   **Excluded by noindex:** A noindex directive was detected.
-   **Redirect:** The URL redirects elsewhere.

There is no single fix for "Crawled --- currently not indexed." Review:

-   Does the page provide distinct value?
-   Does the tool work?
-   Is the page substantially duplicative?
-   Is the canonical correct?
-   Can Google fetch the important content?
-   Is the page linked from relevant pages?
-   Is the URL included in the sitemap when appropriate?
-   Is there an accidental noindex or access restriction?

Do not add filler paragraphs simply to make the page longer. Improve the
actual utility and the information visitors need.

## 7.6 Monitor Core Web Vitals

Core Web Vitals are user-experience metrics. Google's commonly used
"good" thresholds are:

  Metric                                        Good threshold
  --------------------------------- --------------------------
  Largest Contentful Paint (LCP)           2.5 seconds or less
  Interaction to Next Paint (INP)     200 milliseconds or less
  Cumulative Layout Shift (CLS)                    0.1 or less

These are field-data thresholds evaluated at the 75th percentile, not
guarantees of ranking or a substitute for usability testing.

Improve performance by:

-   Reducing unnecessary JavaScript.
-   Optimising images and fonts.
-   Avoiding large render-blocking resources.
-   Reserving space for images, embeds, and ad containers.
-   Reducing expensive main-thread work.
-   Avoiding unnecessary third-party scripts.
-   Testing on realistic mobile devices and networks.

## 7.7 Mobile usability and rendering

Mobile-first indexing means Google primarily uses the mobile version of
content for indexing. It does not mean that every horizontal-scroll
issue triggers a simple, direct ranking penalty.

The old Search Console Mobile Usability report has been retired. Treat
mobile problems as important usability, accessibility, and rendering
issues, and test the actual mobile page. Ensure that important content
and functionality are available on mobile as well as desktop.

------------------------------------------------------------------------

# Module 8 --- Traffic optimisation, natural link building, and portfolio growth

## 8.1 Read Search Console data

Review performance by:

-   Queries.
-   Pages.
-   Countries.
-   Devices.
-   Clicks.
-   Impressions.
-   Click-through rate.
-   Average position.

Look for patterns rather than reacting to one day's movement.

Examples:

-   High impressions with low clicks may indicate that the page title or
    snippet does not communicate the value clearly, or that the SERP
    layout attracts fewer clicks.
-   Queries with impressions but no dedicated page may reveal a
    genuinely distinct user need.
-   A page receiving traffic from unexpected queries may need a clearer
    explanation or a related feature.
-   A country with growing impressions may justify local-language
    research.

Average position is an aggregate metric and can vary by query, device,
location, and result layout. A position of 1--3 does not guarantee that
a page receives most clicks; ads, AI Overviews, snippets, and other SERP
features can affect click behaviour.

## 8.2 Find practical optimisation opportunities

A useful review process:

1.  Identify pages receiving impressions.
2.  Group queries by intent.
3.  Find queries where the page is relevant but its title or content is
    unclear.
4.  Inspect the live SERP before changing the page.
5.  Improve the tool or explanation where the query reveals a real gap.
6.  Update titles and descriptions when they are inaccurate or
    unappealing.
7.  Add relevant internal links.
8.  Measure the result over a reasonable period.

Queries in positions 8--20 can be useful candidates for improvement, but
this is a heuristic, not a fixed rule. The best action may be improving
the tool, adding an example, clarifying the page, or doing nothing if
the query is not relevant.

Avoid repeatedly changing titles based on tiny data samples. Give
meaningful changes enough time to collect useful data.

## 8.3 Distribute the tool where users already gather

Potential channels include:

-   Relevant subreddits and forums.
-   Professional communities.
-   Niche Discord or Telegram groups.
-   Educational communities.
-   Social posts and short demonstrations.
-   Tutorials that show a real workflow.
-   Product directories where the tool genuinely fits.
-   Direct outreach to people who may benefit.

Follow community rules. Do not drop links into unrelated discussions,
mass-post promotional comments, or disguise advertising as independent
recommendations. Disclose your connection to the product when
appropriate.

A useful contribution can explain a problem, demonstrate a workflow,
share a result, and then link to the tool if the community permits it.

## 8.4 Earn links through usefulness

Natural links may come from:

-   Tutorials that reference the tool.
-   Educational resources.
-   Community guides.
-   Relevant newsletters.
-   Product roundups.
-   Genuine recommendations from people who use the tool.

Focus on making something worth referencing. Avoid link schemes,
automated link exchanges, irrelevant guest posts, and paid dofollow
placements.

If a link is paid or sponsored, qualify it with `rel="sponsored"` or,
where appropriate, `rel="nofollow"`. Google's link spam policies
prohibit buying or selling links intended to manipulate ranking signals.
A paid placement should be disclosed clearly and qualified
appropriately.

## 8.5 Grow a portfolio without creating a link farm

A portfolio can share a common design system, deployment workflow,
analytics process, and maintenance checklist. Each site should still
serve a distinct audience or task.

Cross-link only when it helps the visitor. For example, a unit converter
may naturally link to a related measurement calculator. Unrelated tools
should not be linked merely to manufacture authority.

Avoid:

-   Sitewide reciprocal link rings.
-   Pages created only to pass links.
-   Repeated exact-match anchor text.
-   Large numbers of thin sites with near-identical content.
-   Repackaging the same tool under many domains without a real user
    benefit.

## 8.6 International expansion

Before translating a site:

1.  Check whether the task has demand in the target market.
2.  Research native-language query wording.
3.  Review local competitors.
4.  Translate the interface and instructions naturally.
5.  Check number formats, units, dates, currencies, and cultural
    assumptions.
6.  Implement canonical and `hreflang` correctly where relevant.
7.  Test the translated workflow with a fluent speaker if possible.

Do not assume a direct machine translation is sufficient. A calculator
may need different defaults or formats in different regions.

------------------------------------------------------------------------

# Module 9 --- AdSense and diversified monetisation

## 9.1 Understand AdSense eligibility

Google AdSense does not publish a universal minimum daily visitor count
or a fixed domain-age requirement that guarantees approval. Claims such
as "10 visitors per day" or "wait exactly one or two months" are creator
heuristics, not official eligibility thresholds.

Approval and ongoing eligibility depend on factors including:

-   Compliance with publisher policies.
-   Original and useful site content.
-   A functioning, accessible website.
-   Clear navigation and a reasonable user experience.
-   Appropriate ownership and account setup.
-   Compliance with applicable privacy and consent requirements.
-   No prohibited content or invalid traffic practices.

A site can have traffic and still be rejected. A new site is not
automatically disqualified solely because it is new. Review current
AdSense policies and eligibility guidance before applying.

## 9.2 Make the site genuinely useful

Before applying, ask:

-   Does the tool perform the task reliably?
-   Is the purpose immediately clear?
-   Are instructions sufficient?
-   Are there broken links or placeholder pages?
-   Is the site easy to navigate?
-   Does the privacy policy describe actual data practices?
-   Are contact and ownership details clear where appropriate?
-   Does the page offer a meaningful experience beyond a thin doorway to
    another service?

A 600--1,200 word article is not an official AdSense requirement. Do not
add unnecessary text to meet an invented word count. Legal pages are
prudent and may be required depending on the service and applicable law,
but adding them does not guarantee approval.

## 9.3 Privacy, cookies, and consent

Advertising and analytics can involve personal data and cookies or
similar technologies. Your obligations depend on where visitors are
located, what data is processed, which services you use, and the laws
that apply.

Do not treat GDPR and CPRA as the same law:

-   **GDPR** is an EU data-protection regulation. Other European and
    national rules may also apply.
-   **UK GDPR** and the UK Data Protection Act form the relevant UK
    framework.
-   **CPRA** amended California's CCPA and applies within its own scope.
    It is not the US equivalent of GDPR and does not automatically apply
    to every US visitor.
-   Other US state privacy laws may create separate obligations.

For Google's advertising products, consent requirements depend on
visitor location and the ad products and processing involved. Google has
specific requirements for serving ads to users in the EEA, UK, and
Switzerland, including requirements concerning certified consent
management platforms for applicable personalised-ad use cases. Check
Google's current EU user consent policy and CMP requirements.

For applicable US state privacy laws, evaluate notice, opt-out, targeted
advertising, sale/share, and Global Privacy Control requirements where
relevant. A European consent banner alone does not automatically satisfy
every US state requirement.

Practical steps:

-   Maintain an accurate privacy policy.
-   Explain analytics, advertising, cookies, and third-party services.
-   Use a consent-management solution appropriate to the jurisdictions
    and Google products involved.
-   Respect user choices and applicable opt-out signals.
-   Collect only what the site needs.
-   Avoid claiming that data is processed locally if it is actually
    uploaded.

This section is operational guidance, not legal advice. For a commercial
site operating across jurisdictions, obtain advice appropriate to the
business and locations served.

## 9.4 ads.txt

An `ads.txt` file helps declare authorised digital sellers for a
publisher's inventory. Follow the exact record supplied by the
advertising platform.

A typical record format is:

``` text
google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0
```

Use your own publisher ID and the exact values provided by Google. Do
not copy another publisher's ID.

Place the file at the root of the production domain so that it is
available at:

``` text
https://example.com/ads.txt
```

For a static Astro site, a file placed in the public assets directory is
commonly copied to the root of the build output. Confirm that it is
publicly accessible after deployment.

Do not assume an `npm run deploy` script exists. Build and deploy using
the workflow configured for the project. ads.txt status updates are not
guaranteed to complete within a fixed 24--72 hour window; allow the
platform to recrawl and check its current status.

## 9.5 Ad placement and user experience

Ads should not obstruct the tool or cause accidental clicks.

Potential placements, depending on the layout and policy, include:

-   A clearly separated area below the tool.
-   A sidebar on wide desktop layouts.
-   A space between substantial content sections.
-   A reserved area below supporting content.

Avoid placing ads where users are likely to mistake them for tool
controls, download buttons, navigation, or results.

For interactive tools:

-   Keep the primary workflow visually distinct.
-   Avoid ads near controls where accidental taps are likely.
-   Reserve space for ad containers to reduce layout shift.
-   Test desktop and mobile layouts.
-   Review policy restrictions for the site's content category.
-   Monitor whether ads interfere with task completion.

Auto Ads can simplify initial placement, but exclusions and placement
controls are not a guarantee that ads will never interfere with a
particular interface. Manual placement offers more control but still
requires testing and policy compliance.

## 9.6 Understand RPM, CPC, and revenue variability

Page RPM is commonly calculated as:

``` text
Page RPM = (Estimated earnings / Page views) × 1,000
```

For example, if a site earns ₹300 from 10,000 page views:

``` text
Page RPM = (₹300 / 10,000) × 1,000 = ₹30
```

This is an illustration, not an expected rate.

Revenue can vary substantially with:

-   Visitor country and language.
-   Topic and advertiser demand.
-   Device and page layout.
-   Ad viewability.
-   Number and type of ad impressions.
-   Seasonality.
-   User behaviour.
-   Policy and consent status.

CPC is the cost per click paid by an advertiser under the relevant ad
model; it is not the same as publisher Page RPM. Do not forecast income
using a universal RPM figure or assume that one niche always pays more
than another.

Build a conservative model using your own measured impressions, page
views, geography, and earnings once data exists.

## 9.7 Diversify revenue carefully

Other possible revenue paths include:

### Affiliate links

Recommend products or services that genuinely help the audience. Clearly
disclose material relationships and follow applicable advertising
disclosure rules. Do not recommend unsuitable products just because they
pay a commission.

### Sponsorships

A relevant company may pay for a clearly disclosed placement, review, or
integration. Sponsorship demand and rates vary. Do not treat unsolicited
outreach or a quoted payment range as guaranteed income.

Paid links intended to influence search rankings must be qualified with
`rel="sponsored"` or `rel="nofollow"` as appropriate. Do not sell
unqualified dofollow links.

### Paid features

Possible options include batch processing, saved workflows, higher usage
limits, or advanced exports. Only add paid features when users have a
meaningful reason to pay.

### API access

A tool may provide a useful API for developers or businesses. Consider
authentication, rate limits, abuse prevention, uptime, documentation,
and support costs.

### Donations or memberships

These may work for a community-oriented tool with loyal users, but they
are not a default revenue solution.

### Lead generation

For some professional tools, a user may want a related service. Be
transparent about what happens to submitted information and obtain
appropriate consent.

Do not compromise the tool's core usefulness to add monetisation. A
simple, trustworthy experience is often the strongest long-term asset.

------------------------------------------------------------------------

# Module 10 --- Long-term portfolio management and cost control

## 10.1 Decide whether to improve, maintain, or retire a project

Review each site using evidence:

-   Is the tool still functioning?
-   Are users arriving?
-   Are search impressions growing, stable, or declining?
-   Are there meaningful queries to target?
-   Does the tool have a clear competitive advantage?
-   Are hosting, domain, and maintenance costs justified?
-   Are there legal, security, or compatibility risks?
-   Is the project worth further development?

Traffic milestones can help organise attention, but fixed thresholds
such as "wait until 1,000 searches" or "retire after a specific number
of months" are not universal rules.

A useful portfolio review classifies each project:

-   **Grow:** Evidence suggests meaningful demand and room to improve.
-   **Maintain:** The tool works and has value, but needs limited
    changes.
-   **Experiment:** A specific improvement or new distribution channel
    is worth testing.
-   **Retire:** Costs or risks outweigh the value, and there is no
    credible improvement path.

Before retiring a site, consider whether users depend on it, whether a
redirect is appropriate, and whether any data or paid commitments need
to be handled.

## 10.2 Maintenance and dependency updates

Schedule periodic checks for:

-   Broken functionality.
-   Browser compatibility.
-   Framework and dependency security updates.
-   Hosting changes.
-   Privacy and advertising policy changes.
-   Broken external links.
-   Search Console errors.
-   Accessibility regressions.
-   Domain and certificate status.

Quarterly reviews are a useful starting point for many small sites, with
more frequent checks for security-sensitive or frequently used tools.

Do not run dependency updates blindly in production. Review release
notes, update in a branch, run tests, build the site, and deploy after
verification. Keep the lockfile under version control.

## 10.3 Control recurring costs

Track:

-   Domain registration and renewal.
-   Hosting and serverless usage.
-   Paid APIs.
-   Email services.
-   Analytics or monitoring services.
-   Premium libraries or software.
-   External data sources.
-   Payment processing.
-   Maintenance time.

A static tool may be inexpensive to host, but the domain, paid APIs,
development time, and other services are separate costs. "₹1,000 per
year" is possible only in some simple setups and should not be treated
as a universal total cost.

Use free tiers where they meet the project's needs, but understand their
quotas, fair-use terms, and failure modes. Do not build a business on a
free tier without knowing what happens when limits are exceeded.

## 10.4 Keep a project operations record

For every site, maintain:

``` text
Project name:
Production domain:
Repository:
Hosting project:
Framework and version:
Node version:
Build command:
Output directory:
Deployment method:
DNS provider:
Registrar:
Renewal date:
Analytics:
Search Console property:
Sitemap URL:
Third-party APIs:
Privacy and consent setup:
Known limitations:
Last tested:
Next review:
```

This reduces dependence on memory and makes it easier to maintain a
portfolio.

------------------------------------------------------------------------

# Master micro-tool execution checklist

Use this checklist before launch and during periodic reviews.

## A. Idea and validation

-   [ ] A real user problem is clearly defined.
-   [ ] The target audience is identified.
-   [ ] Search intent has been inspected manually.
-   [ ] Competitors have been reviewed.
-   [ ] A specific competitive gap has been identified.
-   [ ] Search volume and difficulty are treated as estimates.
-   [ ] SERP features and AI-generated answers have been considered.
-   [ ] The tool's advantage can be explained in one sentence.
-   [ ] Technical, privacy, and maintenance risks have been considered.

## B. Keyword and architecture

-   [ ] Primary and secondary queries are mapped.
-   [ ] Keywords are grouped by intent.
-   [ ] Separate pages exist only for distinct user needs.
-   [ ] URLs are short and descriptive.
-   [ ] Navigation is understandable.
-   [ ] The main tool is easy to find.
-   [ ] Supporting content answers real user questions.
-   [ ] International pages are based on genuine language and market
    research.

## C. Domain, hosting, and stack

-   [ ] Domain spelling and trademark risks have been checked.
-   [ ] Renewal pricing and date are recorded.
-   [ ] Auto-renewal or reminders are configured intentionally.
-   [ ] Hosting architecture matches the tool's needs.
-   [ ] Current framework and Node requirements have been checked.
-   [ ] Free-tier quotas and limits are understood.
-   [ ] Repository and deployment workflow are documented.
-   [ ] Secrets are not committed to source control.

## D. Tool functionality and design

-   [ ] Main workflow works correctly.
-   [ ] Inputs are validated.
-   [ ] Edge cases have been tested.
-   [ ] Errors are clear and actionable.
-   [ ] Copy, download, reset, and export actions work where provided.
-   [ ] Privacy and file-processing behaviour are explained.
-   [ ] Mobile layouts have been tested.
-   [ ] Keyboard operation and focus states work.
-   [ ] Colour contrast and labels are adequate.
-   [ ] No fake or unfinished controls remain.
-   [ ] 404 and system pages work.

## E. On-page SEO

-   [ ] Each important page has a descriptive title.
-   [ ] Meta descriptions are unique and accurate.
-   [ ] Heading hierarchy is logical.
-   [ ] Canonical URLs are correct.
-   [ ] Open Graph metadata is configured.
-   [ ] Images are optimised and have appropriate alt text.
-   [ ] Internal links are relevant.
-   [ ] Structured data, if used, is accurate and validated.
-   [ ] Content is useful rather than padded to a word count.

## F. Technical SEO and deployment

-   [ ] Production HTTPS works.
-   [ ] One preferred hostname is selected.
-   [ ] Redirects preserve paths and query strings.
-   [ ] Production pages are not accidentally noindexed.
-   [ ] Preview and staging URLs are appropriately restricted.
-   [ ] Sitemap is generated and verified.
-   [ ] `robots.txt` points to the correct sitemap.
-   [ ] Sitemap contains canonical, indexable URLs.
-   [ ] Important resources can be crawled.
-   [ ] 404 responses are correct.
-   [ ] No internal links point to preview domains.

## G. Launch and measurement

-   [ ] Google Search Console is verified.
-   [ ] Sitemap is submitted.
-   [ ] Important URLs have been inspected.
-   [ ] Bing Webmaster Tools is configured if useful.
-   [ ] Analytics is configured only if needed and disclosed
    appropriately.
-   [ ] Core Web Vitals and real-device performance are monitored.
-   [ ] Indexing status is reviewed without expecting guaranteed timing.
-   [ ] Search queries, pages, countries, and devices are reviewed
    periodically.

## H. Traffic and growth

-   [ ] Relevant communities and distribution channels are identified.
-   [ ] Promotion follows community rules.
-   [ ] Ownership is disclosed where appropriate.
-   [ ] Natural link opportunities are pursued.
-   [ ] Paid links are qualified correctly.
-   [ ] Internal links help visitors.
-   [ ] Portfolio cross-links are editorially relevant.
-   [ ] International expansion is based on local research and proper
    implementation.

## I. Monetisation

-   [ ] Current AdSense eligibility and publisher policies have been
    reviewed.
-   [ ] The tool provides genuine value.
-   [ ] Privacy policy reflects actual data practices.
-   [ ] Applicable consent requirements have been assessed.
-   [ ] ads.txt uses the correct publisher record.
-   [ ] Ad placements do not imitate controls or obstruct the tool.
-   [ ] Ad containers reserve space where possible.
-   [ ] Revenue expectations are based on actual data, not universal RPM
    claims.
-   [ ] Affiliate and sponsorship relationships are disclosed.
-   [ ] Paid links are qualified appropriately.
-   [ ] Alternative revenue models fit the audience.

## J. Long-term operations

-   [ ] Domain and service renewal dates are tracked.
-   [ ] Hosting and API costs are reviewed.
-   [ ] Dependencies are updated in a controlled workflow.
-   [ ] Browser compatibility is checked.
-   [ ] Security and privacy practices are reviewed.
-   [ ] Search performance is reviewed.
-   [ ] Each project has a Grow / Maintain / Experiment / Retire
    decision.
-   [ ] Project operations records are current.

------------------------------------------------------------------------

# Final operating principles

1.  **Solve a real task.** A keyword is not a product.
2.  **Validate the result page.** Search intent and SERP layout matter
    more than a single keyword score.
3.  **Build the simplest reliable tool.** Do not add a backend or
    framework without a reason.
4.  **Make the primary action obvious.** Design is part of usability,
    not decoration.
5.  **Test real behaviour.** A successful build command does not prove
    that the tool works.
6.  **Write useful supporting content.** Do not pad pages to satisfy
    invented word counts.
7.  **Treat SEO as a long-term process.** Rankings and indexing are not
    guaranteed on a fixed schedule.
8.  **Protect the production domain.** Track renewals, DNS,
    certificates, and ownership.
9.  **Monetise without damaging trust.** Ads and affiliate links should
    not obstruct the task.
10. **Use evidence to manage the portfolio.** Improve what users need,
    maintain what works, and retire what no longer justifies its cost.

The objective is not to publish the largest number of websites. It is to
build a small portfolio of reliable tools that solve clear problems,
earn attention honestly, and remain useful over time.

------------------------------------------------------------------------

## Official documentation to keep bookmarked

Platform interfaces and policies change. Use current primary
documentation when configuring a live project.

-   Astro documentation: https://docs.astro.build/
-   Astro sitemap integration:
    https://docs.astro.build/en/guides/integrations-guide/sitemap/
-   Cloudflare Pages documentation:
    https://developers.cloudflare.com/pages/
-   Cloudflare Workers documentation:
    https://developers.cloudflare.com/workers/
-   Cloudflare Redirect Rules:
    https://developers.cloudflare.com/rules/url-forwarding/
-   Cloudflare Email Routing:
    https://developers.cloudflare.com/email-routing/
-   Google Search Central: https://developers.google.com/search/docs
-   Google Search Console Help: https://support.google.com/webmasters/
-   Google Core Web Vitals: https://web.dev/articles/vitals
-   Google Search spam policies:
    https://developers.google.com/search/docs/essentials/spam-policies
-   Google AdSense Help: https://support.google.com/adsense/
-   Google EU user consent policy:
    https://www.google.com/about/company/user-consent-policy/
-   Schema.org: https://schema.org/
-   Google Rich Results Test:
    https://search.google.com/test/rich-results
-   Schema Markup Validator: https://validator.schema.org/

**End of handbook.**
