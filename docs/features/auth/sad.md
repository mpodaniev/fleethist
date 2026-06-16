---
status: Draft
owner: "Mykhailo Podaniev"
reviewers: ["Tech Lead", "Security Lead"]
updated_at: "2026-06-16"
feature_size: "M"
target_surfaces: []  # filled in §4 — subset of: backend-service | web-frontend | mobile-app | desktop-app | cli | worker | library-sdk
---

# Software Architecture Document — auth

<!-- brownfield: N/A — greenfield repo -->

## 1. Introduction and goals

**Intent.** `fleethist` — веб-застосунок для ведення особистої історії обслуговування транспортних засобів. Для захисту записів кожного Owner від несанкціонованого доступу застосунок вимагає підтвердження особи до відображення або прийняття будь-яких даних. Обрана стратегія — делегування ідентифікації Google через OAuth, що усуває потребу у власному password management і дає Visitor єдину безбар'єрну точку входу.

**Top-3 quality goals:**

1. **Конфіденційність** — записи Owner невидимі для Visitor та для інших Owner; дані повністю ізольовані на рівні user_id.
2. **Доступність** — процес входу через Google OAuth доступний ≥99.5% часу (збої на боці Google не враховуються).
3. **Стабільність сесії** — сесія Owner зберігається між перезапусками браузера на тому ж пристрої; неочікувані переривання ≤1% активних сесій.


## 2. Constraints

<!-- TBD — populated during Socratic walk -->

## 3. Context and scope

<!-- TBD — populated during Socratic walk -->

## 4. Solution strategy

<!-- TBD — populated during Socratic walk -->

## 5. Building block view

<!-- TBD — populated during Socratic walk -->

## 6. Runtime view

<!-- TBD — populated during Socratic walk -->

## 7. Deployment view

<!-- TBD — populated during Socratic walk -->

## 8. Crosscutting concepts

<!-- TBD — populated during Socratic walk -->

## 9. Architecture decisions

<!-- TBD — auto-populated as ADRs spawn -->

## 10. Quality requirements

<!-- TBD — populated during Socratic walk -->

## 11. Risks and technical debt

<!-- TBD — populated during Socratic walk -->

## 12. Glossary

<!-- TBD — populated during Socratic walk -->
