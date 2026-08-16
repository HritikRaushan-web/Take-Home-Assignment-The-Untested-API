# Bug Report

During the test writing phase (Day 1), I discovered several bugs in the existing implementation. Here is a summary of the issues found, why they occur, and where they live in the codebase.

### 1. `getByStatus` Filter Uses Loose Matching
- **Where it lives:** `src/services/taskService.js` (inside the `getByStatus` function)
- **Why it happens:** The function uses the Javascript `.includes()` method instead of strict equality `===`. This means a partial string match resolves to true. Because of this, if a user filters by `"do"`, the array method `.filter((t) => t.status.includes('do'))` mistakenly returns tasks with statuses `"todo"` and `"done"`, rather than an exact match.
- **Expected Behavior:** `GET /tasks?status=done` should only return tasks where the status is exactly `"done"`.
- **Actual Behavior:** It returns any status that includes the substring.
- **Fix:** Update `t.status.includes(status)` to `t.status === status`.

### 2. `completeTask` Overrides Priority
- **Where it lives:** `src/services/taskService.js` (inside the `completeTask` function)
- **Why it happens:** When generating the updated task object, the code hardcodes `priority: 'medium'` into the spread operator. This blindly overwrites whatever priority the task currently has, forcing it back to medium during completion.
- **Expected Behavior:** Completing a task should update its `status` to `"done"` and set `completedAt`, but retain the existing `priority` of the task.
- **Actual Behavior:** High or low priority tasks are forcibly changed to medium upon completion.
- **Fix:** Remove `priority: 'medium'` from the updated object spread inside `completeTask`.

### 3. Missing Field Validation in `update` Enables Identifier Mutation
- **Where it lives:** `src/services/taskService.js` (inside the `update` function)
- **Why it happens:** The method performs a direct object merge: `{ ...tasks[index], ...fields }`. It implicitly trusts the `fields` object passed from the request body. Because there is no stripping of protected system fields, a malicious user can send `{"id": "new-id", "createdAt": "fake-date"}` in the request body to bypass the system constraints and hijack or corrupt the task identifier.
- **Expected Behavior:** The `PUT /tasks/:id` endpoint should only allow updating mutable fields (`title`, `description`, `status`, `priority`, `dueDate`). 
- **Actual Behavior:** Any field on the task can be overwritten by the user payload.
- **Fix:** Destructure only the permitted fields from the `fields` object before merging (e.g., `{ title, description, status, priority, dueDate } = fields`), or use a validation library to strip unknown keys.

---

**Note:** For Part B of the assignment, I have chosen to fix Bug #1 (`getByStatus`) and Bug #2 (`completeTask`) as they are clear behavioral violations that were explicitly identified by the testing suite.
