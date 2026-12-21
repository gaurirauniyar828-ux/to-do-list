# To-Do List

A full-stack task manager with a React and Vite frontend and a Node.js,
Express, and MongoDB backend. Users can create an account, sign in, and manage
their own tasks, including descriptions, due dates, and completion status.

## Features

- Sign up with a username, email address, and password; sign in with either
  username or email.
- Authenticate with a JWT stored in an HttpOnly cookie.
- Create, view, update, complete, and delete tasks.
- Search and filter tasks in the dashboard.
- Keep each user's task data scoped to their account.
- Use the REST API directly or try its endpoints with the included Postman
  collection.

## Technology

- **Frontend:** React, Vite, React Router, Axios
- **Backend:** Node.js, Express, Mongoose, MongoDB
- **Authentication:** JWT and bcrypt

## What a task contains

Each task has:

| Field | Type | Description |
| --- | --- | --- |
| `id` | string | MongoDB document ID returned by the API |
| `title` | string | Required task name; trimmed and limited to 100 characters |
| `description` | string | Optional details; trimmed |
| `isCompleted` | boolean | Whether the task is complete; defaults to `false` |
| `dueDate` | date | Optional due date |
| `createdAt` | date | Automatically recorded creation time |
| `updatedAt` | date | Automatically recorded update time |

## Project files

- `to-do-ui/` contains the React application. Its API client is in
  `to-do-ui/src/api/apiclient.js`, authentication state is managed in
  `to-do-ui/src/context/`, and the login, signup, and dashboard pages are in
  `to-do-ui/src/pages/`.
- `server/index.js` creates the Express application, loads environment
  variables, enables CORS and JSON request parsing, registers the task routes,
  and starts the server after connecting to MongoDB. It also provides a
  health-check route at `/` and handles malformed JSON and unexpected errors.
- `server/config/db.js` connects Mongoose to the MongoDB address in
  `MONGO_URI`. If the connection fails, it logs the error and exits instead
  of starting an API that cannot access its database.
- `server/model/task.js` defines the task schema and its validation/defaults.
  It uses the `tasks` collection, associates each task with its owner, and
  enables automatic timestamps. When serialized, it exposes MongoDB's `_id`
  as `id` and omits `__v`.
- `server/model/user.js` stores normalized usernames and email addresses with
  password hashes. Plain-text passwords are never stored.
- `server/routes/authRouter.js` implements account signup and login. Login
  sets a signed JWT in an HttpOnly cookie, and
  `server/middleware/auth.js` checks that cookie on protected API requests.
- `server/routes/taskroutes.js` implements the create, list, filter, single
  task, update, and delete endpoints. It validates request data and IDs, uses
  Mongoose methods scoped to the authenticated owner, and returns JSON with
  appropriate HTTP status codes.
- `server/scripts/assignUnownedTasks.js` migrates existing tasks without an
  owner to a specified account. Run it once when upgrading an existing
  database.
- `server/to-do list.postman_collection1.json` is a Postman collection with
  example requests for the API.
- `server/package.json` describes the server dependencies and the `start` and
  `dev` scripts. `server/package-lock.json` records the installed dependency
  versions.
- `.gitignore` excludes `node_modules` and environment files. The `.env` file
  is local configuration and should not be committed or shared.

## Authentication and request flow

1. The frontend checks the current session with `GET /api/auth/me` when it
   starts. The dashboard is shown only when the session is authenticated.
2. Signup creates an account. The frontend then signs in with the new account.
   Login verifies the password and sets a one-day JWT in an HttpOnly cookie.
3. Axios sends requests with browser credentials enabled. The backend verifies
   the cookie before serving task routes. The token is not stored in
   JavaScript-readable local storage.
4. Task routes validate input and scope database operations to the signed-in
   user's account. MongoDB stores the task records.
5. The frontend reports request errors and updates task state after successful
   API responses.

## Setup and run

You need Node.js, npm, and access to a MongoDB database (local or hosted).
Run the frontend and backend in separate terminals from the project root.

### 1. Configure and start the backend

Create a local `server/.env` file:

```env
MONGO_URI=mongodb://127.0.0.1:27017/todo-list
JWT_SECRET=replace-with-a-long-random-secret
PORT=4000
FRONTEND_ORIGIN=http://localhost:5173
COOKIE_SAME_SITE=lax
```

Use your own MongoDB connection string and a long, random, private JWT secret.
The `.env` file contains secrets and must not be committed. The backend reads
`MONGO_URI`, `JWT_SECRET`, `PORT`, `FRONTEND_ORIGIN`, and
`COOKIE_SAME_SITE`. `PORT` defaults to `8000`; `FRONTEND_ORIGIN` defaults to
the local Vite origins `http://localhost:5173` and
`http://127.0.0.1:5173`.

From the project root, install backend dependencies and start the server:

```sh
cd server
npm install
npm run dev
```

