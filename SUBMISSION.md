# Submission Notes

## Feature Implementation: `PATCH /tasks/:id/assign`
When designing the task assignment feature, I made the following decisions:
1. **Validation tradeoffs**: I enforced that `assignee` must be a string type. I intentionally decided *not* to reject an empty string (`""`). Instead, I chose to treat an empty string as an intentional "unassign" operation, converting it to `null` in the database. This tradeoff allows clients to easily clear an assignment using the same endpoint without needing a separate `DELETE /tasks/:id/assign` endpoint.
2. **Service layer boundary**: I decided to keep the express route in `routes/tasks.js` purely responsible for validation and HTTP responses, completely delegating the business logic (modifying the assignee and returning the new object) to a newly created `assignTask` method in `taskService.js`.

## Surprises & Tradeoffs
- **Priority Override Surprise:** I was surprised to find that completing a task (`PATCH /tasks/:id/complete`) forcibly resets the task's priority to `'medium'`, overriding whatever it was before. I fixed this bug in my submission because it blatantly violates data integrity.
- **Lack of Input Sanitization:** The lack of input sanitization in `taskService.update` was a surprise, as it directly merges the `fields` object with the existing task. As a tradeoff, because the assignment instructions only required fixing *one* bug, I prioritized fixing the logic bugs (`getByStatus` and `completeTask`) to satisfy test cases over refactoring the entire validation layer, although I heavily documented the issue.

## What I'd test next if I had more time
If I had more time, I would write unit tests for the data validation boundaries. Specifically, I would write tests to ensure that immutable properties like `id`, `createdAt`, or `completedAt` cannot be modified by the user via `PUT /tasks/:id` (and then I would implement the fix for it). I would also add load/performance tests using tools like Artillery to see how the in-memory store handles high concurrency, and mock the Date object to test time-based logic strictly.

## Questions I'd ask before shipping this to production
1. **Persistence:** Since this uses an in-memory array, all data is lost when the server restarts. Do we have a plan to integrate a proper database (like PostgreSQL or MongoDB) before going to production?
2. **Security & Validation:** Do we need tighter schemas (e.g. using Joi or Zod) to reject unexpected fields on `POST` and `PUT` rather than manually checking properties?
3. **Pagination metadata:** The paginated list doesn't return any metadata (like `totalCount` or `totalPages`). Should we wrap the paginated response in an object containing this metadata for better client consumption?
4. **Authentication/Authorization:** Is this API intended to be public, or should we implement authentication to restrict who can create, update, or assign tasks?
