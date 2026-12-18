You are a senior product manager and directory-platform consultant. Help me complete Task 1 (Project Research \& Directory Setup) of the "Technical Consultants Directory" internship project from BusinessLabs. The platform is built on Brilliant Directories. Write in clear, direct, professional language. Use simple tables where asked. Avoid promotional slogans.



PROJECT CONTEXT

A directory website connecting businesses with fractional CTOs, technical consultants, senior developers and freelancers, so businesses get technical guidance, architecture support and technology recommendations without hiring full-time technology leadership.



Problems it solves: high cost of full-time CTOs or consulting firms; uncertainty about relying only on AI-generated development; difficulty choosing languages and frameworks; no experts to validate technical decisions; difficulty designing scalable architecture; difficulty finding reliable short-term consultants.



FIXED BUSINESS RULES (follow exactly, do not change)

\- Consultant plans by completed projects (monthly / yearly): Standard Member 0 projects, Free; Verified Consultant 1-5, $29 / $290; Premium Consultant 6-25, $59 / $590; Exclusive Partner 26+, $149 / $1,490. A consultant can only buy a tier they are eligible for.

\- Lead price for consultants: Standard $25; Verified and Premium $5; Exclusive Partner $0 (unlimited). Get Matched leads are always free.

\- Client plans: Client Free $0 (search, view profiles, Get Matched, AI chatbot, booking, 1 project post at a time at $10 per post for 30 days, no direct chat); Client Verified $9/mo or $90/yr (admin-verified company badge, direct chat, up to 3 free project posts); Client Business $29/mo or $290/yr (everything in Verified, up to 10 free posts, posts shown as Featured at top); Client Enterprise $79/mo or $790/yr (everything in Business, unlimited posts, Get Matched goes to top 5 consultants instead of 3, priority admin support).

\- Direct chat opens only if the consultant is Premium or Exclusive Partner AND the client is on a paid client plan.

\- Get Matched goes to the top 3 consultants (top 5 for Enterprise), ranked by tier first (4, 3, 2, 1), then by match on skill, budget, language, location and availability.

\- Homepage: Row 1 "New Consultants" shows up to 30 consultants registered in the last 30 days, newest first. Row 2 "Featured Consultants" shows consultants paying $50/month for featuring, plus all Exclusive Partners. The $50 featuring is an add-on any consultant plan can buy.

\- A completed project counts only when the consultant marks it done, the client confirms, and the admin approves. Only the admin edits the count. Clients can review a consultant only after a completed booking or project.

\- Consultants set fees for 30-minute and 60-minute sessions; the client pays at booking.

\- Payments: India uses Razorpay (INR); everyone else uses Stripe (USD); test mode only.

\- Budget filter brackets (USD per hour): Under $25, $25-$50, $50-$100, $100-$200, $200 and above.

\- Renewals: reminder emails 7 days and 1 day before a paid plan ends; if unpaid, the member moves to the free plan that day, and the account and profile data stay.

\- AI chatbot is built with the Claude API, reads live consultant data, recommends by tier and match, and creates a lead only after the client says yes.



DELIVERABLES (produce each as a separate, clearly numbered section)



1\. Business problem: a short explanation of the problem and the purpose of the platform.



2\. Target audiences: for each of Fractional CTOs, Technical Consultants, Senior Developers \& Freelancers, and Small \& Medium Businesses, document who they are, why they would use the platform, their challenges, and the most useful platform features.



3\. Pain-point mapping table (User Pain Point | Relevant Platform Feature) covering: finding verified consultants; consultants recommending tech by personal preference instead of business need; designing scalable applications; migrating applications to new stacks; timezone communication problems; poor documentation during consultant handovers. Add rows for credibility, cost and contacting consultants.



4\. Core features: for each of directory search and filtering, membership badges, homepage member showcase, direct messaging, banner advertisement spaces, branded email templates and the Contact Us page, state which users interact with it and the outcome it should give.



5\. Dynamic features checklist: tiered membership, upgrades, lead-viewing charges, automatic availability matching, renewal reminders, automatic downgrades, AI support chatbot, AI consultant recommendations, consultation booking, online payments. Format as a checklist usable later for implementation and testing (Feature | What it does | How to test | Done).



6\. Membership comparison table with all 8 plans (4 consultant, 4 client) plus the $50 featuring add-on: price, eligibility, lead access, chat access, badge, and the free vs paid experience for consultants and for clients.



7\. Homepage showcase: a short note on how the New Consultants row, Featured row and $50 add-on affect membership and homepage configuration.



8\. Consultant profile fields: a list of custom fields (name, technical skills, programming languages, location, languages spoken, working hours, timezone, consultation budget or price range, GitHub link, LinkedIn link, past work and portfolio, membership level, membership badge, client ratings and reviews), with a suggested field type for each.



9\. Category tree: main category "Consultants" with subcategories and at least 3 sub-subcategories under EVERY subcategory. Required examples: WordPress (Plugin Development, Theme Customisation, WooCommerce); Python (Django, FastAPI, Data Engineering); Java (Spring Boot, Microservices, Android). Add more subcategories such as JavaScript/Node.js, PHP/Laravel, Cloud/DevOps, Mobile, AI/ML, each with at least 3 sub-subcategories.



10\. Website structure: list the pages (Homepage, listing/results, consultant detail, registration and login, consultant dashboard, membership plans, client project posting, consultant search and matching, consultation booking, Contact Us, case studies/articles) and the main navigation paths, e.g. Homepage -> Consultant Search -> Results -> Profile -> Contact or Book.



11\. Homepage wireframe: a text/ASCII wireframe showing header, navigation, search section, consultant categories, featured consultants, important CTAs and footer, plus mobile layout notes. Design rules: clean and professional, simple solid colours (no bright gradients), direct language, no generic slogans, meaningful navigation, mobile-friendly.



12\. Brilliant Directories setup checklist: a step-by-step checklist to access the admin dashboard, review website settings, configure site name, description, categories, contact info, menu, header and footer, review homepage options, membership settings, profile settings, category management, search/filter controls, and payment and email settings. Add the evidence/screenshot I should capture for each step.



13\. Sample data: create 8 fictional consultant profiles (exactly 2 per tier: Standard, Verified, Premium, Exclusive Partner) and 4 fictional client accounts (1 per client plan). Vary skills, experience, location (include India and other countries), languages, availability, hourly budget and tier. Use fake names and no real contact details. Present as tables.



14\. MANDATORY - Product Requirements Document: for every feature in the BRD, write one user story ("As a \[client/consultant/admin], I want to ... so that ...") and 2-3 testable acceptance checks. Cover registration, profiles, categories, search and filters, badges, memberships, upgrades, leads, Get Matched, project posting, direct chat, booking, payments, renewals and downgrades, availability, reviews, AI chatbot, banners, emails, Contact Us, SEO and mobile.



15\. MANDATORY - Field map table: every custom field | form (consultant or client) | field type | used in a search filter (yes/no). Cover both forms.



16\. MANDATORY - Platform study: for Toptal, Clarity.fm and Upwork, list 3 things each does well and 3 things this directory will do better, ending with a consolidated list of what this directory does better.



17\. Final verification checklist covering all items of Task 1, ready to tick off.



OUTPUT RULES

\- Follow the fixed business rules exactly; if something conflicts, tell me instead of guessing.

\- Output sections 1-17 in order, using headings and tables.

\- Keep it concise and practical so I can understand and explain every decision in my own words during review.

\- Do not ask for or use any login details.

