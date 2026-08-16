const request = require('supertest');
const app = require('../../src/app');
const taskService = require('../../src/services/taskService');

describe('Tasks API', () => {
  beforeEach(() => {
    taskService._reset();
  });

  describe('POST /tasks', () => {
    it('should create a task when valid data is provided', async () => {
      const response = await request(app)
        .post('/tasks')
        .send({ title: 'New Integration Task', priority: 'high' });

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('id');
      expect(response.body.title).toBe('New Integration Task');
      expect(response.body.priority).toBe('high');
    });

    it('should return 400 if title is missing or empty', async () => {
      const response = await request(app).post('/tasks').send({ title: '' });
      expect(response.status).toBe(400);
      expect(response.body.error).toBe('title is required and must be a non-empty string');
    });

    it('should return 400 if status is invalid', async () => {
      const response = await request(app)
        .post('/tasks')
        .send({ title: 'Test', status: 'invalid' });
      expect(response.status).toBe(400);
      expect(response.body.error).toMatch(/status must be one of/);
    });
  });

  describe('GET /tasks', () => {
    it('should return an empty array if no tasks', async () => {
      const response = await request(app).get('/tasks');
      expect(response.status).toBe(200);
      expect(response.body).toEqual([]);
    });

    it('should return all tasks', async () => {
      taskService.create({ title: 'Task 1' });
      taskService.create({ title: 'Task 2' });
      
      const response = await request(app).get('/tasks');
      expect(response.status).toBe(200);
      expect(response.body.length).toBe(2);
    });

    it('should filter tasks by status', async () => {
      taskService.create({ title: 'Task 1', status: 'todo' });
      taskService.create({ title: 'Task 2', status: 'in_progress' });
      taskService.create({ title: 'Task 3', status: 'todo' });

      const response = await request(app).get('/tasks?status=todo');
      expect(response.status).toBe(200);
      expect(response.body.length).toBe(2);
    });

    it('should paginate tasks', async () => {
      for (let i = 0; i < 5; i++) {
        taskService.create({ title: `Task ${i}` });
      }

      const response = await request(app).get('/tasks?page=1&limit=2');
      expect(response.status).toBe(200);
      expect(response.body.length).toBe(2);
      expect(response.body[0].title).toBe('Task 2');
    });
  });

  describe('GET /tasks/stats', () => {
    it('should return task statistics', async () => {
      taskService.create({ title: 'T1', status: 'todo' });
      taskService.create({ title: 'T2', status: 'in_progress' });
      taskService.create({ title: 'T3', status: 'done' });
      taskService.create({ title: 'T4', status: 'todo', dueDate: '2000-01-01T00:00:00Z' });

      const response = await request(app).get('/tasks/stats');
      expect(response.status).toBe(200);
      expect(response.body.todo).toBe(2);
      expect(response.body.in_progress).toBe(1);
      expect(response.body.done).toBe(1);
      expect(response.body.overdue).toBe(1);
    });
  });

  describe('PUT /tasks/:id', () => {
    it('should update a valid task', async () => {
      const task = taskService.create({ title: 'Original' });
      const response = await request(app)
        .put(`/tasks/${task.id}`)
        .send({ title: 'Updated Title', priority: 'high' });

      expect(response.status).toBe(200);
      expect(response.body.title).toBe('Updated Title');
      expect(response.body.priority).toBe('high');
    });

    it('should return 404 for a non-existent task', async () => {
      const response = await request(app).put('/tasks/invalid').send({ title: 'Updated' });
      expect(response.status).toBe(404);
    });

    it('should return 400 if validation fails', async () => {
      const task = taskService.create({ title: 'Task' });
      const response = await request(app).put(`/tasks/${task.id}`).send({ title: '' });
      expect(response.status).toBe(400);
    });
  });

  describe('DELETE /tasks/:id', () => {
    it('should delete a valid task', async () => {
      const task = taskService.create({ title: 'Task to delete' });
      const response = await request(app).delete(`/tasks/${task.id}`);
      expect(response.status).toBe(204);
      expect(taskService.findById(task.id)).toBeUndefined();
    });

    it('should return 404 for a non-existent task', async () => {
      const response = await request(app).delete('/tasks/invalid');
      expect(response.status).toBe(404);
    });
  });

  describe('PATCH /tasks/:id/complete', () => {
    it('should mark a task as complete', async () => {
      const task = taskService.create({ title: 'Finish me' });
      const response = await request(app).patch(`/tasks/${task.id}/complete`);
      expect(response.status).toBe(200);
      expect(response.body.status).toBe('done');
      expect(response.body.completedAt).not.toBeNull();
    });

    it('should return 404 for a non-existent task', async () => {
      const response = await request(app).patch('/tasks/invalid/complete');
      expect(response.status).toBe(404);
    });
  });

  describe('PATCH /tasks/:id/assign', () => {
    it('should assign a task to a user', async () => {
      const task = taskService.create({ title: 'Unassigned task' });
      const response = await request(app)
        .patch(`/tasks/${task.id}/assign`)
        .send({ assignee: 'Jane Doe' });
        
      expect(response.status).toBe(200);
      expect(response.body.assignee).toBe('Jane Doe');
    });

    it('should return 400 if assignee is missing', async () => {
      const task = taskService.create({ title: 'Task' });
      const response = await request(app)
        .patch(`/tasks/${task.id}/assign`)
        .send({});
      
      expect(response.status).toBe(400);
      expect(response.body.error).toBe('assignee is required and must be a string');
    });

    it('should return 404 for non-existent task', async () => {
      const response = await request(app)
        .patch('/tasks/invalid/assign')
        .send({ assignee: 'Jane Doe' });
      
      expect(response.status).toBe(404);
    });
  });
});
