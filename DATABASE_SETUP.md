# Database Setup Instructions

## Quick Setup for PostgreSQL

### Option 1: Using pgAdmin (Recommended)
1. Open pgAdmin
2. Connect to PostgreSQL server with:
   - Username: `postgres`
   - Password: `password`
3. Right-click on "Databases" → "Create" → "Database"
4. Enter database name: `attendance_db`
5. Click "Save"

### Option 2: Using psql Command Line
```bash
# Open Command Prompt as Administrator
psql -U postgres
CREATE DATABASE attendance_db;
\q
```

### Option 3: Using DBeaver
1. Open DBeaver
2. Create new PostgreSQL connection
3. Username: `postgres`, Password: `password`
4. Connect and create database `attendance_db`

## After Database Creation

Once database is created, run:

```bash
cd d:/ATS/AATS/backend
npm run start
```

The backend will automatically:
- Create all tables using Prisma migrations
- Create default Super Admin user
- Start server on http://localhost:3000

## Frontend Access

In a separate terminal:
```bash
cd d:/ATS/AATS/frontend
npm run dev
```

Access the application at: http://localhost:3001

## Default Login Credentials

**Super Admin:**
- Email: jagan.kota2222@gmail.com
- Password: Jagan#123

## What You'll See

1. **Login Page** - Select role and enter credentials
2. **Super Admin Dashboard** - Manage organizations
3. **Employer Dashboard** - Manage employees
4. **Employee Dashboard** - View attendance and profile
