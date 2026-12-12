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
  It uses the `tasks` collection and enables automatic timestamps. When a
  task is serialized as JSON, it exposes MongoDB's `_id` as `id` and omits
  `__v`.
- `server/routes/taskroutes.js` implements the create, list, filter, single
  task, update, and delete endpoints. It validates request data and IDs, uses
  Mongoose methods to access MongoDB, and returns JSON with appropriate HTTP
  status codes.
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
2. The app mounts `server/routes/taskroutes.js` at `/api/tasks`. For example,
   the router's `router.post('/')` handler is reached at `POST /api/tasks`.
3. A route reads the request body, URL parameters, or query string, then calls
   a Mongoose method such as `Task.create`, `Task.find`, or `Task.findById`.
4. Mongoose applies the task schema and communicates with MongoDB.
5. The route returns a JSON response and status code. Route errors are passed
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
   PORT=8000
   ```

   Replace the example connection string with the address for your own MongoDB
   instance. `PORT` is optional and defaults to `8000`.

4. Start the server:

   ```sh
   npm run dev
   ```

   Or use `npm start` to start it without the development file watcher. The
   API is available at `http://localhost:8000` with the example configuration.
   The included Postman collection uses port `4000`; to use it unchanged, set
   `PORT=4000` in `.env`.

To check that the server is running, send a GET request to `/`. It responds
with a JSON message indicating that the To-Do List API is running.

## API endpoints

The base URL is `http://localhost:<PORT>/api/tasks`.

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/tasks` | Create a task |
| `GET` | `/api/tasks` | Read all tasks, newest first |
| `GET` | `/api/tasks?completed=true` | Read completed tasks |
| `GET` | `/api/tasks?completed=false` | Read incomplete tasks |
| `GET` | `/api/tasks/:id` | Read one task by its ID |
| `PUT` | `/api/tasks/:id` | Update a task by its ID |
| `DELETE` | `/api/tasks/:id` | Delete a task by its ID |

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

The route checks that `title` is a non-empty string, then `Task.create()` saves
the task. The response is the created task with status `201`. If
`isCompleted` is omitted, the schema supplies `false`.

### Read and filter tasks

`GET /api/tasks` starts with an empty database filter, so it returns every
task. The route sorts the results by `createdAt` in descending order, putting
newer tasks first.

The optional `completed` query parameter filters on the model's `isCompleted`
field. The route accepts only the strings `true` and `false`, converts the
selected value to a Boolean, and passes it to `Task.find()`. Any other value
returns status `400`.

### Read one task by ID

For `GET /api/tasks/:id`, the route checks that the supplied ID has a valid
MongoDB ObjectId format, then calls `Task.findById(id)`. A matching task is
returned with status `200`. An invalid ID or an ID with no matching task
returns status `404`.

### Update a task

Send a `PUT` request to `/api/tasks/:id` with the fields to update in a JSON
body. The route validates the ID and rejects an empty or non-string title if
`title` is included. It calls:

```js
Task.findByIdAndUpdate(id, req.body, {
  new: true,
  runValidators: true
});
```

`new: true` returns the updated task, and `runValidators: true` applies schema
validation. A successful update returns status `200`; if no task matches, the
response is `404`.

### Delete a task

For `DELETE /api/tasks/:id`, the route validates the ID and calls
`Task.findByIdAndDelete(id)`. If a task is deleted, it returns status `200`
with a success message and the ID. If the ID is invalid or no task matches,
it returns status `404`.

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
use `http://localhost:4000`; set `PORT=4000` in the server's `.env`, or change
the request URLs to match the port where the server is running.
