const express = require('express');
const mongoose = require('mongoose');
const Task = require('../model/task');

const router = express.Router();
const allowedFields = new Set(['title', 'description', 'isCompleted', 'dueDate']);

const parseTaskPayload = (body, partial = false) => {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return { error: 'Request body must be a JSON object' };
    }

    const fields = Object.keys(body);
    const unknownField = fields.find((field) => !allowedFields.has(field));
    if (unknownField) {
        return { error: `Unsupported task field: ${unknownField}` };
    }
    if (partial && fields.length === 0) {
        return { error: 'At least one task field must be provided' };
    }
    if (!partial && !Object.hasOwn(body, 'title')) {
        return { error: 'Task title is required' };
    }

    const data = {};
    if (Object.hasOwn(body, 'title')) {
        if (typeof body.title !== 'string' || !body.title.trim()) {
            return { error: 'Task title cannot be empty' };
        }
        if (body.title.trim().length > 100) {
            return { error: 'Task title must not exceed 100 characters' };
        }
        data.title = body.title.trim();
    }
    if (Object.hasOwn(body, 'description')) {
        if (body.description !== null && typeof body.description !== 'string') {
            return { error: 'Task description must be a string' };
        }
        data.description = (body.description || '').trim();
    }
    if (Object.hasOwn(body, 'isCompleted')) {
        if (typeof body.isCompleted !== 'boolean') {
            return { error: 'isCompleted must be a boolean' };
        }
        data.isCompleted = body.isCompleted;
    }
    if (Object.hasOwn(body, 'dueDate')) {
        if (body.dueDate === null || body.dueDate === '') {
            data.dueDate = null;
        } else if (typeof body.dueDate !== 'string' || Number.isNaN(new Date(body.dueDate).getTime())) {
            return { error: 'dueDate must be a valid date or null' };
        } else {
            data.dueDate = new Date(body.dueDate);
        }
    }

    return { data };
};

router.post('/', async (req, res, next) => {
    const parsed = parseTaskPayload(req.body);
    if (parsed.error) {
        return res.status(400).json({ message: parsed.error });
    }

    try {
        const task = await Task.create({ ...parsed.data, user: req.user.sub });
        return res.status(201).json(task);
    } catch (error) {
        if (error.name === 'ValidationError' || error.name === 'CastError') {
            return res.status(400).json({ message: error.message });
        }
        return next(error);
    }
});

router.get('/', async (req, res, next) => {
    try {
        const filter = { user: req.user.sub };
        if (req.query.completed !== undefined) {
            if (req.query.completed !== 'true' && req.query.completed !== 'false') {
                return res.status(400).json({
                    message: 'Invalid query parameter: completed must be true or false'
                });
            }
            filter.isCompleted = req.query.completed === 'true';
        }

        const tasks = await Task.find(filter).sort({ createdAt: -1 });
        return res.status(200).json(tasks);
    } catch (error) {
        return next(error);
    }
});

router.get('/:id', async (req, res, next) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return res.status(404).json({ message: 'Task not found' });
    }

    try {
        const task = await Task.findOne({ _id: req.params.id, user: req.user.sub });
        if (!task) {
            return res.status(404).json({ message: 'Task not found' });
        }
        return res.status(200).json(task);
    } catch (error) {
        return next(error);
    }
});

router.put('/:id', async (req, res, next) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return res.status(404).json({ message: 'Task not found' });
    }

    const parsed = parseTaskPayload(req.body, true);
    if (parsed.error) {
        return res.status(400).json({ message: parsed.error });
    }

    try {
        const task = await Task.findOneAndUpdate(
            { _id: req.params.id, user: req.user.sub },
            { $set: parsed.data },
            { new: true, runValidators: true }
        );
        if (!task) {
            return res.status(404).json({ message: 'Task not found' });
        }
        return res.status(200).json(task);
    } catch (error) {
        if (error.name === 'ValidationError' || error.name === 'CastError') {
            return res.status(400).json({ message: error.message });
        }
        return next(error);
    }
});

router.delete('/:id', async (req, res, next) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return res.status(404).json({ message: 'Task not found' });
    }

    try {
        const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.user.sub });
        if (!task) {
            return res.status(404).json({ message: 'Task not found' });
        }
        return res.status(200).json({
            message: 'Task deleted successfully',
            id: req.params.id
        });
    } catch (error) {
        return next(error);
    }
});

module.exports = router;
