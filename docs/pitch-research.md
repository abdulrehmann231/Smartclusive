# Smartclusive pitch research and evidence review

Prepared 13 December 2026. Scope: repository inspection and primary-source desk research for a pitch of at most ten slides. Companion: [nine-slide content draft](pitch-deck.md).

## Principal finding

Smartclusive is an inclusive vocabulary and fingerspelling learning prototype. The current implementation supports a stronger BISINDO story than the root README suggests: the frontend defaults to BISINDO and routes both BISINDO and ASL practice through browser recognition. There is no demonstrated climate solution in the reviewed code. A climate preparedness learning module is a plausible future hypothesis requiring new content, collaborators, and validation.

This review inspected source and bundled artifacts; it did not run the app, exercise a webcam, or validate model accuracy. Repository documentation about past tests is historical evidence only.

## App evidence inventory

| Pitch claim | Evidence in this repository | Appropriate wording or limit |
| --- | --- | --- |
| Indonesian/English vocabulary content | `frontend/src/data/vocabulary.json` | 50 entries, 25 per topic: Public Places and Public Signs. Count checked directly. |
| BISINDO is the default | `frontend/src/store/signLang.ts` | Current default is BISINDO, with ASL selectable. |
| Browser signing recognition | `frontend/src/services/signService.ts`, `bisindoSession.ts`, `aslSession.ts` | Standard learning sessions use browser inference. This does not establish offline readiness for the full app. |
| BISINDO classifier | `frontend/src/services/bisindo.ts`, `bisindo-model.json`, `frontend/public/models/bisindo/mobilenetv3_bisindo.onnx` | Bundled ONNX classifier with A–Z labels. Label coverage is not validated recognition coverage. |
| ASL classifier | `frontend/src/services/aslCore.ts`, `aslSession.ts`, `frontend/public/models/asl/svc.json` | Browser landmark classifier. Static J/Z handling does not demonstrate motion recognition. |
| Feedback for beginners | `frontend/src/services/bisindo.ts`, `bisindoSession.ts` | Target-aware leniency can count the requested letter among plausible predictions. Completion rates must not be presented as independent classification accuracy. |
| Cards, decks, quizzes, capture | `frontend/src/pages/Cards.tsx`, `Deck.tsx`, `Quiz.tsx`, `Capture.tsx`; backend services | Implemented interfaces and service paths; production reliability and educational benefit remain unverified by this review. |
| Sign-language translation | `frontend/src/pages/Translate.tsx` | Review-only placeholder. The backend's English-to-Indonesian text helper is not sign-language translation. |
| Reference quality | `frontend/public/mock/bisindo/README.md` | Dataset photos, CC0 attribution; explicitly not reviewed by GERKATIN. Regional variants are acknowledged. |
| Local signing-frame processing | `signService.ts`, `aslSession.ts`, `bisindoSession.ts` | Scope this claim to normal signing practice. Capture separately submits a confirmed object photo to the detection API. Do not claim all camera data always stays local. |
| Demo mode | `frontend/src/config.ts`, `frontend/src/api/demo.ts` | API demo data exists. Do not count seeded users, simulated detections, or demo progress as traction. Older README descriptions of signing behavior are not sufficient to characterize current routing. |
| Traction and team | No supporting business records or biographies located in the reviewed files | Ask owners for verified adoption, partner, revenue, and member information. Absence in the repository does not prove none exists. |

## External research and how to use it

