# Attendance Management System with ML Face Detection

A comprehensive attendance management system with multi-tier architecture supporting face detection, offline capabilities, and automated reporting.

## Architecture Overview

### Backend (Node.js + Express + PostgreSQL)
- Multi-tenant architecture with role-based access control
- Face detection and recognition using TensorFlow.js
- Automated PDF report generation and email notifications
- RESTful APIs with JWT authentication

### Frontend (React.js + TypeScript)
- Web dashboard for SuperAdmin and Employer roles
- Real-time attendance monitoring
- Organization and employee management
- Calendar and leave management

### Mobile App (React Native + TensorFlow Lite)
- Android app for face-based attendance marking
- Offline data storage with SQLite
- Automatic synchronization when online
- Real-time face detection with green tick confirmation

## User Roles

### SuperAdmin
- Email: `jagan.kota2222@gmail.com`
- Password: `Jagan#123`
- Register and manage organizations
- Activate/deactivate organizations based on payment status
- View all employees across organizations

### Employer
- Login with credentials set by SuperAdmin
- Register and manage employees
- Monitor attendance in real-time
- Generate and view reports
- Manage leaves and holidays

### Employee
- Login with credentials set by Employer
- Mark attendance using face detection
- View personal attendance history
- Apply for leaves

## Key Features

- **ML Face Detection**: Real-time face recognition with TensorFlow
- **Offline Support**: Store data locally, sync when online
- **Multi-Tenant**: Separate database for each organization
- **Automated Reports**: Daily/monthly PDF reports via email
- **Real-time Notifications**: Sound and visual feedback
- **Calendar Integration**: Leave and holiday management
- **Status Tracking**: Active/Inactive/Pending organization status

## 💻 Technology Stack

### 🛠️ Backend (API Server)
*   **Runtime**: Node.js (v18+)
*   **Framework**: Express.js (v4.18.2)
*   **Database**: PostgreSQL
*   **ORM**: Prisma (v5.6.0)
*   **Authentication**: JWT (jsonwebtoken v9.0.2) & bcryptjs
*   **Security**: Helmet, Compression, Express Rate Limit
*   **File Handling**: Multer (v1.4.5)
*   **Reports & Communication**: 
    *   PDF Generation: PDFKit (v0.14.0)
    *   Email Service: Nodemailer (v6.10.1)
*   **Validation**: Joi (v17.11.0)
*   **Logging**: Morgan

### 🎨 Frontend (Web Dashboard)
*   **Framework**: Next.js (v14.2.35) - App Router
*   **Library**: React (v18.2.0)
*   **Language**: TypeScript
*   **Styling**: Tailwind CSS (v3.3.6) with Headless UI
*   **Face Detection**: @vladmandic/face-api (v1.7.15) - TensorFlow.js based
*   **API Client**: Axios (v1.6.2)
*   **Form Management**: React Hook Form (v7.48.2) & Zod (v3.22.4)
*   **Data Visualization**: Recharts (v2.8.0)
*   **Icons**: Lucide React & Heroicons
*   **Feedback**: React Hot Toast

### 📱 Mobile App (Android)
*   **Framework**: React Native (v0.72.6)
*   **Language**: TypeScript
*   **Navigation**: React Navigation (v6)
*   **ML & Vision**: 
    *   TensorFlow.js for React Native (@tensorflow/tfjs-react-native)
    *   React Native Vision Camera (v3.4.0)
*   **Data Storage**: 
    *   SQLite (react-native-sqlite-storage) for offline attendance
    *   AsyncStorage for local configuration
*   **Networking**: Axios & NetInfo (for offline/online synchronization)
*   **Hardware Access**: React Native Permissions, Sound, & Device Info
*   **Icons**: React Native Vector Icons

## Getting Started

### Prerequisites
- Node.js 18+
- PostgreSQL
- React Native development environment
- Android Studio

### Installation
1. Clone the repository
2. Install backend dependencies
3. Set up database with Prisma
4. Install frontend dependencies
5. Set up React Native environment
6. Run the application

### Database Schema
- Organizations (tenant management)
- Users (multi-role authentication)
- Employees (employee data)
- Attendance (attendance records)
- Faces (face data for recognition)
- Leaves (leave management)

## API Endpoints

### Authentication
- POST /api/auth/login
- POST /api/auth/logout
- GET /api/auth/profile

### Organizations
- GET /api/organizations
- POST /api/organizations
- PUT /api/organizations/:id
- DELETE /api/organizations/:id

### Employees
- GET /api/employees
- POST /api/employees
- PUT /api/employees/:id
- DELETE /api/employees/:id

### Attendance
- GET /api/attendance
- POST /api/attendance/check-in
- POST /api/attendance/check-out
- GET /api/attendance/reports

## Deployment

### Backend
- Deploy on AWS EC2 or similar
- Use PostgreSQL RDS
- Configure environment variables

### Frontend
- Deploy on Vercel or Netlify
- Configure API endpoints

### Mobile
- Build APK for Android
- Deploy to Google Play Store

## Security Features

- JWT-based authentication
- Role-based access control
- Data encryption at rest and transit
- Face data protection
- Audit logging

## Performance Optimizations

- Database indexing
- Caching strategies
- Image compression
- API rate limiting
- Offline data synchronization
