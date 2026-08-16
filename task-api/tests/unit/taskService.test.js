const taskService = require('../../src/services/taskService');

describe('taskService', () => {
  beforeEach(() => {
    taskService._reset();
  });

  describe('create', () => {
    it('should create a new task with default values', () => {
      const task = taskService.create({ title: 'Test Task' });
      expect(task).toHaveProperty('id');
      expect(task.title).toBe('Test Task');
      expect(task.description).toBe('');
      expect(task.status).toBe('todo');
      expect(task.priority).toBe('medium');
      expect(task.dueDate).toBeNull();
      expect(task.completedAt).toBeNull();
      expect(task).toHaveProperty('createdAt');
    });

    it('should create a new task with provided values', () => {
      const task = taskService.create({
        title: 'Custom Task',
        description: 'Desc',
        status: 'in_progress',
        priority: 'high',
        dueDate: '2026-01-01T00:00:00.000Z'
      });
      expect(task.title).toBe('Custom Task');
      expect(task.description).toBe('Desc');
      expect(task.status).toBe('in_progress');
      expect(task.priority).toBe('high');
      expect(task.dueDate).toBe('2026-01-01T00:00:00.000Z');
    });
  });

  describe('getAll', () => {
    it('should return empty array when no tasks exist', () => {
      expect(taskService.getAll()).toEqual([]);
    });

    it('should return all created tasks', () => {
      taskService.create({ title: 'Task 1' });
      taskService.create({ title: 'Task 2' });
      const tasks = taskService.getAll();
      expect(tasks.length).toBe(2);
    });
  });

  describe('findById', () => {
    it('should return undefined for non-existent id', () => {
      expect(taskService.findById('not-found')).toBeUndefined();
    });

    it('should return the correct task by id', () => {
      const created = taskService.create({ title: 'Find Me' });
      const found = taskService.findById(created.id);
      expect(found).toEqual(created);
    });
  });

  describe('getByStatus', () => {
    it('should return tasks matching the status', () => {
      taskService.create({ title: 'Task 1', status: 'todo' });
      taskService.create({ title: 'Task 2', status: 'in_progress' });
      taskService.create({ title: 'Task 3', status: 'todo' });
      
      const todos = taskService.getByStatus('todo');
      expect(todos.length).toBe(2);
      expect(todos.every(t => t.status === 'todo')).toBe(true);
    });
  });

  describe('getPaginated', () => {
    it('should return correctly paginated tasks', () => {
      for (let i = 0; i < 5; i++) {
        taskService.create({ title: `Task ${i}` });
      }
      
      const page0 = taskService.getPaginated(0, 2);
      expect(page0.length).toBe(2);
      expect(page0[0].title).toBe('Task 0');
      
      const page1 = taskService.getPaginated(1, 2);
      expect(page1.length).toBe(2);
      expect(page1[0].title).toBe('Task 2');
    });
  });

  describe('getStats', () => {
    it('should return counts of tasks by status and overdue count', () => {
      taskService.create({ title: 'Task 1', status: 'todo' });
      taskService.create({ title: 'Task 2', status: 'in_progress' });
      taskService.create({ title: 'Task 3', status: 'done' });
      
      // create overdue task
      const pastDate = new Date(Date.now() - 100000).toISOString();
      taskService.create({ title: 'Overdue Task', status: 'todo', dueDate: pastDate });
      
      const stats = taskService.getStats();
      expect(stats.todo).toBe(2);
      expect(stats.in_progress).toBe(1);
      expect(stats.done).toBe(1);
      expect(stats.overdue).toBe(1);
    });
  });

  describe('update', () => {
    it('should return null if task not found', () => {
      expect(taskService.update('invalid-id', { title: 'New' })).toBeNull();
    });

    it('should update the specified fields of a task', () => {
      const task = taskService.create({ title: 'Old Title' });
      const updated = taskService.update(task.id, { title: 'New Title', priority: 'high' });
      expect(updated.title).toBe('New Title');
      expect(updated.priority).toBe('high');
      expect(updated.status).toBe('todo'); // unchanged
    });
  });

  describe('remove', () => {
    it('should return false if task not found', () => {
      expect(taskService.remove('invalid-id')).toBe(false);
    });

    it('should remove the task and return true', () => {
      const task = taskService.create({ title: 'To be removed' });
      const result = taskService.remove(task.id);
      expect(result).toBe(true);
      expect(taskService.getAll().length).toBe(0);
    });
  });

  describe('completeTask', () => {
    it('should return null if task not found', () => {
      expect(taskService.completeTask('invalid-id')).toBeNull();
    });

    it('should mark a task as complete', () => {
      const task = taskService.create({ title: 'To Complete', priority: 'high' });
      const completed = taskService.completeTask(task.id);
      expect(completed.status).toBe('done');
      expect(completed.completedAt).not.toBeNull();
      // Asserts the priority override bug is fixed.
      expect(completed.priority).toBe('high');
    });
  });

  describe('assignTask', () => {
    it('should return null if task not found', () => {
      expect(taskService.assignTask('invalid-id', 'John Doe')).toBeNull();
    });

    it('should assign a task to a user', () => {
      const task = taskService.create({ title: 'Task to assign' });
      const assigned = taskService.assignTask(task.id, 'John Doe');
      expect(assigned.assignee).toBe('John Doe');
    });

    it('should unassign a task when assignee is empty string', () => {
      const task = taskService.create({ title: 'Task to unassign' });
      taskService.assignTask(task.id, 'John Doe');
      const unassigned = taskService.assignTask(task.id, '');
      expect(unassigned.assignee).toBeNull();
    });
  });
});
