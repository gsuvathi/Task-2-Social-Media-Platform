# ConnectSpace Social Media Platform

A mini social networking application with profiles, posts, comments, likes and follow/unfollow functionality.

## Features
- Responsive HTML, CSS and JavaScript frontend
- Node.js + Express REST API
- MongoDB database using Mongoose
- JWT authentication and bcrypt password hashing
- Protected user actions

## Requirements
- Node.js 18 or newer
- MongoDB Community Server running locally, or a MongoDB Atlas connection string

## Run locally
1. Open this project folder in VS Code.
2. Install dependencies: `npm install`
3. Copy `.env.example` to `.env`.
4. Set `MONGO_URI` and change `JWT_SECRET` in `.env`.
5. Start the app: `npm run dev`
6. Open `http://localhost:5000`.

## GitHub
Create a separate repository for this project and push the complete folder, excluding `node_modules` and `.env`.

## API
See the route definitions in `routes/api.js`. All protected endpoints require:
`Authorization: Bearer YOUR_TOKEN`

## Note
This is an internship learning project. Add your own test data, test each flow locally, and customize the UI before submitting.
