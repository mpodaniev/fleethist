---
status: living
updated_at: "2026-06-20"
---

# Roadmap — fleethist

> **Direction, not a promise.** Near-term work is firm; the further out an item is, the more
> directional and likely-to-change it is. This is **not** a release plan and carries **no dates** —
> it's the set of outcomes we're pursuing, at decreasing certainty over time. The *solution* for any
> item lives in its `docs/features/<slug>/` spec, not here.

## Now — committed · spec'd · in progress

<!-- Nothing in progress. The next candidate (vehicles) gets promoted here once it's specify'd. -->

| Outcome (the why) | Feature | Status |
|---|---|---|
| _(none — pull the top Next item into Now via `specify`)_ | — | — |

## Next — problems / opportunities (deliberately not yet spec'd)

<!-- RICE = (Reach × Impact × Confidence) ÷ Effort — Impact 3/2/1/0.5/0.25, Confidence 100/80/50%, Effort person-weeks. -->

| Outcome / problem | RICE | R · I · C · E |
|---|---|---|
| Користувач не може вести облік без свого парку ТЗ — потрібна можливість додавати/редагувати/видаляти транспортні засоби (велосипед, авто, інше) | 150 | 100 · 3 · 100% · 2 |
| Суть застосунку — записувати події обслуговування (заміна, ремонт, апгрейд) з датою та пробігом для конкретного ТЗ | 80 | 100 · 3 · 80% · 3 |
| Цінність накопичується лише коли можна переглянути хронологію подій по кожному ТЗ у зрозумілому вигляді | 50 | 100 · 2 · 80% · 2 |

## Later — outcomes / themes (directional)

| Outcome / theme (directional) |
|---|
| Нагадування про планове обслуговування (за інтервалом пробігу/часу) |
| Підсумкова статистика та витрати по парку ТЗ |
| Фото / вкладення до подій обслуговування |
| Експорт історії обслуговування (PDF/CSV) |

## Shipped

| Date | Outcome | Feature | PR |
|---|---|---|---|
| 2026-06-17 | Вхід через Google OAuth з персистентною сесією; неавтентифіковані не бачать чужих даних | [auth](./features/auth/) | [PR #1](https://github.com/mpodaniev/fleethist/pull/1) |
