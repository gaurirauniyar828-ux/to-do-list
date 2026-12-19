# To-Do List API

A REST API for creating and managing to-do tasks. The server is built with
Node.js and Express, and uses Mongoose to store and retrieve tasks in MongoDB.
The included Postman collection can be used to try the endpoints.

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

## How a request works

1. `server/index.js` loads the environment variables and creates the Express
   app. `express.json()` parses incoming JSON request bodies, and CORS is
   enabled for cross-origin requests.
2. The app mounts `server/routes/authRouter.js` at `/api/auth` for account
   signup, login, session checks, and logout, and mounts
   `server/routes/taskroutes.js` at `/api/tasks`.
3. Login sets an HttpOnly JWT cookie. The browser sends it with credentialed
   API requests, and the auth middleware verifies it before task routes run.
4. A route reads the request body, URL parameters, or query string, then calls
   a Mongoose method such as `Task.create`, `Task.find`, or `Task.findById`.
5. Mongoose applies the relevant schema and communicates with MongoDB.
6. The route returns a JSON response and status code. Route errors are passed
   to Express's error handler; malformed JSON gets a `400` response and other
   unexpected errors get a `500` response.

## Setup and run

You need Node.js and access to a MongoDB database.

1. Open a terminal in the `server` directory:

   ```sh
   cd server
   ```

2. Install the dependencies:

   ```sh
   npm install
   ```

3. Create a local `server/.env` file with your MongoDB connection string. For
   example:

   ```env
   MONGO_URI=mongodb://127.0.0.1:27017/todo-list
   JWT_SECRET=replace-with-a-long-random-secret
   PORT=4000
   FRONTEND_ORIGIN=http://localhost:5173
   COOKIE_SAME_SITE=lax
   ```

   Replace the example connection string with the address for your own MongoDB
   instance and set `JWT_SECRET` to a private random value. `PORT` defaults to
   `8000`; `FRONTEND_ORIGIN` defaults to local Vite origins.

4. Start the server:

   ```sh
   npm run dev
   ```

   Or use `npm start` to start it without the development file watcher. The
   API is available at `http://localhost:4000` with the example configuration.

   Startup logs `MongoDB Connected` only after a successful database
   connection. Confirm the API responds with:

   ```sh
   curl http://localhost:4000/
   ```

   The response should be `200` with a message that the API is running.

5. To run the frontend, open a second terminal:

   ```sh
   cd to-do-ui
   npm install
   npm run dev
   ```

   The frontend defaults to `http://localhost:4000/api`. Set
   `VITE_API_BASE_URL` in `to-do-ui/.env.local` if the API uses another URL.

6. If upgrading a database that already contains unowned tasks, assign them
   once to the account that should own them:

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
