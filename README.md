# TutorLink

A comprehensive student-tutor web application built with Next.js, Firebase Firestore, and Google Books API.

## Features

### For Students
- Browse and find active tutors
- Send tutor requests with optional messages
- Real-time chat with approved tutors
- View assignments and track progress
- Access assigned books and resources

### For Tutors
- Create tutor profiles with subjects and experience
- Review and approve/reject student requests
- Create assignments with Google Books integration
- Real-time chat with approved students
- Track assignment progress

### Core Features
- User authentication (student/tutor roles)
- Real-time messaging between approved pairs
- Assignment creation and progress tracking
- Google Books API integration for book assignments
- Responsive design with Tailwind CSS

## Tech Stack

- **Frontend**: Next.js 15, React 19, Tailwind CSS
- **Backend**: Firebase Firestore (database), Firebase Auth (authentication)
- **APIs**: Google Books API
- **Styling**: Tailwind CSS
- **Deployment**: Vercel (recommended)

## Setup Instructions

### 1. Environment Variables

Create a `.env.local` file in the root directory with the following variables:

```env
# Firebase Configuration
NEXT_PUBLIC_FIREBASE_API_KEY=your_firebase_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id

# Google Books API
NEXT_PUBLIC_GOOGLE_BOOKS_API_KEY=your_google_books_api_key
```

### 2. Firebase Setup

1. Create a Firebase project at [https://console.firebase.google.com/](https://console.firebase.google.com/)
2. Enable Authentication with Email/Password provider
3. Enable Firestore Database
4. Get your Firebase config from Project Settings
5. Add your domain to authorized domains in Authentication settings

### 3. Google Books API Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing one
3. Enable the Google Books API
4. Create API credentials (API Key)
5. Restrict the API key to Google Books API only

### 4. Installation

```bash
# Install dependencies
npm install

# Run development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the application.

## Usage

### Getting Started
1. Visit the homepage and register as either a student or tutor
2. Complete your profile information
3. You'll be redirected to your role-specific dashboard

### For Students
1. Browse available tutors on your dashboard
2. Click "Request Tutor" to send a request
3. Once approved, you can start chatting and view assignments

### For Tutors
1. Review pending student requests on your dashboard
2. Approve or reject requests
3. Create assignments using the Google Books search
4. Chat with approved students and track their progress

## Database Structure

### Collections
- `users` - User profiles with role information
- `tutors` - Tutor-specific profiles
- `students` - Student-specific profiles
- `requests` - Tutor request relationships
- `assignments` - Assignment data with book information
- `chats` - Chat session metadata
- `messages` - Individual chat messages

## Deployment

### Vercel (Recommended)
1. Push your code to GitHub
2. Connect your repository to Vercel
3. Add environment variables in Vercel dashboard
4. Deploy

### Other Platforms
The app can be deployed to any platform supporting Next.js:
- Netlify
- Railway
- DigitalOcean App Platform

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License.
