-- Database setup script for PostgreSQL
-- Run this in PostgreSQL to create the database

CREATE DATABASE attendance_db;

-- Connect to the new database
\c attendance_db

-- Create extensions if needed
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Exit
\q
