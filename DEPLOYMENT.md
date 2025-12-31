# Deployment Guide

This guide provides step-by-step instructions for deploying the Attendance Management System with ML Face Detection.

## Prerequisites

- Node.js 18+ 
- PostgreSQL 14+
- React Native development environment
- Android Studio
- Domain name (for production)
- SSL certificates (for production)

## Environment Setup

### 1. Backend Deployment

#### Database Setup
```bash
# Create PostgreSQL database
createdb attendance_db

# Create .env file
cp backend/.env.example backend/.env
```

Update `backend/.env` with your production values:
```env
DATABASE_URL="postgresql://username:password@localhost:5432/attendance_db"
JWT_SECRET="your-super-secure-jwt-secret-key"
PORT=3000
NODE_ENV=production
EMAIL_HOST="smtp.yourprovider.com"
EMAIL_PORT=587
EMAIL_USER="your-email@domain.com"
EMAIL_PASS="your-app-password"
```

#### Install Dependencies & Build
```bash
cd backend
npm install --production
npm run db:migrate
npm run db:generate
```

#### Start Backend
```bash
npm start
```

### 2. Frontend Deployment

#### Build Frontend
```bash
cd frontend
npm install
npm run build
```

#### Deploy to Vercel/Netlify
```bash
# For Vercel
npm install -g vercel
vercel --prod

# For Netlify
npm install -g netlify-cli
netlify deploy --prod --dir=.next
```

### 3. Mobile App Deployment

#### Build Android APK
```bash
cd mobile-app
npm install

# Generate APK
cd android
./gradlew assembleRelease

# Or generate AAB for Play Store
./gradlew bundleRelease
```

#### Setup Google Play Store
1. Create Google Play Developer account
2. Upload AAB file
3. Complete store listing
4. Set up pricing and distribution
5. Submit for review

## Production Configuration

### Backend Production Setup

#### Use PM2 for Process Management
```bash
npm install -g pm2

# Start backend with PM2
pm2 start backend/src/index.js --name "attendance-backend"

# Save PM2 configuration
pm2 save
pm2 startup
```

#### Nginx Configuration
```nginx
server {
    listen 80;
    server_name yourdomain.com;

    location /api {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### SSL Setup with Let's Encrypt
```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com
```

### Database Optimization

#### PostgreSQL Configuration
```sql
-- Create indexes for better performance
CREATE INDEX CONCURRENTLY idx_attendance_employee_date ON attendance(employee_id, date);
CREATE INDEX CONCURRENTLY idx_employees_organization ON employees(organization_id);
CREATE INDEX CONCURRENTLY idx_leaves_employee_date ON leaves(employee_id, date);
```

#### Connection Pooling
Update your `DATABASE_URL` to include connection pooling:
```env
DATABASE_URL="postgresql://username:password@localhost:5432/attendance_db?connection_limit=20&pool_timeout=20"
```

## Monitoring & Logging

### Application Monitoring
```bash
# Install monitoring tools
npm install -g pm2-logrotate

# Configure log rotation
pm2 install pm2-logrotate
pm2 set pm2-logrotate:max_size 10M
pm2 set pm2-logrotate:retain 7
```

### Health Checks
- Backend health: `GET /health`
- Database connectivity: Check logs
- Frontend accessibility: Visit domain

## Security Considerations

### 1. Environment Variables
- Never commit `.env` files to version control
- Use strong, unique passwords
- Rotate secrets regularly

### 2. Database Security
```sql
-- Create dedicated database user
CREATE USER attendance_user WITH PASSWORD 'secure_password';
GRANT ALL PRIVILEGES ON DATABASE attendance_db TO attendance_user;
```

### 3. API Security
- Enable rate limiting (already configured)
- Use HTTPS in production
- Implement CORS properly
- Validate all inputs

### 4. Face Data Security
- Encrypt face data at rest
- Use secure file storage
- Implement data retention policies

## Backup Strategy

### Database Backups
```bash
# Create backup script
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
pg_dump attendance_db > backup_$DATE.sql
gzip backup_$DATE.sql

# Schedule with cron
0 2 * * * /path/to/backup-script.sh
```

### File Backups
```bash
# Backup uploads and reports
tar -czf files_backup_$(date +%Y%m%d).tar.gz uploads reports/
```

## Scaling Considerations

### Horizontal Scaling
- Use load balancer for multiple backend instances
- Implement Redis for session storage
- Use CDN for static assets

### Database Scaling
- Read replicas for reporting queries
- Partition large tables by date
- Consider managed database service

## Troubleshooting

### Common Issues

#### Backend Won't Start
```bash
# Check logs
pm2 logs attendance-backend

# Check database connection
psql -U username -d attendance_db -c "SELECT 1;"
```

#### Frontend Build Errors
```bash
# Clear cache
rm -rf .next node_modules
npm install
npm run build
```

#### Mobile App Build Issues
```bash
# Clear React Native cache
npx react-native start --reset-cache

# Clean Android build
cd android
./gradlew clean
```

### Performance Issues
- Monitor database query performance
- Check memory usage
- Analyze API response times
- Review mobile app performance

## Maintenance

### Regular Tasks
1. Update dependencies monthly
2. Review and rotate secrets
3. Monitor disk space usage
4. Check backup integrity
5. Review security logs

### Updates
```bash
# Backend updates
cd backend
npm update
npm run db:migrate

# Frontend updates
cd frontend
npm update
npm run build
```

## Support

For issues and support:
1. Check application logs
2. Review this documentation
3. Check GitHub issues
4. Contact development team

---

## Quick Start Checklist

- [ ] Set up PostgreSQL database
- [ ] Configure environment variables
- [ ] Install backend dependencies
- [ ] Run database migrations
- [ ] Start backend service
- [ ] Build and deploy frontend
- [ ] Configure reverse proxy
- [ ] Set up SSL certificates
- [ ] Configure monitoring
- [ ] Set up backups
- [ ] Test all functionality
- [ ] Deploy mobile app to stores
