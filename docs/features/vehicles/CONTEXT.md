# CONTEXT — vehicles

## Glossary

**Owner** — any person who has authenticated via Google OAuth (canonical from [auth](../auth/CONTEXT.md)). Each Owner has a fully isolated data space: their vehicles and maintenance events are never visible to other Owners.

**Visitor** — any person who has not authenticated (canonical from [auth](../auth/CONTEXT.md)). A Visitor has no access to any Owner's data.

**Vehicle** — a transport unit an Owner tracks the maintenance history of (a bicycle, car, motorcycle, etc.). A Vehicle belongs to exactly one Owner, carries a name and a type, and is the parent of its maintenance events. NOT to be confused with a maintenance *event* (a single service record against a Vehicle — owned by the `events` feature).

**Vehicle type** — a category of Vehicle drawn from a recognized, extensible set, stored as a lowercase plain-text code: `car`, `motorcycle`, `bicycle`, `scooter`, `atv` (quad), `boat`, `other`. The recognized set is validated in application logic, so new types can be added later without a data migration. Type matching normalizes the submitted value (trims surrounding whitespace, lowercases) before comparing it against the canonical codes. NOT a free-form label — an unrecognized type is rejected.
