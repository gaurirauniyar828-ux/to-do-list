const express = require('express');
const mongoose = require('mongoose');
const Task = require('../model/task');

const router = express.Router();

// 1. CREATE (POST /api/tasks)
router.post('/', async (req, res, next) => {
    try {
        const { title, description, isCompleted, dueDate } = req.body;

        if (!title || typeof title !== 'string' || title.trim().length === 0) {
            return res.status(400).json({
                message: 'Validation failed: Task title is required'
            });
        }

        const task = await Task.create({
            title,
            description,
            isCompleted,
            dueDate
        });

        res.status(201).json(task);
    } catch (error) {
        if (error.name === 'ValidationError' || error.name === 'CastError') {
            return res.status(400).json({ message: error.message });
        }
        next(error);
    }
});

// 2. READ ALL (GET /api/tasks & GET /api/tasks?completed=true|false)
router.get('/', async (req, res, next) => {
    try {
        const filter = {};

        if (req.query.completed !== undefined) {
            if (req.query.completed !== 'true' && req.query.completed !== 'false') {
                return res.status(400).json({
                    message: 'Invalid query parameter: completed must be true or false'
                });
            }
            filter.isCompleted = req.query.completed === 'true';
        }

        const tasks = await Task.find(filter).sort({ createdAt: -1 });
        res.status(200).json(tasks);
    } catch (error) {
        next(error);
    }
});

// 3. READ INDIVIDUAL (GET /api/tasks/:id)
router.get('/:id', async (req, res, next) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(404).json({ message: 'Task not found' });
        }

        const task = await Task.findById(req.params.id);

        if (!task) {
            return res.status(404).json({ message: 'Task not found' });
        }

        res.status(200).json(task);
    } catch (error) {
        next(error);
    }
});

// 4. UPDATE (PUT /api/tasks/:id)
router.put('/:id', async (req, res, next) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(404).json({ message: 'Task not found' });
        }

        if (req.body.title !== undefined && (typeof req.body.title !== 'string' || req.body.title.trim().length === 0)) {
            return res.status(400).json({
                message: 'Validation failed: Task title cannot be empty'
            });
        }

        const updatedTask = await Task.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );

        if (!updatedTask) {
            return res.status(404).json({ message: 'Task not found' });
        }

        res.status(200).json(updatedTask);
    } catch (error) {
        if (error.name === 'ValidationError' || error.name === 'CastError') {
            return res.status(400).json({ message: error.message });
        }
        next(error);
    }
});

// 5. DELETE (DELETE /api/tasks/:id)
router.delete('/:id', async (req, res, next) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(404).json({ message: 'Task not found' });
        }

        const deletedTask = await Task.findByIdAndDelete(req.params.id);

        if (!deletedTask) {
            return res.status(404).json({ message: 'Task not found' });
        }

        res.status(200).json({
            message: 'Task deleted successfully',
            id: req.params.id
        });
    } catch (error) {
        next(error);
    }
});

module.exports = router;