| Topic | Primary source and finding | Use and limitation |
| --- | --- | --- |
| Indonesian education exclusion | [UNICEF/BAPPENAS release, 20 December 2023](https://www.unicef.org/indonesia/disabilities/press-releases/new-report-shows-children-disabilities-lag-behind-all-child-development-markers): 36% of children with disabilities do not attend school, versus 8% without disabilities. | Strong problem context. Attribute the year and population. Does not establish Deaf-specific prevalence, demand for Smartclusive, or a paying market. |
| Deaf-led design | [World Federation of the Deaf position paper](https://wfdeaf.org/position-paper-on-the-primacy-of-deaf-people-in-the-development-and-teaching-of-national-sign-languages/) emphasizes Deaf leadership in teaching and research on national sign languages. | Supports paying and involving Deaf educators in content review and evaluation. Does not certify this product. |
| Relevant collaborator | [Pusbisindo's own history and mission](https://www.pusbisindo.org/tentang-kami) describes its origins under GERKATIN and work in sign-language education, research, and accessible technology. | Potential collaborator for discovery and language review. No outreach was conducted and no partnership is claimed. |
| Existing AI learning products | [NVIDIA announcement, 20 February 2025](https://blogs.nvidia.com/blog/ai-sign-language/) describes Signs, webcam-based ASL feedback, and a validated sign library. | Prior art establishes that AI webcam sign practice already exists. Smartclusive's Indonesian workflow is a differentiation hypothesis; no competitive superiority is established. |
| Disaster preparedness inclusion | [UNDRR's 2023 survey announcement](https://iddrr.undrr.org/news/world-must-act-unacceptable-failures-protect-persons-disabilities-disasters) reports 84% of respondents lacked a personal disaster preparedness plan. [Full survey landing page](https://www.undrr.org/report/2023-gobal-survey-report-on-persons-with-disabilities-and-disasters). | Supports investigating accessible preparedness education. Respondent statistic, not a representative estimate for all disabled people, Indonesia, or Deaf learners. Disasters include hazards beyond climate hazards. |
| Indonesia policy context | [Government of Indonesia and UNICEF 2026–2030 plan, announced 20 April 2026](https://www.unicef.org/indonesia/press-releases/government-indonesia-unicef-launch-2026-2030-cooperation-plan-advance-childrens) includes education, climate resilience, digital innovation, and disability inclusion. | Indicates thematic alignment only. Does not indicate funding availability, endorsement, or a Smartclusive relationship. |

## Climate relevance assessment

The most defensible existing positioning is inclusive education. For a climate-focused application, investigate accessible climate adaptation education rather than attributing emissions savings to digital learning.

A potential module could teach flood and heat preparedness through reviewed BISINDO videos, pictures, and local-language scenarios. Use English vocabulary only when it serves the learner's goals; understanding safety information should not depend on English acquisition. Do not present fingerspelling as a substitute for fluent sign-language communication.

Validate this proposal with Deaf learners, teachers, and local disaster practitioners. Measure scenario comprehension, delayed recall, and supervised drill participation. These are adaptation-related learning indicators, not proof of reduced disaster losses. No climate outcomes, carbon savings, or emergency translation capability can currently be supported.

## Impact evaluation plan — proposed, not achieved

- Agree an initial 2-school, 30-learner, 8-week feasibility pilot with capacity and budget confirmed before committing publicly.
- Use a fixed vocabulary assessment before and after practice and again after two weeks; distinguish recognition assistance from learning assessment.
- Treat 70% completion and a 10 percentage-point mean vocabulary score improvement as provisional planning targets. Report the enrollment denominator, paired sample size, attrition, variability, and device/access barriers.
- Compare with usual practice if feasible; without a comparison, report observed change without attributing all change to the app.
- Evaluate recognition on held-out signers, separate from tuning and training. Report accuracy, rejection coverage, incorrect acceptance, and latency for each language and representative devices. Coaching acceptance must be evaluated separately.
- Before scaling, estimate teacher onboarding hours, support burden, hosting cost per active learner, content review cost, and school purchasing feasibility. A proposed school-funded or sponsored model requires buyer interviews.

## Information the owners must supply

1. Whether this application actually requires climate impact, and whether proposed adaptation education is eligible.
2. Core member names, roles, short relevant biographies, and confirmed advisers.
3. Actual learners and active users over a named period; school pilots, dates, usage evidence, and any measured learning results.
4. Confirmed customers and partners, relationship scope, revenue if any, and permission to use names or logos.
5. Pilot location, intended learner ages and sign-language variants, budget, timeline, and funding ask.

The deck leaves these fields open so research does not turn assumptions into facts. It is a usable narrative draft but needs owner evidence before submission.
