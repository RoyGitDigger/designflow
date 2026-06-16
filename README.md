# DesignFlow

A collaborative platform for managing design assets through structured approval workflows. Built for teams who deal with a lot of design files and need a clear way to track what's been reviewed, what's approved, and what still needs work.

---

## What this is

DesignFlow is a web application where design teams can upload assets, move them through a review process, leave comments, and get notified when something changes. The whole idea came from a real problem — when you're working across multiple teams on hundreds of design files, things get messy fast. Files go missing, nobody knows if something got approved or not, and feedback is scattered across emails and chat messages.

This project tries to solve that by giving teams one place where assets live, and a clear workflow that everybody follows.

---

## What it does

When you upload a design file, it starts as a Draft. From there it can move to In Review, and then either get Approved or Rejected. If its approved, it can be archived when its done. Every time the status changes, notifications go out to the team.

The platform supports multiple roles:

- Designer — can upload files and submit drafts for review
- Reviewer — can approve or reject assets that are in review
- Admin — can do everything

You can switch between these roles in the app itself, which makes it easy to see how the interface changes depending on who you are.

---

## Features

**Dashboard**
Shows all your design assets in a grid with their current status. You can filter by Draft, In Review, Approved, or Archived. Each card shows a 3D interactive preview, the asset name, a short description, and which team it belongs to.

**Asset Detail Page**
When you open an asset, you get a 3D sneaker visualizer with six different colorway options you can switch between in real time. The 3D model updates instantly when you select a different colorway. On the right side there is a workflow timeline that shows where the asset currently is in the approval process, and action buttons that appear based on your current role. Below all that is a comment section where team members can leave feedback.

**Upload Page**
Drag and drop files or click to browse. Fill in the asset name, pick a team, write a description, and add some tags. Once submitted, it lands in the dashboard as a Draft.

**Notifications**
Everytime an asset changes status or someone posts a comment, a notification gets created. The backend pushes these in real time via WebSocket.

**Real-time workflow logs**
When you trigger a workflow transition, a terminal-style panel appears showing the simulated AWS event flow — Step Functions, DynamoDB updates, SNS publish, SQS queue. Its mostly there to show how the backend is designed, but it looks pretty cool too.

---

## Tech stack

**Frontend**
- React 18 with TypeScript
- Vite for the dev server and bundling
- React Three Fiber and Drei for the 3D visuals
- Framer Motion for animations
- Zustand for state management
- React Query for data fetching and caching
- React Router for navigation

**Micro Frontend**
- Vue 3 notification center built as a separate app
- Exposed via Module Federation using vite-plugin-federation
- Mounted into the React shell through a framework-agnostic mount function
- In dev mode the Vue MFE is stubbed out with a local mock so things dont break

**Backend**
- Node.js with Express
- WebSocket server for real-time push events
- Multer for file uploads
- In-memory data store that simulates DynamoDB tables
- API routes that simulate AWS Step Functions, SNS, and SQS behavior in the logs

---

## Project structure

```
designflow/
  backend/
    mock-server/        Express API + WebSocket server
  frontend/
    react-app/          Main React shell (host)
      src/
        components/     Layout, Header, Sidebar
        pages/          Dashboard, AssetDetail, Upload
        store/          Zustand store
        lib/            Axios API client
        types/          Shared TypeScript interfaces
    vue-mfe/            Vue 3 notification center (remote)
  package.json          Root workspace config
```

---

## Running it locally

You need Node.js 18 or above.

Install dependencies from the root:

```bash
npm install
```

Then start all three services. Each one needs its own terminal:

```bash
# Backend API (port 3000)
npm run dev:backend

# Vue MFE (port 5001)
npm run preview --workspace=frontend/vue-mfe

# React app (port 5000)
npm run dev --workspace=frontend/react-app
```

Open http://localhost:5000 in your browser.

The Vue MFE only works fully when you do a production build. In dev mode the notification center falls back to a local mock automatically, so you dont need to worry about that.

---

## API endpoints

```
GET    /                         Health check
GET    /assets                   List all assets (supports ?status, ?team, ?q)
GET    /assets/:id               Get single asset
POST   /assets/upload            Upload a new asset (multipart/form-data)
PATCH  /assets/:id               Update asset status
GET    /assets/:id/comments      Get comments for an asset
POST   /assets/:id/comments      Post a comment
GET    /notifications            Get all notifications
PATCH  /notifications/:id/read   Mark notification as read
```

WebSocket at ws://localhost:3000 — broadcasts notification events when asset status changes or comments are posted.

---

## Tests

```bash
npm test
```

There are unit tests for the core React components. The federation module is mocked out during tests so the suite runs without needing the Vue MFE server running.

---

## Notes

This project was built as a portfolio piece to demonstrate how you might architect a real design asset management system with proper workflow states, role-based access, real-time events, and a micro-frontend setup. The backend is a mock — it uses in-memory storage so data resets on every restart. Thats intentional for demo purposes.

The 3D sneaker in the asset detail page is built entirely from primitive geometries in Three.js. No external 3D model files needed.

If you're looking at this for a screener or interview context, the parts worth paying attention to are: the micro-frontend architecture, the role-based workflow logic, the WebSocket event pipeline, and the module federation setup with the dev-mode fallback.

---

## License

MIT