For a non-watching start, use `npm start`. The server waits for a successful
MongoDB connection before listening. With the example `PORT=4000`, check the
health endpoint at `http://localhost:4000/`:

```sh
curl http://localhost:4000/
```

The server defaults to port `8000` if `PORT` is not set. The frontend's
default API URL uses port `4000`, so either set the backend `PORT=4000` as
above or configure the frontend API URL to match the backend.

### 2. Start the frontend

In a second terminal, from the project root:

```sh
cd to-do-ui
npm install
npm run dev
```

The development server prints the local frontend URL (normally
`http://localhost:5173`). By default, the frontend sends API requests to
`http://<current-hostname>:4000/api`. To use another API URL, set
`VITE_API_BASE_URL` in `to-do-ui/.env.local`, for example:

```env
VITE_API_BASE_URL=http://localhost:8000/api
```

For deployments, configure `FRONTEND_ORIGIN` to the frontend's exact origin
and `VITE_API_BASE_URL` to the backend API URL. If the frontend and backend
are on different sites, configure cookies appropriately; `SameSite=None`
requires secure cookies over HTTPS.

### Optional: assign existing unowned tasks

Only for a database containing legacy tasks without an owner, run this once
with the username that should own them:

```sh
cd server
npm run migrate:unowned-tasks -- your-username
```

## API endpoints

The base URL is `http://localhost:<PORT>/api/tasks`.

### Authentication

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/signup` | Create an account with `username`, `email`, and `password` |
| `POST` | `/api/auth/login` | Log in with `identifier` (username or email) and `password` |
| `GET` | `/api/auth/me` | Validate the current session |
| `POST` | `/api/auth/logout` | Clear the session cookie |

Passwords must be at least 8 characters. Signup returns `201` when the account
is created. Login sets the JWT as an HttpOnly cookie. The frontend keeps the
token out of JavaScript storage and includes credentials on API requests.

### Tasks

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/tasks` | Create a task for the signed-in user |
| `GET` | `/api/tasks` | Read the signed-in user's tasks, newest first |
| `GET` | `/api/tasks?completed=true` | Read the user's completed tasks |
| `GET` | `/api/tasks?completed=false` | Read the user's incomplete tasks |
| `GET` | `/api/tasks/:id` | Read one owned task by its ID |
| `PUT` | `/api/tasks/:id` | Update an owned task by its ID |
| `DELETE` | `/api/tasks/:id` | Delete an owned task by its ID |

### Create a task

Send a `POST` request with a JSON body:

```json
{
  "title": "Finish the assignment",
  "description": "Review the API",
  "isCompleted": false,
  "dueDate": "2026-12-25T00:00:00.000Z"
}
```

The route validates the title and supported fields, then `Task.create()` saves
the task for the signed-in user. The response is the created task with status
`201`. If `isCompleted` is omitted, the schema supplies `false`.

### Read and filter tasks

`GET /api/tasks` returns tasks owned by the signed-in user. The route sorts
results by `createdAt` in descending order, putting newer tasks first.

The optional `completed` query parameter filters on the model's `isCompleted`
field. The route accepts only the strings `true` and `false`, converts the
selected value to a Boolean, and passes it to `Task.find()`. Any other value
returns status `400`.

### Read one task by ID

For `GET /api/tasks/:id`, the route checks that the supplied ID has a valid
MongoDB ObjectId format, then finds it by both ID and owner. A matching task
is returned with status `200`. An invalid ID or a task not owned by the
current user returns status `404`.

### Update a task

Send a `PUT` request to `/api/tasks/:id` with the fields to update in a JSON
body. The route validates the ID and fields and only updates a task owned by
the signed-in user. It calls:

```js
Task.findOneAndUpdate({ _id: id, user: req.user.sub }, { $set: updates }, {
  new: true,
  runValidators: true
});
```

The route builds `updates` from the validated task fields. `new: true` returns
the updated task, and `runValidators: true` applies schema validation. A
successful update returns status `200`; if no owned task matches, the response
is `404`.

### Delete a task

For `DELETE /api/tasks/:id`, the route validates the ID and deletes only a
task owned by the signed-in user. If a task is deleted, it returns status
`200` with a success message and the ID. If the ID is invalid or no owned task
matches, it returns status `404`.

## Validation and error responses

- A missing or blank title when creating a task returns status `400`.
- A blank or non-string title supplied for an update returns status `400`.
- Invalid completion filter values return status `400`.
- Invalid task IDs and tasks that do not exist return status `404`.
- Mongoose validation and cast errors during create or update return status
  `400`.
- Malformed JSON is handled by the application error middleware and returns
  status `400`. Other unexpected errors are logged and return status `500`.

## Testing with Postman

Import `server/to-do list.postman_collection1.json` into Postman. The
collection includes example requests for listing tasks, filtering by
completion, getting a task by ID, creating, updating, and deleting. Its URLs
use `http://localhost:4000`. Log in first so the Postman cookie jar receives
the session cookie; task requests are scoped to that account.
