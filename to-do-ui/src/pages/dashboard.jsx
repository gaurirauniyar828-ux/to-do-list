import { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import apiClient from '../api/apiclient';
import { AuthContext } from '../context/AuthContext.js';
import './dashboard.css';

const emptyForm = {
    title: '',
    description: '',
    dueDate: '',
    isCompleted: false
};

const getTaskId = (task) => task.id ?? task._id;

const getErrorMessage = (error) =>
    error.response?.data?.message || error.response?.data?.error || error.message || 'Something went wrong.';

const formatDate = (date) => {
    if (!date) return 'No due date';
    const value = new Date(date);
    if (Number.isNaN(value.getTime())) return 'Invalid due date';
    return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(value);
};

export default function Dashboard() {
    const { logout } = useContext(AuthContext);
    const [tasks, setTasks] = useState([]);
    const [form, setForm] = useState(emptyForm);
    const [editingId, setEditingId] = useState(null);
    const [filter, setFilter] = useState('all');
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [deletingId, setDeletingId] = useState(null);
    const [togglingId, setTogglingId] = useState(null);
    const [error, setError] = useState('');

    const loadTasks = useCallback(async () => {
        try {
            const response = await apiClient.get('/tasks');
            setTasks(Array.isArray(response.data) ? response.data : []);
        } catch (requestError) {
            setError(`Couldn't load your tasks. ${getErrorMessage(requestError)}`);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        let isCurrent = true;
        apiClient.get('/tasks')
            .then((response) => {
                if (isCurrent) setTasks(Array.isArray(response.data) ? response.data : []);
            })
            .catch((requestError) => {
                if (isCurrent) setError(`Couldn't load your tasks. ${getErrorMessage(requestError)}`);
            })
            .finally(() => {
                if (isCurrent) setLoading(false);
            });
        return () => {
            isCurrent = false;
        };
    }, []);

    const visibleTasks = useMemo(() => {
        const query = search.trim().toLowerCase();
        return tasks.filter((task) => {
            const matchesFilter = filter === 'all'
                || (filter === 'active' && !task.isCompleted)
                || (filter === 'completed' && task.isCompleted);
            const matchesSearch = !query
                || task.title?.toLowerCase().includes(query)
                || task.description?.toLowerCase().includes(query);
            return matchesFilter && matchesSearch;
        });
    }, [filter, search, tasks]);

    const completedCount = tasks.filter((task) => task.isCompleted).length;

    const resetForm = () => {
        setForm(emptyForm);
        setEditingId(null);
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError('');
        setSaving(true);
        const payload = {
            title: form.title.trim(),
            description: form.description.trim(),
            isCompleted: form.isCompleted,
            dueDate: form.dueDate
                ? new Date(`${form.dueDate}T12:00:00`).toISOString()
                : null
        };

        try {
            if (editingId) {
                await apiClient.put(`/tasks/${editingId}`, payload);
            } else {
                await apiClient.post('/tasks', payload);
            }
            resetForm();
            await loadTasks();
        } catch (requestError) {
            setError(`Couldn't ${editingId ? 'update' : 'add'} the task. ${getErrorMessage(requestError)}`);
        } finally {
            setSaving(false);
        }
    };

    const startEditing = (task) => {
        const taskDate = task.dueDate ? new Date(task.dueDate) : null;
        setForm({
            title: task.title || '',
            description: task.description || '',
            dueDate: taskDate && !Number.isNaN(taskDate.getTime())
                ? new Date(taskDate.getTime() - taskDate.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
                : '',
            isCompleted: Boolean(task.isCompleted)
        });
        setEditingId(getTaskId(task));
        setError('');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const deleteTask = async (task) => {
        const id = getTaskId(task);
        if (!id || !window.confirm(`Delete "${task.title}"? This can't be undone.`)) return;
        setError('');
        setDeletingId(id);
        try {
            await apiClient.delete(`/tasks/${id}`);
            setTasks((currentTasks) => currentTasks.filter((item) => getTaskId(item) !== id));
            if (editingId === id) resetForm();
        } catch (requestError) {
            setError(`Couldn't delete the task. ${getErrorMessage(requestError)}`);
        } finally {
            setDeletingId(null);
        }
    };

    const toggleCompletion = async (task) => {
        const id = getTaskId(task);
        setError('');
        setTogglingId(id);
        try {
            const response = await apiClient.put(`/tasks/${id}`, {
                isCompleted: !task.isCompleted
            });
            setTasks((currentTasks) => currentTasks.map((item) =>
                getTaskId(item) === id ? response.data : item
            ));
        } catch (requestError) {
            setError(`Couldn't update task status. ${getErrorMessage(requestError)}`);
        } finally {
            setTogglingId(null);
        }
    };

    return (
        <main className="dashboard">
            <div className="dashboard-shell">
                <header className="dashboard-header">
                    <div className="brand">
                        <div className="brand-mark" aria-hidden="true">✓</div>
                        <div>
                            <p className="brand-name">Daymark</p>
                            <p className="brand-caption">Your personal workspace</p>
                        </div>
                    </div>
                    <button className="logout-button" type="button" onClick={logout}>Log out <span aria-hidden="true">↗</span></button>
                </header>

                <section className="welcome-row">
                    <div>
                        <p className="eyebrow">Your dashboard</p>
                        <h1 className="welcome-title">Make today count.</h1>
                        <p className="welcome-copy">A little progress each day adds up to big results.</p>
                    </div>
                    <div className="task-count">{completedCount} of {tasks.length} tasks complete</div>
                </section>

                {error && <p className="notice" role="alert">{error}</p>}

                <div className="dashboard-grid">
                    <section className="panel form-panel" aria-labelledby="form-heading">
                        <h2 className="panel-heading" id="form-heading">{editingId ? 'Edit task' : 'Create a task'}</h2>
                        <p className="panel-subheading">{editingId ? 'Update the details below.' : 'Capture something you want to get done.'}</p>
                        <form className="task-form" onSubmit={handleSubmit}>
                            <label className="field-label" htmlFor="task-title">
                                Task title
                                <input
                                    className="field-input"
                                    id="task-title"
                                    name="title"
                                    type="text"
                                    maxLength={100}
                                    placeholder="e.g. Plan the week"
                                    value={form.title}
                                    onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
                                    required
                                />
                            </label>
                            <label className="field-label" htmlFor="task-description">
                                Description <span>(optional)</span>
                                <textarea
                                    className="field-input"
                                    id="task-description"
                                    name="description"
                                    placeholder="Add a few helpful details..."
                                    value={form.description}
                                    onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
                                />
                            </label>
                            <label className="field-label" htmlFor="task-due-date">
                                Due date <span>(optional)</span>
                                <input
                                    className="field-input"
                                    id="task-due-date"
                                    name="dueDate"
                                    type="date"
                                    value={form.dueDate}
                                    onChange={(event) => setForm((current) => ({ ...current, dueDate: event.target.value }))}
                                />
                            </label>
                            <label className="completion-check">
                                <input
                                    type="checkbox"
                                    checked={form.isCompleted}
                                    onChange={(event) => setForm((current) => ({ ...current, isCompleted: event.target.checked }))}
                                />
                                Mark as completed
                            </label>
                            <div className="form-actions">
                                <button className="primary-button" type="submit" disabled={saving}>
                                    {saving ? 'Saving...' : editingId ? 'Save changes' : 'Add task'}
                                </button>
                                {editingId && <button className="secondary-button" type="button" onClick={resetForm}>Cancel</button>}
                            </div>
                        </form>
                    </section>

                    <section className="panel tasks-panel" aria-labelledby="tasks-heading">
                        <div className="tasks-toolbar">
                            <div>
                                <h2 className="tasks-title" id="tasks-heading">Your tasks</h2>
                                <p className="task-total">{tasks.length} {tasks.length === 1 ? 'task' : 'tasks'} in your list</p>
                            </div>
                            <input
                                className="field-input search-input"
                                type="search"
                                aria-label="Search tasks"
                                placeholder="Search tasks..."
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                            />
                        </div>
                        <div className="filter-row" aria-label="Filter tasks">
                            {[
                                ['all', 'All tasks'],
                                ['active', 'Active'],
                                ['completed', 'Completed']
                            ].map(([value, label]) => (
                                <button
                                    className={`filter-button${filter === value ? ' active' : ''}`}
                                    key={value}
                                    type="button"
                                    aria-pressed={filter === value}
                                    onClick={() => setFilter(value)}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>

                        <div className="task-list" aria-busy={loading}>
                            {loading ? (
                                Array.from({ length: 6 }, (_, index) => (
                                    <div className="task-skeleton" key={index} aria-hidden="true">
                                        <span className="skeleton-line skeleton-title" />
                                        <span className="skeleton-line skeleton-description" />
                                        <span className="skeleton-line skeleton-description short" />
                                        <span className="skeleton-line skeleton-footer" />
                                    </div>
                                ))
                            ) : visibleTasks.length ? visibleTasks.map((task) => {
                                const id = getTaskId(task);
                                return (
                                    <article className={`task-card${task.isCompleted ? ' completed' : ''}`} key={id}>
                                        <div className="task-card-top">
                                            <h3 className="task-card-title">{task.title}</h3>
                                            <span className={`status-pill${task.isCompleted ? ' done' : ''}`}>
                                                {task.isCompleted ? 'Done' : 'Active'}
                                            </span>
                                        </div>
                                        <p className={`task-description${task.description ? '' : ' empty'}`}>
                                            {task.description || 'No description added'}
                                        </p>
                                        <div className="task-card-footer">
                                            <span className="due-date">{task.dueDate ? `Due ${formatDate(task.dueDate)}` : 'No due date'}</span>
                                            <div className="card-actions">
                                                <button
                                                    className="icon-button completion-toggle"
                                                    type="button"
                                                    aria-pressed={Boolean(task.isCompleted)}
                                                    aria-label={task.isCompleted ? `Mark ${task.title} active` : `Mark ${task.title} completed`}
                                                    onClick={() => toggleCompletion(task)}
                                                    disabled={togglingId === id}
                                                >
                                                    {togglingId === id ? 'Saving...' : task.isCompleted ? 'Undo' : 'Complete'}
                                                </button>
                                                <button className="icon-button" type="button" onClick={() => startEditing(task)} aria-label={`Edit ${task.title}`}>Edit</button>
                                                <button
                                                    className="icon-button delete"
                                                    type="button"
                                                    onClick={() => deleteTask(task)}
                                                    disabled={deletingId === id}
                                                    aria-label={`Delete ${task.title}`}
                                                >
                                                    {deletingId === id ? 'Deleting...' : 'Delete'}
                                                </button>
                                            </div>
                                        </div>
                                    </article>
                                );
                            }) : (
                                <div className="empty-state">
                                    <div className="empty-icon" aria-hidden="true">✦</div>
                                    <p className="empty-title">{tasks.length ? 'No matching tasks' : 'A fresh start'}</p>
                                    <p className="empty-copy">
                                        {tasks.length ? 'Try another search or filter.' : 'Add your first task using the form.'}
                                    </p>
                                </div>
                            )}
                        </div>
                    </section>
                </div>
            </div>
        </main>
    );
}