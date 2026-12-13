# Smartclusive — research-backed pitch draft

Nine slides. Prepared 13 December 2026 from the current repository and linked primary sources. Bracketed fields require owner input. Proposed targets and future features are explicitly labeled; this is a content draft for review before submission.

## Slide 1 — Smartclusive

**Learn vocabulary through pictures, practice, and signs.**

AI-assisted English vocabulary and fingerspelling practice for Indonesian learners, with BISINDO and ASL learning paths.

An implemented software prototype seeking classroom validation.

Presenter: [name and role] · Contact: [email or website]

Speaker note: The current app is an inclusive education product. It has no demonstrated climate outcome. Slide 9 proposes a climate adaptation extension if this application requires climate relevance.

## Slide 2 — The problem and opportunity

**Indonesian learners with disabilities face a substantial education access gap.**

- UNICEF's December 2023 release reports that 36% of Indonesian children with disabilities do not attend school, compared with 8% of children without disabilities.
- Our product hypothesis: picture-based vocabulary, local-language prompts, and camera practice can support additional learning between teacher-led sessions.
- Initial users to validate: Indonesian learners practicing English vocabulary and fingerspelling, together with teachers and families.

Source: [UNICEF and BAPPENAS findings, 20 December 2023](https://www.unicef.org/indonesia/disabilities/press-releases/new-report-shows-children-disabilities-lag-behind-all-child-development-markers).

Speaker note: This statistic covers children with disabilities overall. It is neither a Deaf-specific statistic nor an estimate of our paying market. The app alone cannot resolve school exclusion, and demand for this particular learning method is still unverified.

## Slide 3 — The proposed AI solution

**A repeatable learning loop on a device with a camera.**

1. See an Indonesian prompt and choose the English meaning using pictures.
2. Study the letter references in the selected sign language.
3. Fingerspell the word on camera and receive immediate practice feedback.
4. Save vocabulary to a personal deck and revisit it through quizzes.

The app also includes an object-photo learning flow and video lesson interfaces.

Speaker note: Describe the interaction as fingerspelling practice, rather than whole-word signing or fluent sign-language instruction. BISINDO defaults are present in current code, although the root README mainly describes ASL. Object detection depends on backend configuration; some lesson assets are placeholders.

## Slide 4 — How the AI works

**The standard signing flow runs recognition in the browser.**

- Hand tracking finds the learner's hands in camera frames.
- BISINDO uses a bundled image classifier with 26 letter labels; ASL uses a bundled landmark classifier.
- Repeated observations and a short hold help stabilize progress feedback.
- The standard signing flow processes frames locally; accounts, decks, and object-photo detection use separate API flows.

Speaker note: Recognition scores are not measured accuracy. The BISINDO practice path can accept the requested letter when it ranks among plausible candidates. Evaluate classification independently of this coaching behavior. Full sentence translation and validated motion recognition are outside the demonstrated capability.

Evidence: [sign-service routing](../frontend/src/services/signService.ts), [BISINDO session](../frontend/src/services/bisindoSession.ts), [ASL session](../frontend/src/services/aslSession.ts).

## Slide 5 — Why this approach, and what must be proven

**Our proposed focus is Indonesian vocabulary practice with a local sign-language path.**

- Current content: 50 words across Public Places and Public Signs, with Indonesian and English labels.
- Local relevance: BISINDO is the default path, alongside ASL.
- Validation approach: recruit Deaf educators to review references, learning goals, and recognition feedback.
- Differentiation to test: whether this integrated workflow improves vocabulary practice and teacher usability for Indonesian classrooms.

AI webcam feedback already exists: NVIDIA's Signs platform offers ASL practice. Our claim is a proposed local learning focus, not invention of the category. [NVIDIA, 20 February 2025](https://blogs.nvidia.com/blog/ai-sign-language/).

Speaker note: Deaf-led review is central to the plan, consistent with the [World Federation of the Deaf's position](https://wfdeaf.org/position-paper-on-the-primacy-of-deaf-people-in-the-development-and-teaching-of-national-sign-languages/). Current BISINDO reference photos explicitly lack GERKATIN review. Do not imply endorsement.

## Slide 6 — Intended impact

**Goal: make independent vocabulary practice more accessible and measurable.**

Proposed first pilot, subject to school agreement and team capacity:

| Measure | Proposed target or method |
| --- | --- |
| Pilot participation | 2 schools, 30 learners, 8 weeks |
| Participation | At least 70% complete the pilot |
| Vocabulary learning | Target a 10 percentage-point mean gain on a fixed pre/post vocabulary assessment |
| Retention | Repeat the assessment two weeks after the pilot |
| Recognition quality | Report held-out-signer accuracy, coverage, false acceptance, and device latency separately for each language |

Speaker note: These are planning assumptions, not achieved results or validated projections. Include all enrolled learners in completion reporting; report assessment sample size, missing data, and starting scores. A pre/post gain alone cannot establish causation. Add a comparison condition where feasible. No recognition performance target is justified before baseline measurement.

## Slide 7 — Traction, customers, and partners

**Product progress is visible; customer traction remains to be documented.**

- Built: vocabulary cards, camera practice paths, personal decks, quizzes, and object-photo learning interfaces.
- Content milestone: 50 vocabulary entries in 2 topics; a bundled BISINDO model with 26 letter labels.
- Target users: learners, teachers, and families. Potential institutional buyers: schools and education programs; willingness to pay remains untested.
- Potential collaborators: Pusbisindo/GERKATIN for language review and local schools for supervised pilots. No relationship is established by this research.

Owner fields: [active learners and measurement period] · [school pilots and dates] · [revenue, if any] · [confirmed partner names and agreed scope].

Speaker note: No customer counts, contracts, revenue records, or confirmed partnerships were found in the reviewed repository. Code milestones are product progress, not adoption evidence. [Pusbisindo describes its sign-language education mission and origins under GERKATIN](https://www.pusbisindo.org/tentang-kami); this supports collaborator relevance only.

## Slide 8 — Team profile

**Insert verified people and evidence of their experience.**

| Core responsibility | Person and relevant evidence |
| --- | --- |
| Product and school partnerships | [Name; role; relevant education or pilot experience] |
| AI and computer vision | [Name; experience with model development and evaluation] |
| Application engineering | [Name; relevant shipped software and deployment experience] |
| Deaf education and BISINDO expertise | [Confirmed member/adviser; teaching credentials; regional expertise] |

Speaker note: These are suggested responsibilities, not claims about the current team. One person may cover multiple roles. The repository demonstrates technical implementation but does not establish member identities, biographies, or advisory relationships. Obtain permission before naming advisers.

## Slide 9 — Future plan and the climate opportunity

**Validate the learning product, then test a distinct climate preparedness module.**

- **Months 0–3, proposed:** confirm Deaf educator participation, review references, benchmark held-out signers, and agree school pilots.
- **Months 3–6, proposed:** run the learning pilot; improve feedback and lesson content; test teacher reporting and offline requirements.
- **Months 6–12, conditional:** co-design accessible flood and heat preparedness lessons with Deaf educators and local disaster practitioners; test comprehension and supervised drill participation before expansion.
- **Scaling gate:** expand to additional schools only after evidence of learning value, acceptable recognition behavior, and sustainable support cost.

Climate hypothesis: visual, BISINDO-accessible preparedness lessons could help learners understand local climate hazards and planned responses. Fingerspelling alone is insufficient; the extension needs reviewed sign-language videos, visual scenarios, and locally correct guidance.

UNDRR's 2023 global disability survey found 84% of respondents lacked a personal disaster preparedness plan. This is global survey context, not an Indonesian or Deaf-specific prevalence estimate. [UNDRR survey announcement](https://iddrr.undrr.org/news/world-must-act-unacceptable-failures-protect-persons-disabilities-disasters).

**Proposed ask:** school pilot hosts, paid Deaf educator input, and [budget to be calculated from the agreed work plan].

Speaker note: The app currently has no climate module, emissions accounting, or measured preparedness outcome. This is a proposed adaptation education pathway, not proven climate impact. If the competition requires an existing climate solution, confirm eligibility before presenting Smartclusive as one.
